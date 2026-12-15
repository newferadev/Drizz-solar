import { Router } from "express";
import { z } from "zod";
import { writeAudit } from "../../lib/audit.js";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

router.get(
  "/products",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" && req.query.category !== "ALL" ? req.query.category : undefined;
    const where = {
      deletedAt: null,
      ...(category ? { category: category as "INVERTER" } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { sku: { contains: search, mode: "insensitive" as const } },
              { brand: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.product.findMany({ where, skip, take: limit, orderBy: { name: "asc" }, include: { supplier: true } }),
      prisma.product.count({ where }),
    ]);
    res.json({ data: { items, total, page, limit } });
  }),
);

router.post(
  "/products",
  validate(
    z.object({
      sku: z.string().trim().min(2).max(60),
      name: z.string().trim().min(2).max(160),
      brand: z.string().max(80).optional(),
      category: z.enum(["INVERTER", "BATTERY", "PANEL", "MOUNTING", "CABLE", "ACCESSORY", "SERVICE", "OTHER"]),
      description: z.string().max(2000).optional(),
      price: z.coerce.number().nonnegative(),
      costPrice: z.coerce.number().nonnegative().optional(),
      stockQuantity: z.coerce.number().int().min(0).default(0),
      lowStockThreshold: z.coerce.number().int().min(0).default(3),
      warrantyMonths: z.coerce.number().int().min(0).max(240).optional(),
      imageUrl: z.string().url().optional(),
      supplierId: z.string().nullable().optional(),
      marketplace: z.boolean().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.create({
      data: {
        sku: req.body.sku,
        name: req.body.name,
        brand: req.body.brand,
        category: req.body.category,
        description: req.body.description,
        price: req.body.price,
        costPrice: req.body.costPrice,
        stockQuantity: req.body.stockQuantity,
        lowStockThreshold: req.body.lowStockThreshold,
        warrantyMonths: req.body.warrantyMonths,
        imageUrl: req.body.imageUrl,
        supplierId: req.body.supplierId || null,
        marketplace: req.body.marketplace ?? true,
      },
    });
    await writeAudit({ actorId: req.user!.id, action: "product.create", entity: "Product", entityId: product.id });
    res.status(201).json({ data: product });
  }),
);

router.patch(
  "/products/:id",
  validate(
    z.object({
      name: z.string().min(2).max(160).optional(),
      brand: z.string().max(80).nullable().optional(),
      category: z.enum(["INVERTER", "BATTERY", "PANEL", "MOUNTING", "CABLE", "ACCESSORY", "SERVICE", "OTHER"]).optional(),
      description: z.string().max(2000).nullable().optional(),
      price: z.coerce.number().nonnegative().optional(),
      costPrice: z.coerce.number().nonnegative().nullable().optional(),
      lowStockThreshold: z.coerce.number().int().min(0).optional(),
      warrantyMonths: z.coerce.number().int().min(0).max(240).nullable().optional(),
      imageUrl: z.string().url().nullable().optional(),
      active: z.boolean().optional(),
      marketplace: z.boolean().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.update({ where: { id: req.params.id }, data: req.body });
    await writeAudit({ actorId: req.user!.id, action: "product.update", entity: "Product", entityId: product.id, metadata: req.body });
    res.json({ data: product });
  }),
);

router.delete(
  "/products/:id",
  asyncHandler(async (req, res) => {
    if (req.user!.role !== "ADMIN") throw new AppError(403, "Only an administrator can archive a product.", "FORBIDDEN");
    await prisma.product.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), active: false } });
    await writeAudit({ actorId: req.user!.id, action: "product.archive", entity: "Product", entityId: req.params.id });
    res.status(204).send();
  }),
);

router.get(
  "/inventory",
  asyncHandler(async (_req, res) => {
    const [products, movements, suppliers] = await Promise.all([
      prisma.product.findMany({
        where: { deletedAt: null },
        orderBy: { stockQuantity: "asc" },
        include: { supplier: { select: { id: true, name: true } } },
      }),
      prisma.inventoryMovement.findMany({
        orderBy: { createdAt: "desc" },
        take: 30,
        include: { product: { select: { name: true, sku: true } }, createdBy: { select: { firstName: true, lastName: true } } },
      }),
      prisma.supplier.findMany({ orderBy: { name: "asc" } }),
    ]);
    res.json({
      data: {
        products,
        movements,
        suppliers,
        lowStock: products.filter((product) => product.stockQuantity <= product.lowStockThreshold),
      },
    });
  }),
);

router.post(
  "/inventory/movements",
  validate(
    z.object({
      productId: z.string().min(1),
      type: z.enum(["IN", "OUT", "ADJUSTMENT"]),
      quantity: z.coerce.number().int().positive(),
      reason: z.string().trim().min(2).max(240),
      reference: z.string().max(120).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({ where: { id: req.body.productId } });
    if (!product) throw new AppError(404, "Product not found.", "NOT_FOUND");
    const delta = req.body.type === "IN" ? req.body.quantity : req.body.type === "OUT" ? -req.body.quantity : req.body.quantity;
    if (product.stockQuantity + delta < 0) {
      throw new AppError(422, "There is not enough stock for this change. Check the quantity.", "INVALID_STOCK");
    }
    const movement = await prisma.$transaction(async (tx) => {
      const created = await tx.inventoryMovement.create({
        data: {
          productId: product.id,
          type: req.body.type,
          quantity: req.body.quantity,
          reason: req.body.reason,
          reference: req.body.reference,
          createdById: req.user!.id,
        },
      });
      await tx.product.update({ where: { id: product.id }, data: { stockQuantity: product.stockQuantity + delta } });
      return created;
    });
    await writeAudit({ actorId: req.user!.id, action: "inventory.movement", entity: "Product", entityId: product.id, metadata: req.body });
    res.status(201).json({ data: movement });
  }),
);

router.get(
  "/suppliers",
  asyncHandler(async (_req, res) => {
    res.json({ data: await prisma.supplier.findMany({ orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } }) });
  }),
);

router.post(
  "/suppliers",
  validate(
    z.object({
      name: z.string().trim().min(2).max(160),
      contact: z.string().max(120).optional(),
      phone: z.string().max(20).optional(),
      email: z.string().email().optional(),
      address: z.string().max(300).optional(),
      notes: z.string().max(1000).optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const supplier = await prisma.supplier.create({ data: req.body });
    res.status(201).json({ data: supplier });
  }),
);

export default router;
