import { Router } from "express";
import { z } from "zod";
import { projectUpdateSchema } from "@solar/validation";
import { env } from "../../config/env.js";
import { sendEmail } from "../../emails/service.js";
import { projectUpdateEmail } from "../../emails/templates.js";
import { reference } from "../../lib/crypto.js";
import { writeAudit } from "../../lib/audit.js";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { notifyUser } from "../../lib/notifications.js";
import { prisma } from "../../lib/prisma.js";
import { projectProgressForStatus } from "../../lib/projects.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

const defaultMilestones = [
  { name: "Site assessment", status: "COMPLETED" as const, sortOrder: 0, completedAt: new Date() },
  { name: "Procurement", status: "PENDING" as const, sortOrder: 1 },
  { name: "Installation", status: "PENDING" as const, sortOrder: 2 },
  { name: "Testing and commissioning", status: "PENDING" as const, sortOrder: 3 },
  { name: "Handover and documentation", status: "PENDING" as const, sortOrder: 4 },
];

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      ...(status ? { status: status as "INSTALLATION" } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" as const } },
              { title: { contains: search, mode: "insensitive" as const } },
              { customer: { firstName: { contains: search, mode: "insensitive" as const } } },
              { customer: { lastName: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, phone: true, email: true } },
          manager: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { milestones: true, images: true } },
        },
      }),
      prisma.project.count({ where }),
    ]);
    res.json({ data: { items, total, page, limit } });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        customer: { include: { customerProfile: true } },
        manager: true,
        quotation: { include: { items: true } },
        milestones: { orderBy: { sortOrder: "asc" } },
        equipment: true,
        images: true,
        expenses: true,
        invoices: { include: { items: true } },
        payments: { orderBy: { createdAt: "desc" } },
        warranties: true,
        tickets: true,
      },
    });
    if (!project) throw new AppError(404, "Project not found.", "NOT_FOUND");
    const safeCustomer = { ...project.customer, passwordHash: undefined, refreshTokenHash: undefined };
    res.json({ data: { ...project, customer: safeCustomer } });
  }),
);

router.post(
  "/",
  validate(
    z.object({
      customerId: z.string().min(1),
      quotationId: z.string().nullable().optional(),
      title: z.string().trim().min(3).max(160),
      description: z.string().max(2000).nullable().optional(),
      capacityKw: z.coerce.number().positive().max(1000).nullable().optional(),
      address: z.string().trim().min(5).max(300),
      managerId: z.string().nullable().optional(),
      startDate: z.string().datetime().nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const customer = await prisma.user.findFirst({ where: { id: req.body.customerId, role: "CUSTOMER", deletedAt: null } });
    if (!customer) throw new AppError(404, "Customer not found.", "NOT_FOUND");
    const project = await prisma.project.create({
      data: {
        reference: reference("PRJ"),
        customerId: req.body.customerId,
        quotationId: req.body.quotationId || null,
        title: req.body.title,
        description: req.body.description,
        capacityKw: req.body.capacityKw ?? null,
        address: req.body.address,
        managerId: req.body.managerId || null,
        startDate: req.body.startDate ? new Date(req.body.startDate) : null,
        progress: 5,
        milestones: { create: defaultMilestones },
      },
    });
    await writeAudit({ actorId: req.user!.id, action: "project.create", entity: "Project", entityId: project.id });
    res.status(201).json({ data: project });
  }),
);

router.patch(
  "/:id",
  validate(projectUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.project.findUnique({ where: { id: req.params.id }, include: { customer: true } });
    if (!existing) throw new AppError(404, "Project not found.", "NOT_FOUND");
    const status = req.body.status as keyof typeof projectProgressForStatus | undefined;
    const progress = req.body.progress ?? (status ? projectProgressForStatus[status] : undefined);
    const project = await prisma.project.update({
      where: { id: existing.id },
      data: {
        ...(req.body.status ? { status: req.body.status } : {}),
        ...(progress !== undefined ? { progress } : {}),
        ...(req.body.startDate !== undefined ? { startDate: req.body.startDate ? new Date(req.body.startDate) : null } : {}),
        ...(req.body.completionDate !== undefined
          ? { completionDate: req.body.completionDate ? new Date(req.body.completionDate) : null }
          : {}),
        ...(req.body.notes !== undefined ? { notes: req.body.notes } : {}),
        ...(req.body.internalNotes !== undefined ? { internalNotes: req.body.internalNotes } : {}),
        ...(req.body.status === "COMPLETED" && !existing.completionDate ? { completionDate: new Date() } : {}),
      },
      include: { customer: true },
    });
    if (req.body.status && req.body.status !== existing.status) {
      await notifyUser({
        userId: project.customerId,
        type: "PROJECT",
        title: "Project status updated",
        message: `${project.title} is now ${project.status.replaceAll("_", " ")}.`,
        link: `/portal/projects/${project.id}`,
      });
      void sendEmail(
        project.customer.email,
        "project-status",
        projectUpdateEmail({
          name: project.customer.firstName,
          project: project.title,
          status: project.status,
          progress: project.progress,
          url: `${env.WEB_URL}/portal/projects/${project.id}`,
        }),
      );
    }
    await writeAudit({
      actorId: req.user!.id,
      action: "project.update",
      entity: "Project",
      entityId: project.id,
      metadata: req.body,
    });
    res.json({ data: project });
  }),
);

router.post(
  "/:id/signoff",
  validate(z.object({ name: z.string().trim().min(2).max(120), notes: z.string().max(1000).optional() })),
  asyncHandler(async (req, res) => {
    const project = await prisma.project.update({
      where: { id: req.params.id },
      data: {
        customerSignedOffAt: new Date(),
        customerSignoffName: req.body.name,
        status: "COMPLETED",
        progress: 100,
        completionDate: new Date(),
        ...(req.body.notes ? { notes: req.body.notes } : {}),
      },
    });
    await writeAudit({
      actorId: req.user!.id,
      action: "project.signoff",
      entity: "Project",
      entityId: project.id,
      metadata: { name: req.body.name },
    });
    res.json({ data: project });
  }),
);

router.post(
  "/:id/milestones",
  validate(
    z.object({
      name: z.string().trim().min(2).max(160),
      description: z.string().max(1000).optional(),
      dueDate: z.string().datetime().nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const count = await prisma.projectMilestone.count({ where: { projectId: req.params.id } });
    const milestone = await prisma.projectMilestone.create({
      data: {
        projectId: req.params.id!,
        name: req.body.name,
        description: req.body.description,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
        sortOrder: count,
      },
    });
    res.status(201).json({ data: milestone });
  }),
);

router.patch(
  "/:id/milestones/:milestoneId",
  validate(
    z.object({
      status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]),
      description: z.string().max(1000).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const milestone = await prisma.projectMilestone.update({
      where: { id: req.params.milestoneId },
      data: {
        status: req.body.status,
        ...(req.body.status === "COMPLETED" ? { completedAt: new Date() } : {}),
        ...(req.body.description !== undefined ? { description: req.body.description } : {}),
      },
    });
    if (milestone.projectId !== req.params.id) throw new AppError(404, "Milestone not found.");
    res.json({ data: milestone });
  }),
);

router.post(
  "/:id/equipment",
  validate(
    z.object({
      productId: z.string().nullable().optional(),
      name: z.string().trim().min(2).max(120),
      model: z.string().max(120).optional(),
      serialNumber: z.string().max(120).optional(),
      quantity: z.coerce.number().int().positive().default(1),
      warrantyMonths: z.coerce.number().int().min(0).max(240).optional(),
      manufacturer: z.string().max(120).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({ where: { id: req.params.id }, include: { customer: true } });
    if (!project) throw new AppError(404, "Project not found.");
    const equipment = await prisma.projectEquipment.create({
      data: {
        projectId: project.id,
        productId: req.body.productId || null,
        name: req.body.name,
        model: req.body.model,
        serialNumber: req.body.serialNumber,
        quantity: req.body.quantity,
      },
    });
    if (req.body.warrantyMonths) {
      const installedAt = project.completionDate ?? new Date();
      const expiresAt = new Date(installedAt);
      expiresAt.setMonth(expiresAt.getMonth() + req.body.warrantyMonths);
      await prisma.warranty.create({
        data: {
          customerId: project.customerId,
          projectId: project.id,
          equipmentName: req.body.name,
          manufacturer: req.body.manufacturer ?? "Manufacturer",
          model: req.body.model,
          serialNumber: req.body.serialNumber,
          installedAt,
          warrantyMonths: req.body.warrantyMonths,
          expiresAt,
          terms: "Cover is subject to the manufacturer's published warranty terms for this model and serial number.",
        },
      });
    }
    res.status(201).json({ data: equipment });
  }),
);

router.post(
  "/:id/images",
  validate(z.object({ url: z.string().url(), caption: z.string().max(200).optional() })),
  asyncHandler(async (req, res) => {
    const image = await prisma.projectImage.create({
      data: { projectId: req.params.id!, url: req.body.url, caption: req.body.caption },
    });
    res.status(201).json({ data: image });
  }),
);

router.post(
  "/:id/expenses",
  validate(z.object({ description: z.string().min(2).max(240), amount: z.coerce.number().positive(), date: z.string().datetime().optional() })),
  asyncHandler(async (req, res) => {
    const expense = await prisma.projectExpense.create({
      data: {
        projectId: req.params.id!,
        description: req.body.description,
        amount: req.body.amount,
        date: req.body.date ? new Date(req.body.date) : new Date(),
      },
    });
    res.status(201).json({ data: expense });
  }),
);

export default router;
