import { Router } from "express";
import { z } from "zod";
import { writeAudit } from "../../lib/audit.js";
import { AppError, asyncHandler, parsePagination } from "../../lib/http.js";
import { notifyUser } from "../../lib/notifications.js";
import { appendOrderHistory } from "../../lib/orders.js";
import { prisma } from "../../lib/prisma.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

const statusLabels: Record<string, string> = {
  PENDING: "waiting for confirmation",
  CONFIRMED: "confirmed",
  SHIPPED: "on the way",
  DELIVERED: "delivered",
  CANCELLED: "cancelled",
};

router.get(
  "/orders",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const where = {
      ...(status ? { status: status as "PENDING" } : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" as const } },
              { customerName: { contains: search, mode: "insensitive" as const } },
              { customer: { email: { contains: search, mode: "insensitive" as const } } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.marketplaceOrder.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          items: true,
          invoice: { select: { id: true, number: true, status: true } },
        },
      }),
      prisma.marketplaceOrder.count({ where }),
    ]);
    res.json({ data: { items, total, page, limit } });
  }),
);

router.patch(
  "/orders/:id",
  validate(z.object({ status: z.enum(["PENDING", "CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED"]) })),
  asyncHandler(async (req, res) => {
    const existing = await prisma.marketplaceOrder.findUnique({ where: { id: req.params.id }, include: { items: true } });
    if (!existing) throw new AppError(404, "Order not found.", "NOT_FOUND");
    const order = await prisma.$transaction(async (tx) => {
      const changed = existing.status !== req.body.status;
      const updated = await tx.marketplaceOrder.update({
        where: { id: existing.id },
        data: {
          status: req.body.status,
          ...(changed ? { statusHistory: appendOrderHistory(existing.statusHistory, req.body.status) } : {}),
        },
        include: {
          items: true,
          invoice: { select: { id: true, number: true, status: true } },
          customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        },
      });
      if (req.body.status === "CANCELLED" && existing.status !== "CANCELLED") {
        for (const item of existing.items) {
          if (!item.productId) continue;
          await tx.product.update({
            where: { id: item.productId },
            data: { stockQuantity: { increment: item.quantity } },
          });
          await tx.inventoryMovement.create({
            data: {
              productId: item.productId,
              type: "IN",
              quantity: item.quantity,
              reason: `Order ${existing.reference} cancelled`,
              reference: existing.reference,
              createdById: req.user!.id,
            },
          });
        }
      }
      return updated;
    });
    await notifyUser({
      userId: existing.customerId,
      type: "SYSTEM",
      title: "Your order was updated",
      message: `${order.reference} is now ${statusLabels[order.status] ?? order.status.toLowerCase()}.`,
      link: "/portal/marketplace",
    });
    await writeAudit({ actorId: req.user!.id, action: "order.update", entity: "MarketplaceOrder", entityId: order.id, metadata: req.body });
    res.json({ data: order });
  }),
);

export default router;
