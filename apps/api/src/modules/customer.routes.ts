import { Router } from "express";
import { z } from "zod";
import { maintenanceSchema, marketplaceOrderSchema, reviewSchema, ticketSchema } from "@solar/validation";
import { env } from "../config/env.js";
import { notifyAdmin, sendEmail } from "../emails/service.js";
import { supportUpdateEmail } from "../emails/templates.js";
import { reference } from "../lib/crypto.js";
import { AppError, asyncHandler, parsePagination } from "../lib/http.js";
import { notifyAdmins, notifyUser } from "../lib/notifications.js";
import { appendOrderHistory } from "../lib/orders.js";
import { initializePaystack } from "../lib/paystack.js";
import { prisma } from "../lib/prisma.js";
import { acceptQuotation } from "../lib/projects.js";
import { authenticate, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authenticate, requireRole("CUSTOMER"));

// Real sales and approved review scores for marketplace product cards.
async function marketProductStats(productIds: string[]) {
  if (!productIds.length) return new Map<string, { unitsSold: number; rating: number | null; ratingCount: number }>();
  const [sales, ratings] = await Promise.all([
    prisma.marketplaceOrderItem.groupBy({
      by: ["productId"],
      where: {
        productId: { in: productIds },
        order: { paidAt: { not: null }, status: { not: "CANCELLED" } },
      },
      _sum: { quantity: true },
    }),
    prisma.review.groupBy({
      by: ["productId"],
      where: { productId: { in: productIds }, status: "APPROVED" },
      _avg: { rating: true },
      _count: { _all: true },
    }),
  ]);
  const map = new Map<string, { unitsSold: number; rating: number | null; ratingCount: number }>();
  for (const id of productIds) map.set(id, { unitsSold: 0, rating: null, ratingCount: 0 });
  for (const row of sales) {
    if (!row.productId) continue;
    const entry = map.get(row.productId);
    if (entry) entry.unitsSold = row._sum.quantity ?? 0;
  }
  for (const row of ratings) {
    if (!row.productId) continue;
    const entry = map.get(row.productId);
    if (entry) {
      entry.ratingCount = row._count._all;
      entry.rating = row._avg.rating === null ? null : Math.round(row._avg.rating * 10) / 10;
    }
  }
  return map;
}

const owns = (customerId: string, userId: string) => {
  if (customerId !== userId) throw new AppError(404, "We could not find that record.", "NOT_FOUND");
};

router.get(
  "/summary",
  asyncHandler(async (req, res) => {
    const customerId = req.user!.id;
    const [enquiries, quotations, projects, invoices, payments, tickets, notifications] = await Promise.all([
      prisma.enquiry.count({ where: { userId: customerId, deletedAt: null } }),
      prisma.quotation.count({ where: { customerId } }),
      prisma.project.findMany({
        where: { customerId },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { milestones: { orderBy: { sortOrder: "asc" } } },
      }),
      prisma.invoice.findMany({ where: { customerId, status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } } }),
      prisma.payment.findMany({ where: { customerId, status: "SUCCESS" }, orderBy: { paidAt: "desc" }, take: 3 }),
      prisma.supportTicket.count({ where: { customerId, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.notification.findMany({
        where: { userId: customerId },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    const outstanding = invoices.reduce((sum, invoice) => sum + Number(invoice.total) - Number(invoice.amountPaid), 0);
    res.json({
      data: {
        counts: { enquiries, quotations, projects: projects.length, openTickets: tickets },
        outstanding,
        projects,
        recentPayments: payments,
        notifications,
        unreadNotifications: notifications.filter((item) => !item.readAt).length,
      },
    });
  }),
);

router.get(
  "/enquiries",
  asyncHandler(async (req, res) => {
    const enquiries = await prisma.enquiry.findMany({
      where: { userId: req.user!.id, deletedAt: null },
      orderBy: { createdAt: "desc" },
      include: { calculation: { select: { id: true, result: true } }, quotations: { select: { id: true, reference: true, status: true } } },
    });
    res.json({ data: enquiries });
  }),
);

router.get(
  "/quotations",
  asyncHandler(async (req, res) => {
    const quotations = await prisma.quotation.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { items: true, project: { select: { id: true, reference: true } } },
    });
    res.json({ data: quotations });
  }),
);

router.get(
  "/quotations/:id",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({
      where: { id: req.params.id },
      include: { items: { orderBy: { sortOrder: "asc" } }, project: true },
    });
    if (!quotation || quotation.customerId !== req.user!.id) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    res.json({ data: quotation });
  }),
);

router.post(
  "/quotations/:id/accept",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!quotation || quotation.customerId !== req.user!.id) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    try {
      await acceptQuotation(quotation.id);
    } catch (error) {
      if (error instanceof Error && error.message === "QUOTATION_EXPIRED") {
        throw new AppError(410, "This quotation has expired.", "QUOTATION_EXPIRED");
      }
      throw error;
    }
    await notifyUser({
      userId: req.user!.id,
      type: "QUOTATION",
      title: "Quotation accepted",
      message: `You accepted ${quotation.reference}. A deposit invoice is ready.`,
      link: "/portal/invoices",
    });
    res.json({ data: { status: "ACCEPTED" } });
  }),
);

router.post(
  "/quotations/:id/reject",
  validate(z.object({ note: z.string().max(1000).optional() })),
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { id: req.params.id } });
    if (!quotation || quotation.customerId !== req.user!.id) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    if (quotation.status === "ACCEPTED") throw new AppError(409, "This quotation is already accepted.", "ALREADY_ACCEPTED");
    await prisma.quotation.update({
      where: { id: quotation.id },
      data: {
        status: "REJECTED",
        rejectedAt: new Date(),
        notes: req.body.note ? `${quotation.notes ?? ""}\nCustomer note: ${req.body.note}` : quotation.notes,
      },
    });
    if (quotation.enquiryId) {
      await prisma.enquiry.update({ where: { id: quotation.enquiryId }, data: { status: "REJECTED" } });
    }
    res.json({ data: { status: "REJECTED" } });
  }),
);

router.get(
  "/projects",
  asyncHandler(async (req, res) => {
    const projects = await prisma.project.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { milestones: { orderBy: { sortOrder: "asc" } }, images: { take: 3 } },
    });
    res.json({ data: projects });
  }),
);

router.get(
  "/projects/:id",
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        milestones: { orderBy: { sortOrder: "asc" } },
        equipment: true,
        images: true,
        invoices: { include: { items: true } },
        payments: { where: { status: "SUCCESS" }, orderBy: { paidAt: "desc" } },
        warranties: true,
      },
    });
    if (!project || project.customerId !== req.user!.id) throw new AppError(404, "Project not found.", "NOT_FOUND");
    const { internalNotes: _internalNotes, ...safe } = project;
    res.json({ data: safe });
  }),
);

router.get(
  "/payments",
  asyncHandler(async (req, res) => {
    const payments = await prisma.payment.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: {
        invoice: { select: { number: true } },
        project: { select: { reference: true, title: true } },
        quotation: { select: { reference: true } },
      },
    });
    res.json({ data: payments });
  }),
);

router.get(
  "/invoices",
  asyncHandler(async (req, res) => {
    const invoices = await prisma.invoice.findMany({
      where: { customerId: req.user!.id },
      orderBy: { issuedAt: "desc" },
      include: { items: true, payments: { where: { status: "SUCCESS" } } },
    });
    res.json({ data: invoices });
  }),
);

router.get(
  "/invoices/:id",
  asyncHandler(async (req, res) => {
    const invoice = await prisma.invoice.findUnique({
      where: { id: req.params.id },
      include: { items: true, payments: { where: { status: "SUCCESS" } }, customer: true },
    });
    if (!invoice || invoice.customerId !== req.user!.id) throw new AppError(404, "Invoice not found.", "NOT_FOUND");
    res.json({ data: invoice });
  }),
);

router.get(
  "/tickets",
  asyncHandler(async (req, res) => {
    const tickets = await prisma.supportTicket.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { messages: { orderBy: { createdAt: "asc" }, take: 1 }, project: { select: { title: true } } },
    });
    res.json({ data: tickets });
  }),
);

router.get(
  "/tickets/:id",
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findUnique({
      where: { id: req.params.id },
      include: { messages: { orderBy: { createdAt: "asc" } }, project: { select: { title: true } } },
    });
    if (!ticket || ticket.customerId !== req.user!.id) throw new AppError(404, "Ticket not found.", "NOT_FOUND");
    res.json({ data: ticket });
  }),
);

router.post(
  "/tickets",
  validate(ticketSchema),
  asyncHandler(async (req, res) => {
    const input = req.body;
    if (input.projectId) {
      const project = await prisma.project.findUnique({ where: { id: input.projectId } });
      if (!project || project.customerId !== req.user!.id) throw new AppError(404, "Project not found.");
    }
    const ref = reference("TKT");
    const ticket = await prisma.supportTicket.create({
      data: {
        reference: ref,
        customerId: req.user!.id,
        projectId: input.projectId || null,
        category: input.category,
        subject: input.subject,
        description: input.description,
        attachments: input.attachments,
        messages: { create: { authorId: req.user!.id, body: input.description, attachments: input.attachments } },
      },
    });
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    void notifyAdmin(
      "support-ticket-admin",
      supportUpdateEmail({ name: "Team", reference: ref, status: "OPEN", subject: input.subject }),
    );
    void sendEmail(
      user.email,
      "support-created",
      supportUpdateEmail({ name: user.firstName, reference: ref, status: "OPEN", subject: input.subject }),
    );
    await notifyUser({
      userId: user.id,
      type: "SUPPORT",
      title: "Support ticket created",
      message: `We received ${ref}. Our team will review it.`,
      link: "/portal/support",
    });
    await notifyAdmins({
      type: "SUPPORT",
      title: "New support ticket",
      message: `${ref}: ${input.subject}`,
      link: "/admin/support",
    });
    res.status(201).json({ data: ticket });
  }),
);

router.post(
  "/tickets/:id/messages",
  validate(z.object({ body: z.string().trim().min(1).max(4000), attachments: z.array(z.string().url()).max(4).default([]) })),
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    if (!ticket || ticket.customerId !== req.user!.id) throw new AppError(404, "Ticket not found.", "NOT_FOUND");
    if (ticket.status === "CLOSED") throw new AppError(409, "This ticket is closed. Please open a new ticket.", "TICKET_CLOSED");
    const message = await prisma.ticketMessage.create({
      data: { ticketId: ticket.id, authorId: req.user!.id, body: req.body.body, attachments: req.body.attachments },
    });
    await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: { status: "OPEN", updatedAt: new Date() },
    });
    await notifyAdmins({
      type: "SUPPORT",
      title: "New customer reply",
      message: `${ticket.reference}: ${req.body.body.slice(0, 100)}`,
      link: "/admin/support",
    });
    res.status(201).json({ data: message });
  }),
);

router.get(
  "/maintenance",
  asyncHandler(async (req, res) => {
    const requests = await prisma.maintenanceRequest.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { project: { select: { title: true } } },
    });
    res.json({ data: requests });
  }),
);

router.post(
  "/maintenance",
  validate(maintenanceSchema),
  asyncHandler(async (req, res) => {
    const input = req.body;
    if (input.projectId) {
      const project = await prisma.project.findUnique({ where: { id: input.projectId } });
      if (!project || project.customerId !== req.user!.id) throw new AppError(404, "Project not found.");
    }
    const request = await prisma.maintenanceRequest.create({
      data: {
        reference: reference("MNT"),
        customerId: req.user!.id,
        projectId: input.projectId || null,
        type: input.type,
        description: input.description,
        preferredDate: input.preferredDate ? new Date(input.preferredDate) : null,
      },
    });
    await notifyUser({
      userId: req.user!.id,
      type: "SUPPORT",
      title: "Maintenance request received",
      message: `Reference ${request.reference}. Our team will contact you to schedule a visit.`,
      link: "/portal/maintenance",
    });
    res.status(201).json({ data: request });
  }),
);

router.get(
  "/warranties",
  asyncHandler(async (req, res) => {
    const warranties = await prisma.warranty.findMany({
      where: { customerId: req.user!.id },
      orderBy: { expiresAt: "asc" },
      include: { project: { select: { title: true, reference: true } } },
    });
    res.json({ data: warranties });
  }),
);

router.get(
  "/notifications",
  asyncHandler(async (req, res) => {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.json({ data: notifications });
  }),
);

router.patch(
  "/notifications/:id/read",
  asyncHandler(async (req, res) => {
    const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!notification || notification.userId !== req.user!.id) throw new AppError(404, "We could not find that message.");
    await prisma.notification.update({ where: { id: notification.id }, data: { readAt: new Date() } });
    res.json({ data: { read: true } });
  }),
);

router.post(
  "/notifications/read-all",
  asyncHandler(async (req, res) => {
    await prisma.notification.updateMany({ where: { userId: req.user!.id, readAt: null }, data: { readAt: new Date() } });
    res.json({ data: { read: true } });
  }),
);

router.get(
  "/reviews",
  asyncHandler(async (req, res) => {
    const reviews = await prisma.review.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { project: { select: { title: true, reference: true } } },
    });
    res.json({ data: reviews });
  }),
);

router.post(
  "/reviews",
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    if (req.body.projectId) {
      const project = await prisma.project.findUnique({ where: { id: req.body.projectId } });
      if (!project || project.customerId !== user.id) throw new AppError(404, "Project not found.");
    }
    const review = await prisma.review.create({
      data: {
        customerId: user.id,
        projectId: req.body.projectId || null,
        name: `${user.firstName} ${user.lastName.charAt(0)}.`,
        rating: req.body.rating,
        title: req.body.title,
        content: req.body.content,
        status: "PENDING",
      },
    });
    await notifyUser({
      userId: user.id,
      type: "SYSTEM",
      title: "Review received",
      message: "Thank you. Our team will check your review before it appears on the website.",
      link: "/portal/reviews",
    });
    res.status(201).json({ data: review });
  }),
);

router.get(
  "/marketplace/products",
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query as Record<string, unknown>);
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const category = typeof req.query.category === "string" && req.query.category !== "ALL" ? req.query.category : undefined;
    const where = {
      deletedAt: null,
      active: true,
      marketplace: true,
      ...(category ? { category: category as "ACCESSORY" } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search, mode: "insensitive" as const } },
              { brand: { contains: search, mode: "insensitive" as const } },
              { description: { contains: search, mode: "insensitive" as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ category: "asc" }, { name: "asc" }],
        select: {
          id: true,
          name: true,
          brand: true,
          category: true,
          description: true,
          price: true,
          stockQuantity: true,
          warrantyMonths: true,
          imageUrl: true,
          createdAt: true,
        },
      }),
      prisma.product.count({ where }),
    ]);
    const stats = await marketProductStats(items.map((item) => item.id));
    res.json({
      data: {
        items: items.map((item) => ({ ...item, ...stats.get(item.id) })),
        total,
        page,
        limit,
      },
    });
  }),
);

router.get(
  "/marketplace/products/:id",
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        name: true,
        brand: true,
        category: true,
        description: true,
        specs: true,
        price: true,
        stockQuantity: true,
        warrantyMonths: true,
        imageUrl: true,
        createdAt: true,
        active: true,
        marketplace: true,
        deletedAt: true,
      },
    });
    if (!product || product.deletedAt || !product.active || !product.marketplace) {
      throw new AppError(404, "This product is not for sale right now.", "NOT_FOUND");
    }
    const { active: _active, marketplace: _marketplace, deletedAt: _deletedAt, ...safe } = product;
    const stats = await marketProductStats([product.id]);
    const reviews = await prisma.review.findMany({
      where: { productId: product.id, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: { id: true, name: true, rating: true, title: true, content: true, createdAt: true },
    });
    res.json({ data: { ...safe, ...stats.get(product.id), reviews } });
  }),
);

router.post(
  "/marketplace/products/:id/reviews",
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product || product.deletedAt || !product.active || !product.marketplace) {
      throw new AppError(404, "This product is not for sale right now.", "NOT_FOUND");
    }
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    const review = await prisma.review.create({
      data: {
        customerId: user.id,
        productId: product.id,
        name: `${user.firstName} ${user.lastName.charAt(0)}.`,
        rating: req.body.rating,
        title: req.body.title,
        content: req.body.content,
        status: "PENDING",
      },
    });
    await notifyUser({
      userId: user.id,
      type: "SYSTEM",
      title: "Review received",
      message: "Thank you. Our team will check your review before it appears on the product page.",
      link: `/portal/marketplace/${product.id}`,
    });
    await notifyAdmins({
      type: "SYSTEM",
      title: "New product review",
      message: `${user.firstName} ${user.lastName} reviewed ${product.name}.`,
      link: "/admin/reviews",
    });
    res.status(201).json({ data: review });
  }),
);

router.get(
  "/marketplace/orders",
  asyncHandler(async (req, res) => {
    const orders = await prisma.marketplaceOrder.findMany({
      where: { customerId: req.user!.id },
      orderBy: { createdAt: "desc" },
      include: { items: true },
    });
    res.json({ data: orders });
  }),
);

router.post(
  "/marketplace/orders",
  validate(marketplaceOrderSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    const input = req.body as { items: Array<{ productId: string; quantity: number }>; customerName: string; phone: string; address: string; city: string; state: string; note?: string };

    const merged = new Map<string, number>();
    for (const item of input.items) {
      merged.set(item.productId, (merged.get(item.productId) ?? 0) + item.quantity);
    }

    const order = await prisma.$transaction(async (tx) => {
      const lines = [];
      let total = 0;
      for (const [productId, quantity] of merged) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product || product.deletedAt || !product.active || !product.marketplace) {
          throw new AppError(404, "One of the items in your cart is no longer for sale. Check your cart and try again.", "PRODUCT_UNAVAILABLE");
        }
        if (quantity > product.stockQuantity) {
          throw new AppError(422, `Only ${product.stockQuantity} of ${product.name} is left in stock. Change the quantity and try again.`, "OUT_OF_STOCK");
        }
        const unitPrice = Number(product.price);
        const lineTotal = unitPrice * quantity;
        total += lineTotal;
        lines.push({ productId: product.id, name: product.name, unitPrice, quantity, total: lineTotal });
      }

      const ref = reference("ORD");
      const created = await tx.marketplaceOrder.create({
        data: {
          reference: ref,
          customerId: user.id,
          customerName: input.customerName,
          phone: input.phone,
          address: input.address,
          city: input.city,
          state: input.state,
          note: input.note || null,
          total,
          statusHistory: appendOrderHistory([], "PENDING"),
          items: { create: lines },
        },
        include: { items: true },
      });

      for (const line of lines) {
        await tx.product.update({
          where: { id: line.productId },
          data: { stockQuantity: { decrement: line.quantity } },
        });
        await tx.inventoryMovement.create({
          data: {
            productId: line.productId,
            type: "OUT",
            quantity: line.quantity,
            reason: `Marketplace order ${ref}`,
            reference: ref,
          },
        });
      }
      return created;
    });

    await notifyUser({
      userId: user.id,
      type: "SYSTEM",
      title: "Order received",
      message: `We received order ${order.reference}. Our team will contact you to confirm delivery.`,
      link: "/portal/marketplace",
    });
    await notifyAdmins({
      type: "SYSTEM",
      title: "New marketplace order",
      message: `${order.reference} from ${input.customerName} in ${input.city}.`,
      link: "/admin/orders",
    });
    res.status(201).json({ data: order });
  }),
);

router.post(
  "/marketplace/orders/:id/pay",
  asyncHandler(async (req, res) => {
    if (!env.PAYSTACK_SECRET_KEY) {
      throw new AppError(
        503,
        "Online payment is not configured yet. Please contact us to pay by transfer.",
        "PAYMENT_NOT_CONFIGURED",
      );
    }
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    const order = await prisma.marketplaceOrder.findUnique({ where: { id: req.params.id } });
    if (!order || order.customerId !== user.id) throw new AppError(404, "Order not found.", "NOT_FOUND");
    if (order.invoiceId || order.paidAt) throw new AppError(409, "This order is already paid.", "ORDER_PAID");
    if (order.status === "CANCELLED") throw new AppError(409, "This order was cancelled.", "ORDER_CANCELLED");

    const paymentReference = reference("PAY");
    const payment = await prisma.$transaction(async (tx) => {
      if (order.paymentReference) {
        await tx.payment.updateMany({
          where: { reference: order.paymentReference, status: "PENDING" },
          data: { status: "ABANDONED" },
        });
      }
      const created = await tx.payment.create({
        data: {
          reference: paymentReference,
          customerId: user.id,
          amount: order.total,
          purpose: "MARKETPLACE",
          status: "PENDING",
          metadata: { kind: "marketplace_order", orderId: order.id, orderReference: order.reference },
        },
      });
      await tx.marketplaceOrder.update({ where: { id: order.id }, data: { paymentReference } });
      return created;
    });

    try {
      const transaction = await initializePaystack({
        email: user.email,
        amountNaira: Number(order.total),
        reference: paymentReference,
        callbackUrl: `${env.WEB_URL}/portal/marketplace?reference=${paymentReference}&order=${encodeURIComponent(order.reference)}`,
        metadata: {
          paymentId: payment.id,
          customerId: user.id,
          orderId: order.id,
          orderReference: order.reference,
          purpose: "MARKETPLACE",
        },
      });
      res.status(201).json({
        data: {
          reference: paymentReference,
          authorizationUrl: transaction.authorization_url,
          amount: Number(order.total),
        },
      });
    } catch (error) {
      await prisma.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } });
      if (error instanceof Error && error.message === "PAYSTACK_NOT_CONFIGURED") {
        throw new AppError(503, "Online payment is not ready yet. Please pay by transfer or contact us.", "PAYMENT_NOT_CONFIGURED");
      }
      throw new AppError(502, "We could not start your payment. Please try again.", "PAYSTACK_ERROR");
    }
  }),
);

export default router;
