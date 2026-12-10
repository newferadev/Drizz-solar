import { Router } from "express";
import { z } from "zod";
import { formatNaira } from "@solar/shared";
import { sendEmail } from "../../emails/service.js";
import { welcomeEmail } from "../../emails/templates.js";
import { randomToken } from "../../lib/crypto.js";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { writeAudit } from "../../lib/audit.js";
import { hashPassword } from "../../lib/passwords.js";
import { prisma } from "../../lib/prisma.js";
import { signResetToken } from "../../lib/tokens.js";
import { resetPasswordEmail } from "../../emails/templates.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const priority = typeof req.query.priority === "string" && req.query.priority !== "ALL" ? req.query.priority : undefined;

    const where = {
      deletedAt: null,
      ...(status ? { status: status as "NEW" } : {}),
      ...(priority ? { priority: priority as "HIGH" } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" as const } },
              { name: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search } },
              { city: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      prisma.enquiry.findMany({
        where,
        orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
        skip,
        take: limit,
        include: {
          calculation: true,
          user: { select: { id: true, firstName: true, lastName: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { quotations: true, inspections: true } },
        },
      }),
      prisma.enquiry.count({ where }),
    ]);

    res.json({ data: { items, total, page, limit } });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const enquiry = await prisma.enquiry.findUnique({
      where: { id: req.params.id },
      include: {
        calculation: true,
        user: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        quotations: { include: { items: true }, orderBy: { createdAt: "desc" } },
        inspections: { orderBy: { scheduledDate: "desc" } },
      },
    });
    if (!enquiry) throw new AppError(404, "Enquiry not found.", "NOT_FOUND");
    res.json({ data: enquiry });
  }),
);

router.patch(
  "/:id",
  validate(
    z.object({
      status: z
        .enum(["NEW", "CONTACTED", "INSPECTION_SCHEDULED", "INSPECTED", "QUOTATION_SENT", "ACCEPTED", "REJECTED", "CLOSED"])
        .optional(),
      priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
      internalNotes: z.string().max(5000).optional(),
      assignedToId: z.string().nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const existing = await prisma.enquiry.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new AppError(404, "Enquiry not found.", "NOT_FOUND");
    const updated = await prisma.enquiry.update({
      where: { id: existing.id },
      data: req.body,
      include: { calculation: true, quotations: true, inspections: true },
    });
    await writeAudit({
      actorId: req.user!.id,
      action: "enquiry.update",
      entity: "Enquiry",
      entityId: existing.id,
      metadata: req.body,
      ip: req.ip,
    });
    res.json({ data: updated });
  }),
);

router.post(
  "/:id/convert-customer",
  asyncHandler(async (req, res) => {
    const enquiry = await prisma.enquiry.findUnique({ where: { id: req.params.id } });
    if (!enquiry) throw new AppError(404, "Enquiry not found.", "NOT_FOUND");
    if (enquiry.userId) throw new AppError(409, "This enquiry is already linked to a customer.", "ALREADY_LINKED");

    const existing = await prisma.user.findUnique({ where: { email: enquiry.email } });
    if (existing) {
      await prisma.enquiry.update({ where: { id: enquiry.id }, data: { userId: existing.id } });
      res.json({ data: { userId: existing.id, existing: true } });
      return;
    }

    const temporaryPassword = `${randomToken(4)}Aa1!`;
    const [firstName, ...rest] = enquiry.name.trim().split(" ");
    const user = await prisma.user.create({
      data: {
        firstName: firstName || "Customer",
        lastName: rest.join(" ") || "Account",
        email: enquiry.email,
        phone: enquiry.phone,
        passwordHash: await hashPassword(temporaryPassword),
        role: "CUSTOMER",
        customerProfile: {
          create: {
            address: enquiry.address,
            city: enquiry.city,
            state: enquiry.state,
          },
        },
      },
    });
    await prisma.enquiry.update({ where: { id: enquiry.id }, data: { userId: user.id } });
    await prisma.quotation.updateMany({ where: { enquiryId: enquiry.id, customerId: null }, data: { customerId: user.id } });
    await writeAudit({
      actorId: req.user!.id,
      action: "enquiry.convert_customer",
      entity: "Enquiry",
      entityId: enquiry.id,
      metadata: { customerId: user.id },
      ip: req.ip,
    });
    void sendEmail(user.email, "customer-account", welcomeEmail(user.firstName));
    void sendEmail(user.email, "password-setup", resetPasswordEmail(user.firstName, signResetToken(user.id)));
    res.status(201).json({ data: { userId: user.id, temporaryPassword } });
  }),
);

router.get(
  "/:id/summary.pdf",
  asyncHandler(async (req, res) => {
    const enquiry = await prisma.enquiry.findUnique({ where: { id: req.params.id }, include: { calculation: true } });
    if (!enquiry) throw new AppError(404, "Enquiry not found.");
    const result = enquiry.calculation?.result as { estimatedCost?: { low: number; high: number } } | null;
    res.json({
      data: {
        reference: enquiry.reference,
        customer: enquiry.name,
        phone: enquiry.phone,
        budget: enquiry.budget ? formatNaira(Number(enquiry.budget)) : "Not stated",
        estimate: result?.estimatedCost
          ? `${formatNaira(result.estimatedCost.low)} – ${formatNaira(result.estimatedCost.high)}`
          : "Not calculated",
        message: "Use the admin quotation builder to create a priced proposal for this enquiry.",
      },
    });
  }),
);

export default router;
