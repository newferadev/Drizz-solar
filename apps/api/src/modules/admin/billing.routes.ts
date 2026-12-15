import { Router } from "express";
import { z } from "zod";
import { formatNaira } from "@solar/shared";
import { sendEmail } from "../../emails/service.js";
import { paymentEmail } from "../../emails/templates.js";
import { reference } from "../../lib/crypto.js";
import { writeAudit } from "../../lib/audit.js";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { notifyUser } from "../../lib/notifications.js";
import { prisma } from "../../lib/prisma.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

router.get(
  "/invoices",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      ...(status ? { status: status as "SENT" } : {}),
      ...(search
        ? {
            OR: [
              { number: { contains: search, mode: "insensitive" as const } },
              { customer: { firstName: { contains: search, mode: "insensitive" as const } } },
              { customer: { lastName: { contains: search, mode: "insensitive" as const } } },
              { customer: { email: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.invoice.findMany({
        where,
        skip,
        take: limit,
        orderBy: { issuedAt: "desc" },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true } },
          project: { select: { id: true, reference: true, title: true } },
          _count: { select: { items: true } },
        },
      }),
      prisma.invoice.count({ where }),
    ]);
    res.json({ data: { items, total, page, limit } });
  }),
);

router.get(
  "/invoices/:id",
  asyncHandler(async (req, res) => {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
        customer: true,
        project: true,
        quotation: { include: { items: true } },
        payments: true,
      },
    });
    if (!invoice) throw new AppError(404, "Invoice not found.", "NOT_FOUND");
    res.json({ data: invoice });
  }),
);

router.post(
  "/invoices",
  validate(
    z.object({
      customerId: z.string().min(1),
      projectId: z.string().nullable().optional(),
      quotationId: z.string().nullable().optional(),
      dueDate: z.string().datetime(),
      notes: z.string().max(2000).optional(),
      tax: z.coerce.number().min(0).default(0),
      items: z
        .array(
          z.object({
            description: z.string().min(2).max(240),
            quantity: z.coerce.number().positive(),
            unitPrice: z.coerce.number().nonnegative(),
          }),
        )
        .min(1),
    }),
  ),
  asyncHandler(async (req, res) => {
    const subtotal = req.body.items.reduce((sum: number, item: { quantity: number; unitPrice: number }) => sum + item.quantity * item.unitPrice, 0);
    const invoice = await prisma.invoice.create({
      data: {
        number: reference("INV"),
        customerId: req.body.customerId,
        projectId: req.body.projectId || null,
        quotationId: req.body.quotationId || null,
        status: "SENT",
        subtotal,
        tax: req.body.tax,
        total: subtotal + req.body.tax,
        dueDate: new Date(req.body.dueDate),
        notes: req.body.notes,
        items: {
          create: req.body.items.map((item: { description: string; quantity: number; unitPrice: number }) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            total: item.quantity * item.unitPrice,
          })),
        },
      },
      include: { items: true },
    });
    const customer = await prisma.user.findUniqueOrThrow({ where: { id: invoice.customerId } });
    await notifyUser({
      userId: customer.id,
      type: "PAYMENT",
      title: "New invoice",
      message: `${invoice.number} for ${formatNaira(Number(invoice.total))} is due.`,
      link: "/portal/invoices",
    });
    void sendEmail(
      customer.email,
      "invoice-created",
      paymentEmail({
        name: customer.firstName,
        reference: invoice.number,
        amount: Number(invoice.total),
        purpose: "Invoice issued",
        invoiceNumber: invoice.number,
      }),
    );
    await writeAudit({ actorId: req.user!.id, action: "invoice.create", entity: "Invoice", entityId: invoice.id });
    res.status(201).json({ data: invoice });
  }),
);

router.patch(
  "/invoices/:id",
  validate(
    z.object({
      status: z.enum(["DRAFT", "SENT", "PARTIALLY_PAID", "PAID", "OVERDUE", "VOID"]).optional(),
      dueDate: z.string().datetime().optional(),
      notes: z.string().max(2000).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const invoice = await prisma.invoice.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.status ? { status: req.body.status } : {}),
        ...(req.body.dueDate ? { dueDate: new Date(req.body.dueDate) } : {}),
        ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
      },
    });
    await writeAudit({
      actorId: req.user!.id,
      action: "invoice.update",
      entity: "Invoice",
      entityId: invoice.id,
      metadata: req.body,
    });
    res.json({ data: invoice });
  }),
);

router.get(
  "/payments",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      ...(status ? { status: status as "SUCCESS" } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" as const } },
              { paystackReference: { contains: search, mode: "insensitive" as const } },
              { customer: { email: { contains: search, mode: "insensitive" as const } } },
              { customer: { firstName: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true } },
          invoice: { select: { id: true, number: true } },
          project: { select: { id: true, reference: true, title: true } },
        },
      }),
      prisma.payment.count({ where }),
    ]);
    res.json({ data: { items, total, page, limit } });
  }),
);

router.post(
  "/payments/manual",
  validate(
    z.object({
      customerId: z.string().min(1),
      amount: z.coerce.number().positive(),
      purpose: z.enum(["DEPOSIT", "MILESTONE", "FINAL", "MAINTENANCE"]),
      invoiceId: z.string().nullable().optional(),
      projectId: z.string().nullable().optional(),
      note: z.string().max(500).optional(),
      paidAt: z.string().datetime().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const customer = await prisma.user.findFirst({ where: { id: req.body.customerId, role: "CUSTOMER" } });
    if (!customer) throw new AppError(404, "Customer not found.", "NOT_FOUND");
    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          reference: reference("PAY-MANUAL"),
          customerId: customer.id,
          amount: req.body.amount,
          status: "SUCCESS",
          purpose: req.body.purpose,
          invoiceId: req.body.invoiceId || null,
          projectId: req.body.projectId || null,
          channel: "manual",
          paidAt: req.body.paidAt ? new Date(req.body.paidAt) : new Date(),
          metadata: { note: req.body.note ?? "Recorded by staff", recordedBy: req.user!.id },
        },
      });
      if (req.body.invoiceId) {
        const invoice = await tx.invoice.findUnique({ where: { id: req.body.invoiceId } });
        if (invoice) {
          const amountPaid = Number(invoice.amountPaid) + req.body.amount;
          await tx.invoice.update({
            where: { id: invoice.id },
            data: {
              amountPaid,
              status: amountPaid >= Number(invoice.total) ? "PAID" : "PARTIALLY_PAID",
            },
          });
        }
      }
      return created;
    });
    await notifyUser({
      userId: customer.id,
      type: "PAYMENT",
      title: "Payment recorded",
      message: `${formatNaira(req.body.amount)} was recorded against your account.`,
      link: "/portal/payments",
    });
    void sendEmail(
      customer.email,
      "payment-manual",
      paymentEmail({
        name: customer.firstName,
        reference: payment.reference,
        amount: req.body.amount,
        purpose: req.body.purpose.replaceAll("_", " "),
      }),
    );
    await writeAudit({
      actorId: req.user!.id,
      action: "payment.manual",
      entity: "Payment",
      entityId: payment.id,
      metadata: { amount: req.body.amount },
    });
    res.status(201).json({ data: payment });
  }),
);

router.post(
  "/payments/:id/refund",
  validate(z.object({ reason: z.string().min(4).max(500) })),
  asyncHandler(async (req, res) => {
    if (req.user!.role !== "ADMIN") throw new AppError(403, "Only an administrator can record a refund.", "FORBIDDEN");
    const payment = await prisma.payment.findUnique({ where: { id: req.params.id } });
    if (!payment) throw new AppError(404, "Payment not found.", "NOT_FOUND");
    if (payment.status !== "SUCCESS") throw new AppError(409, "You can only refund a payment that went through.", "INVALID_STATUS");
    const refunded = await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "REFUNDED", metadata: { ...(payment.metadata as object), refundReason: req.body.reason } },
    });
    await writeAudit({
      actorId: req.user!.id,
      action: "payment.refund",
      entity: "Payment",
      entityId: payment.id,
      metadata: { reason: req.body.reason },
    });
    res.json({ data: refunded });
  }),
);

router.get(
  "/invoices/:id/verify-total",
  asyncHandler(async (req, res) => {
    const invoice = await prisma.invoice.findUniqueOrThrow({ where: { id: req.params.id } });
    res.json({ data: { total: invoice.total, paid: invoice.amountPaid, balance: Number(invoice.total) - Number(invoice.amountPaid) } });
  }),
);

export default router;
