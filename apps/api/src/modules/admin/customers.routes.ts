import { Router } from "express";
import { z } from "zod";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { writeAudit } from "../../lib/audit.js";
import { hashPassword } from "../../lib/passwords.js";
import { prisma } from "../../lib/prisma.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      role: "CUSTOMER" as const,
      deletedAt: null,
      ...(search
        ? {
            OR: [
              { firstName: { contains: search, mode: "insensitive" as const } },
              { lastName: { contains: search, mode: "insensitive" as const } },
              { email: { contains: search, mode: "insensitive" as const } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          customerProfile: true,
          _count: { select: { projectsOwned: true, quotationsOwned: true, ownedEnquiries: true } },
        },
      }),
      prisma.user.count({ where }),
    ]);
    res.json({
      data: {
        items: items.map(({ passwordHash: _hash, refreshTokenHash: _refresh, ...user }) => user),
        total,
        page,
        limit,
      },
    });
  }),
);

router.get(
  "/staff",
  asyncHandler(async (_req, res) => {
    const staff = await prisma.user.findMany({
      where: { role: { in: ["ADMIN", "STAFF"] }, deletedAt: null },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        email: true,
        phone: true,
        role: true,
        status: true,
        lastLoginAt: true,
        createdAt: true,
        _count: { select: { projectsManaged: true, ticketsAssigned: true, inspectionsAssigned: true } },
      },
    });
    res.json({ data: staff });
  }),
);

router.post(
  "/staff",
  validate(
    z.object({
      firstName: z.string().min(2).max(60),
      lastName: z.string().min(2).max(60),
      email: z.string().email().toLowerCase(),
      phone: z.string().min(7).max(20),
      password: z.string().min(8),
      role: z.enum(["ADMIN", "STAFF"]).default("STAFF"),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (req.user!.role !== "ADMIN") throw new AppError(403, "Only an administrator can add staff.", "FORBIDDEN");
    const existing = await prisma.user.findUnique({ where: { email: req.body.email } });
    if (existing) throw new AppError(409, "That email is already in use.", "EMAIL_IN_USE");
    const user = await prisma.user.create({
      data: {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        phone: req.body.phone,
        passwordHash: await hashPassword(req.body.password),
        role: req.body.role,
        emailVerifiedAt: new Date(),
      },
      select: { id: true, firstName: true, lastName: true, email: true, role: true },
    });
    await writeAudit({ actorId: req.user!.id, action: "staff.create", entity: "User", entityId: user.id });
    res.status(201).json({ data: user });
  }),
);

router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findFirst({
      where: { id: req.params.id, role: "CUSTOMER", deletedAt: null },
      include: {
        customerProfile: true,
        ownedEnquiries: { orderBy: { createdAt: "desc" } },
        quotationsOwned: { include: { items: true }, orderBy: { createdAt: "desc" } },
        projectsOwned: {
          include: { milestones: true, invoices: true, payments: { where: { status: "SUCCESS" } } },
          orderBy: { createdAt: "desc" },
        },
        payments: { orderBy: { createdAt: "desc" } },
        invoices: { orderBy: { issuedAt: "desc" } },
        tickets: { orderBy: { createdAt: "desc" } },
        warranties: true,
      },
    });
    if (!user) throw new AppError(404, "Customer not found.", "NOT_FOUND");
    const { passwordHash: _hash, refreshTokenHash: _refresh, ...safe } = user;
    res.json({ data: safe });
  }),
);

router.post(
  "/",
  validate(
    z.object({
      firstName: z.string().min(2).max(60),
      lastName: z.string().min(2).max(60),
      email: z.string().email().toLowerCase(),
      phone: z.string().min(7).max(20),
      password: z.string().min(8).optional(),
      companyName: z.string().max(120).nullable().optional(),
      address: z.string().max(300).nullable().optional(),
      city: z.string().max(80).nullable().optional(),
      state: z.string().max(80).nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const existing = await prisma.user.findUnique({ where: { email: req.body.email } });
    if (existing) throw new AppError(409, "That email is already in use.", "EMAIL_IN_USE");
    const user = await prisma.user.create({
      data: {
        firstName: req.body.firstName,
        lastName: req.body.lastName,
        email: req.body.email,
        phone: req.body.phone,
        passwordHash: await hashPassword(req.body.password ?? "ChangeMe123!"),
        role: "CUSTOMER",
        customerProfile: {
          create: {
            companyName: req.body.companyName,
            address: req.body.address,
            city: req.body.city,
            state: req.body.state,
          },
        },
      },
      include: { customerProfile: true },
    });
    await writeAudit({ actorId: req.user!.id, action: "customer.create", entity: "User", entityId: user.id });
    const { passwordHash: _hash, refreshTokenHash: _refresh, ...safe } = user;
    res.status(201).json({ data: safe });
  }),
);

router.patch(
  "/:id",
  validate(
    z.object({
      firstName: z.string().min(2).max(60).optional(),
      lastName: z.string().min(2).max(60).optional(),
      phone: z.string().min(7).max(20).optional(),
      status: z.enum(["ACTIVE", "PENDING", "SUSPENDED"]).optional(),
      companyName: z.string().max(120).nullable().optional(),
      address: z.string().max(300).nullable().optional(),
      city: z.string().max(80).nullable().optional(),
      state: z.string().max(80).nullable().optional(),
      notes: z.string().max(3000).nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const existing = await prisma.user.findFirst({ where: { id: req.params.id, role: "CUSTOMER", deletedAt: null } });
    if (!existing) throw new AppError(404, "Customer not found.", "NOT_FOUND");
    const { companyName, address, city, state, notes, ...userFields } = req.body;
    await prisma.user.update({ where: { id: existing.id }, data: userFields });
    await prisma.customerProfile.upsert({
      where: { userId: existing.id },
      create: { userId: existing.id, companyName, address, city, state, notes },
      update: { companyName, address, city, state, notes },
    });
    await writeAudit({
      actorId: req.user!.id,
      action: "customer.update",
      entity: "User",
      entityId: existing.id,
      metadata: req.body,
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: existing.id }, include: { customerProfile: true } });
    const { passwordHash: _hash, refreshTokenHash: _refresh, ...safe } = user;
    res.json({ data: safe });
  }),
);

router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    if (req.user!.role !== "ADMIN") throw new AppError(403, "Only an administrator can archive a customer.", "FORBIDDEN");
    const existing = await prisma.user.findFirst({ where: { id: req.params.id, role: "CUSTOMER" } });
    if (!existing) throw new AppError(404, "Customer not found.");
    await prisma.user.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), status: "SUSPENDED", refreshTokenHash: null },
    });
    await writeAudit({ actorId: req.user!.id, action: "customer.archive", entity: "User", entityId: existing.id });
    res.status(204).send();
  }),
);

export default router;
