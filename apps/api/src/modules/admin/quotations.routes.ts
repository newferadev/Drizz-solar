import { Router } from "express";
import { z } from "zod";
import { quotationSchema } from "@solar/validation";
import { formatDate, formatNaira } from "@solar/shared";
import { env } from "../../config/env.js";
import { notifyAdmin, sendEmail } from "../../emails/service.js";
import { quotationEmail } from "../../emails/templates.js";
import { randomToken } from "../../lib/crypto.js";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { writeAudit } from "../../lib/audit.js";
import { notifyUser } from "../../lib/notifications.js";
import { prisma } from "../../lib/prisma.js";
import { acceptQuotation, createProjectFromQuotation } from "../../lib/projects.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

const calculateTotals = (items: Array<{ quantity: number; unitPrice: number }>, discount: number, taxRate: number) => {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const taxable = Math.max(0, subtotal - discount);
  const taxAmount = (taxable * taxRate) / 100;
  return { subtotal, taxAmount, total: taxable + taxAmount };
};

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      ...(status ? { status: status as "SENT" } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" as const } },
              { title: { contains: search, mode: "insensitive" as const } },
              { customer: { email: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.quotation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true } },
          enquiry: { select: { id: true, reference: true, name: true } },
          project: { select: { id: true, reference: true } },
          _count: { select: { items: true } },
        },
      }),
      prisma.quotation.count({ where }),
    ]);
    res.json({ data: { items, total, page, limit } });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        customer: { include: { customerProfile: true } },
        enquiry: { include: { calculation: true } },
        project: true,
        invoices: true,
        payments: true,
      },
    });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    res.json({ data: quotation });
  }),
);

router.post(
  "/",
  validate(quotationSchema),
  asyncHandler(async (req, res) => {
    const input = req.body;
    const totals = calculateTotals(input.items, input.discount, input.taxRate);
    let customerId = input.customerId || null;
    if (input.enquiryId) {
      const enquiry = await prisma.enquiry.findUnique({ where: { id: input.enquiryId } });
      if (!enquiry) throw new AppError(404, "Enquiry not found.", "NOT_FOUND");
      if (!customerId && enquiry.userId) customerId = enquiry.userId;
      const user = await prisma.user.findFirst({ where: { email: enquiry.email, deletedAt: null } });
      if (!customerId && user) customerId = user.id;
    }
    const quotation = await prisma.quotation.create({
      data: {
        reference: `QUO-${new Date().getFullYear()}-${randomToken(3).toUpperCase()}`,
        publicToken: randomToken(24),
        enquiryId: input.enquiryId || null,
        customerId,
        title: input.title,
        status: "DRAFT",
        subtotal: totals.subtotal,
        discount: input.discount,
        taxRate: input.taxRate,
        taxAmount: totals.taxAmount,
        total: totals.total,
        paymentTerms: input.paymentTerms,
        notes: input.notes,
        validUntil: new Date(input.validUntil),
        createdById: req.user!.id,
        items: {
          create: (input.items as Array<{ productId?: string | null; description: string; category: string; quantity: number; unitPrice: number }>).map((item, index: number) => ({
            productId: item.productId || null,
            description: item.description,
            category: item.category,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.quantity * item.unitPrice,
            sortOrder: index,
          })),
        },
      },
      include: { items: true },
    });
    await writeAudit({
      actorId: req.user!.id,
      action: "quotation.create",
      entity: "Quotation",
      entityId: quotation.id,
      metadata: { total: totals.total },
    });
    res.status(201).json({ data: quotation });
  }),
);

router.patch(
  "/:id",
  validate(quotationSchema.partial({ items: true })),
  asyncHandler(async (req, res) => {
    const existing = await prisma.quotation.findUnique({ where: { id: req.params.id }, include: { items: true } });
    if (!existing) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    if (["ACCEPTED", "REJECTED"].includes(existing.status)) {
      throw new AppError(409, "This quotation has already been answered. You can no longer change it.", "QUOTATION_LOCKED");
    }
    const input = req.body;
    const items = input.items ?? existing.items.map((item) => ({
      description: item.description,
      category: item.category,
      quantity: Number(item.quantity),
      unitPrice: Number(item.unitPrice),
    }));
    const discount = input.discount ?? Number(existing.discount);
    const taxRate = input.taxRate ?? Number(existing.taxRate);
    const totals = calculateTotals(items, discount, taxRate);
    const quotation = await prisma.$transaction(async (tx) => {
      if (input.items) {
        await tx.quotationItem.deleteMany({ where: { quotationId: existing.id } });
      }
      return tx.quotation.update({
        where: { id: existing.id },
        data: {
          ...(input.title ? { title: input.title } : {}),
          ...(input.customerId !== undefined ? { customerId: input.customerId || null } : {}),
          ...(input.enquiryId !== undefined ? { enquiryId: input.enquiryId || null } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.paymentTerms ? { paymentTerms: input.paymentTerms } : {}),
          ...(input.validUntil ? { validUntil: new Date(input.validUntil) } : {}),
          discount,
          taxRate,
          taxAmount: totals.taxAmount,
          subtotal: totals.subtotal,
          total: totals.total,
          ...(input.items
            ? {
                items: {
                  create: input.items.map((item: { productId?: string | null; description: string; category: string; quantity: number; unitPrice: number }, index: number) => ({
                    productId: item.productId || null,
                    description: item.description,
                    category: item.category,
                    quantity: item.quantity,
                    unitPrice: item.unitPrice,
                    total: item.quantity * item.unitPrice,
                    sortOrder: index,
                  })),
                },
              }
            : {}),
        },
        include: { items: true },
      });
    });
    await writeAudit({
      actorId: req.user!.id,
      action: "quotation.update",
      entity: "Quotation",
      entityId: quotation.id,
      metadata: { total: totals.total },
    });
    res.json({ data: quotation });
  }),
);

router.post(
  "/:id/send",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: { customer: true, enquiry: true },
    });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    if (quotation.status === "ACCEPTED") throw new AppError(409, "This quotation is already accepted.", "QUOTATION_LOCKED");
    const updated = await prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: "SENT", sentAt: new Date() },
    });
    if (quotation.enquiryId) {
      await prisma.enquiry.update({ where: { id: quotation.enquiryId }, data: { status: "QUOTATION_SENT" } });
    }
    if (quotation.customerId) {
      await notifyUser({
        userId: quotation.customerId,
        type: "QUOTATION",
        title: "New quotation ready",
        message: `${quotation.reference} is ready to review.`,
        link: `/portal/quotations/${quotation.id}`,
      });
    }
    const email = quotation.customer?.email ?? quotation.enquiry?.email;
    const name = quotation.customer?.firstName ?? quotation.enquiry?.name ?? "there";
    if (email) {
      void sendEmail(
        email,
        "quotation-sent",
        quotationEmail(
          name,
          quotation.reference,
          Number(quotation.total),
          `${env.WEB_URL}/quote/${quotation.publicToken}`,
        ),
      );
    }
    await writeAudit({
      actorId: req.user!.id,
      action: "quotation.send",
      entity: "Quotation",
      entityId: quotation.id,
    });
    res.json({ data: updated, publicUrl: `${env.WEB_URL}/quote/${quotation.publicToken}` });
  }),
);

router.post(
  "/:id/accept",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    try {
      await acceptQuotation(quotation.id, req.user!.id);
    } catch (error) {
      if (error instanceof Error && error.message === "QUOTATION_EXPIRED") {
        throw new AppError(410, "This quotation has expired.", "QUOTATION_EXPIRED");
      }
      throw error;
    }
    await writeAudit({
      actorId: req.user!.id,
      action: "quotation.accept",
      entity: "Quotation",
      entityId: quotation.id,
    });
    res.json({ data: { status: "ACCEPTED" } });
  }),
);

router.post(
  "/:id/convert-project",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { id: req.params.id }, include: { project: true } });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    if (quotation.project) return res.json({ data: quotation.project });
    if (!quotation.customerId) {
      throw new AppError(422, "Link this enquiry to a customer account first. Then you can create a project.", "NO_CUSTOMER");
    }
    const project = await prisma.$transaction((tx) => createProjectFromQuotation(tx, quotation.id, req.user!.id));
    if (!project) throw new AppError(422, "We could not create the project. Please try again.", "PROJECT_FAILED");
    res.status(201).json({ data: project });
  }),
);

router.post(
  "/:id/reject",
  validate(z.object({ note: z.string().max(1000).optional() })),
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    await prisma.quotation.update({
      where: { id: quotation.id },
      data: { status: "REJECTED", rejectedAt: new Date(), notes: req.body.note ?? quotation.notes },
    });
    if (quotation.enquiryId) {
      await prisma.enquiry.update({ where: { id: quotation.enquiryId }, data: { status: "REJECTED" } });
    }
    res.json({ data: { status: "REJECTED" } });
  }),
);

router.post(
  "/:id/cancel",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    if (!["DRAFT", "SENT"].includes(quotation.status)) {
      throw new AppError(409, "You can only cancel a quotation that is still open.", "QUOTATION_LOCKED");
    }
    await prisma.quotation.update({ where: { id: quotation.id }, data: { status: "CANCELLED" } });
    res.json({ data: { status: "CANCELLED" } });
  }),
);

export default router;
