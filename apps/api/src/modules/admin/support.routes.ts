import { Router } from "express";
import { z } from "zod";
import { formatDate } from "@solar/shared";
import { sendEmail } from "../../emails/service.js";
import { supportUpdateEmail, warrantyEmail } from "../../emails/templates.js";
import { writeAudit } from "../../lib/audit.js";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { notifyUser } from "../../lib/notifications.js";
import { prisma } from "../../lib/prisma.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

router.get(
  "/tickets",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      ...(status ? { status: status as "OPEN" } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" as const } },
              { subject: { contains: search, mode: "insensitive" as const } },
              { customer: { email: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.supportTicket.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ priority: "desc" }, { createdAt: "desc" }],
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          assignedTo: { select: { id: true, firstName: true, lastName: true } },
          project: { select: { title: true } },
          _count: { select: { messages: true } },
        },
      }),
      prisma.supportTicket.count({ where }),
    ]);
    res.json({ data: { items, total, page, limit } });
  }),
);

router.get(
  "/tickets/:id",
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
        project: true,
        messages: { orderBy: { createdAt: "asc" }, include: { author: { select: { firstName: true, lastName: true, role: true } } } },
      },
    });
    if (!ticket) throw new AppError(404, "Ticket not found.", "NOT_FOUND");
    res.json({ data: ticket });
  }),
);

router.patch(
  "/tickets/:id",
  validate(
    z.object({
      status: z.enum(["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"]).optional(),
      priority: z.enum(["LOW", "MEDIUM", "HIGH", "URGENT"]).optional(),
      assignedToId: z.string().nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const existing = await prisma.supportTicket.findUnique({ where: { id: req.params.id }, include: { customer: true } });
    if (!existing) throw new AppError(404, "Ticket not found.");
    const ticket = await prisma.supportTicket.update({
      where: { id: existing.id },
      data: {
        ...req.body,
        ...(req.body.status === "RESOLVED" ? { resolvedAt: new Date() } : {}),
      },
    });
    if (req.body.status && req.body.status !== existing.status) {
      await notifyUser({
        userId: existing.customerId,
        type: "SUPPORT",
        title: "Support ticket updated",
        message: `${existing.reference} is now ${req.body.status.replaceAll("_", " ")}.`,
        link: "/portal/support",
      });
      void sendEmail(
        existing.customer.email,
        "support-status",
        supportUpdateEmail({
          name: existing.customer.firstName,
          reference: existing.reference,
          status: req.body.status,
          subject: existing.subject,
        }),
      );
    }
    await writeAudit({ actorId: req.user!.id, action: "ticket.update", entity: "SupportTicket", entityId: ticket.id, metadata: req.body });
    res.json({ data: ticket });
  }),
);

router.post(
  "/tickets/:id/messages",
  validate(z.object({ body: z.string().trim().min(1).max(4000) })),
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id }, include: { customer: true } });
    if (!ticket) throw new AppError(404, "Ticket not found.");
    const message = await prisma.ticketMessage.create({
      data: { ticketId: ticket.id, authorId: req.user!.id, body: req.body.body },
      include: { author: { select: { firstName: true, lastName: true, role: true } } },
    });
    if (ticket.status === "OPEN") {
      await prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: "IN_PROGRESS" } });
    }
    await notifyUser({
      userId: ticket.customerId,
      type: "SUPPORT",
      title: "New reply on your ticket",
      message: `${ticket.reference}: ${req.body.body.slice(0, 100)}`,
      link: "/portal/support",
    });
    void sendEmail(
      ticket.customer.email,
      "ticket-reply",
      supportUpdateEmail({
        name: ticket.customer.firstName,
        reference: ticket.reference,
        status: "IN PROGRESS",
        subject: ticket.subject,
      }),
    );
    res.status(201).json({ data: message });
  }),
);

router.get(
  "/maintenance",
  asyncHandler(async (_req, res) => {
    const requests = await prisma.maintenanceRequest.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, phone: true, email: true } },
        project: { select: { id: true, reference: true, title: true } },
      },
    });
    res.json({ data: requests });
  }),
);

router.patch(
  "/maintenance/:id",
  validate(
    z.object({
      status: z.enum(["REQUESTED", "SCHEDULED", "COMPLETED", "CANCELLED"]).optional(),
      adminNotes: z.string().max(2000).optional(),
      preferredDate: z.string().datetime().nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const request = await prisma.maintenanceRequest.update({
      where: { id: req.params.id },
      data: {
        ...(req.body.status ? { status: req.body.status } : {}),
        ...(req.body.adminNotes !== undefined ? { adminNotes: req.body.adminNotes } : {}),
        ...(req.body.preferredDate !== undefined
          ? { preferredDate: req.body.preferredDate ? new Date(req.body.preferredDate) : null }
          : {}),
      },
      include: { customer: true },
    });
    if (req.body.status) {
      await notifyUser({
        userId: request.customerId,
        type: "SUPPORT",
        title: "Maintenance request updated",
        message: `${request.reference} is now ${req.body.status.toLowerCase()}.`,
        link: "/portal/maintenance",
      });
    }
    await writeAudit({ actorId: req.user!.id, action: "maintenance.update", entity: "MaintenanceRequest", entityId: request.id, metadata: req.body });
    res.json({ data: request });
  }),
);

router.get(
  "/warranties",
  asyncHandler(async (_req, res) => {
    const warranties = await prisma.warranty.findMany({
      orderBy: { expiresAt: "asc" },
      include: { customer: { select: { id: true, firstName: true, lastName: true, email: true } }, project: true },
    });
    res.json({ data: warranties });
  }),
);

router.post(
  "/warranties",
  validate(
    z.object({
      customerId: z.string().min(1),
      projectId: z.string().nullable().optional(),
      equipmentName: z.string().min(2).max(160),
      manufacturer: z.string().min(2).max(120),
      model: z.string().max(120).optional(),
      serialNumber: z.string().max(120).optional(),
      installedAt: z.string().datetime(),
      warrantyMonths: z.coerce.number().int().positive().max(240),
      documentUrl: z.string().url().optional(),
      terms: z.string().min(10).max(5000),
    }),
  ),
  asyncHandler(async (req, res) => {
    const installedAt = new Date(req.body.installedAt);
    const expiresAt = new Date(installedAt);
    expiresAt.setMonth(expiresAt.getMonth() + req.body.warrantyMonths);
    const customer = await prisma.user.findUniqueOrThrow({ where: { id: req.body.customerId } });
    const warranty = await prisma.warranty.create({
      data: {
        customerId: req.body.customerId,
        projectId: req.body.projectId || null,
        equipmentName: req.body.equipmentName,
        manufacturer: req.body.manufacturer,
        model: req.body.model,
        serialNumber: req.body.serialNumber,
        installedAt,
        warrantyMonths: req.body.warrantyMonths,
        expiresAt,
        documentUrl: req.body.documentUrl,
        terms: req.body.terms,
      },
    });
    await notifyUser({
      userId: customer.id,
      type: "WARRANTY",
      title: "Warranty registered",
      message: `${req.body.equipmentName} is covered until ${formatDate(expiresAt)}.`,
      link: "/portal/warranties",
    });
    void sendEmail(
      customer.email,
      "warranty-registered",
      warrantyEmail({ name: customer.firstName, equipment: req.body.equipmentName, expires: formatDate(expiresAt) }),
    );
    res.status(201).json({ data: warranty });
  }),
);

router.get(
  "/reviews",
  asyncHandler(async (_req, res) => {
    const reviews = await prisma.review.findMany({
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { firstName: true, lastName: true, email: true } }, project: { select: { title: true } }, product: { select: { name: true } } },
    });
    res.json({ data: reviews });
  }),
);

router.patch(
  "/reviews/:id",
  validate(z.object({ status: z.enum(["PENDING", "APPROVED", "REJECTED"]) })),
  asyncHandler(async (req, res) => {
    const review = await prisma.review.update({ where: { id: req.params.id }, data: { status: req.body.status } });
    await writeAudit({ actorId: req.user!.id, action: "review.moderate", entity: "Review", entityId: review.id, metadata: { status: req.body.status } });
    res.json({ data: review });
  }),
);

export default router;
