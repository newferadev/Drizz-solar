import { Router } from "express";
import { z } from "zod";
import { paymentInitSchema } from "@solar/validation";
import { formatNaira } from "@solar/shared";
import { env } from "../config/env.js";
import { notifyAdmin, sendEmail } from "../emails/service.js";
import { marketplaceInvoiceEmail, marketplacePaidAdminEmail, paymentEmail } from "../emails/templates.js";
import { reference as makeReference } from "../lib/crypto.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { notifyAdmins, notifyUser } from "../lib/notifications.js";
import { appendOrderHistory } from "../lib/orders.js";
import { initializePaystack, validPaystackSignature, verifyPaystack, type PaystackTransaction } from "../lib/paystack.js";
import { prisma } from "../lib/prisma.js";
import { authenticate, requireRole } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

export async function applyVerifiedPayment(paystack: PaystackTransaction) {
  if (paystack.status !== "success") {
    throw new AppError(402, "This payment was not successful.", "PAYMENT_NOT_SUCCESSFUL");
  }
  const payment = await prisma.payment.findUnique({
    where: { reference: paystack.reference },
    include: { customer: true, invoice: true },
  });
  if (!payment) throw new AppError(404, "We could not find this payment.", "NOT_FOUND");
  if (payment.status === "SUCCESS") return payment;
  if (paystack.amount < Math.round(Number(payment.amount) * 100)) {
    throw new AppError(422, "The amount we received is different from the amount due. Please contact us so we can check it.", "AMOUNT_MISMATCH");
  }

  const updated = await prisma.$transaction(async (tx) => {
    const fresh = await tx.payment.findUniqueOrThrow({ where: { id: payment.id } });
    if (fresh.status === "SUCCESS") return fresh;

    const result = await tx.payment.update({
      where: { id: payment.id },
      data: {
        status: "SUCCESS",
        paystackReference: paystack.reference,
        channel: paystack.channel ?? "paystack",
        paidAt: paystack.paid_at ? new Date(paystack.paid_at) : new Date(),
        metadata: {
          paystackId: paystack.id,
          gatewayResponse: paystack.gateway_response ?? null,
          currency: paystack.currency,
        },
      },
    });

    if (payment.invoiceId) {
      const invoice = await tx.invoice.findUnique({ where: { id: payment.invoiceId } });
      if (invoice) {
        const paid = Number(invoice.amountPaid) + Number(payment.amount);
        await tx.invoice.update({
          where: { id: invoice.id },
          data: {
            amountPaid: paid,
            status: paid >= Number(invoice.total) ? "PAID" : "PARTIALLY_PAID",
          },
        });
      }
    }

    if (payment.projectId) {
      const project = await tx.project.findUnique({ where: { id: payment.projectId } });
      if (project && project.status === "PAYMENT_PENDING") {
        await tx.project.update({
          where: { id: project.id },
          data: {
            status: "PROCUREMENT",
            progress: 25,
            milestones: {
              updateMany: {
                where: { projectId: project.id, name: "Procurement" },
                data: { status: "IN_PROGRESS" },
              },
            },
          },
        });
      }
    }

    // Marketplace order: create the paid invoice and stamp the order.
    if (payment.purpose === "MARKETPLACE") {
      const order = await tx.marketplaceOrder.findUnique({
        where: { paymentReference: payment.reference },
        include: { items: true },
      });
      if (order && !order.invoiceId) {
        const paidAt = paystack.paid_at ? new Date(paystack.paid_at) : new Date();
        const invoice = await tx.invoice.create({
          data: {
            number: makeReference("INV"),
            customerId: order.customerId,
            status: "PAID",
            subtotal: order.total,
            tax: 0,
            total: order.total,
            amountPaid: order.total,
            dueDate: paidAt,
            issuedAt: paidAt,
            notes: `Paid marketplace order ${order.reference}. Payment reference ${payment.reference}.`,
            items: {
              create: order.items.map((item) => ({
                description: item.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                total: item.total,
              })),
            },
          },
        });
        await tx.marketplaceOrder.update({
          where: { id: order.id },
          data: {
            invoiceId: invoice.id,
            paidAt,
            statusHistory: appendOrderHistory(order.statusHistory, "PAID", paidAt),
          },
        });
        await tx.payment.update({ where: { id: payment.id }, data: { invoiceId: invoice.id } });
      }
    }

    await tx.auditLog.create({
      data: {
        action: "payment.verified",
        entity: "Payment",
        entityId: payment.id,
        metadata: { reference: payment.reference, amount: Number(payment.amount) },
      },
    });

    return result;
  });

  await notifyUser({
    userId: payment.customerId,
    type: "PAYMENT",
    title: "Payment confirmed",
    message: `${formatNaira(Number(payment.amount))} was verified for ${payment.reference}.`,
    link: "/portal/payments",
  });

  void sendEmail(
    payment.customer.email,
    "payment-confirmed",
    paymentEmail({
      name: payment.customer.firstName,
      reference: payment.reference,
      amount: Number(payment.amount),
      purpose: payment.purpose.replaceAll("_", " "),
      invoiceNumber: payment.invoice?.number,
    }),
  );

  if (payment.purpose === "MARKETPLACE") {
    const order = await prisma.marketplaceOrder.findUnique({
      where: { paymentReference: payment.reference },
      include: { items: true, invoice: true, customer: true },
    });
    if (order?.invoice) {
      const items = order.items.map((item) => ({ name: item.name, quantity: item.quantity, total: Number(item.total) }));
      const paidAt = order.paidAt ?? new Date();
      const paidText = new Intl.DateTimeFormat("en-NG", { day: "numeric", month: "long", year: "numeric" }).format(paidAt);
      await notifyUser({
        userId: order.customerId,
        type: "PAYMENT",
        title: "Order paid. Invoice ready",
        message: `${order.reference} is paid. Invoice ${order.invoice.number} is in your account.`,
        link: "/portal/invoices",
      });
      await notifyAdmins({
        type: "PAYMENT",
        title: "Marketplace order paid",
        message: `${order.reference} from ${order.customerName}: ${formatNaira(Number(order.total))} confirmed. Invoice ${order.invoice.number}.`,
        link: "/admin/orders",
      });
      void sendEmail(
        order.customer.email,
        "marketplace-invoice",
        marketplaceInvoiceEmail({
          name: order.customer.firstName,
          orderReference: order.reference,
          invoiceNumber: order.invoice.number,
          amount: Number(order.total),
          paidAt: paidText,
          items,
        }),
      );
      void notifyAdmin(
        "marketplace-order-paid",
        marketplacePaidAdminEmail({
          customerName: order.customerName,
          customerEmail: order.customer.email,
          customerPhone: order.phone,
          orderReference: order.reference,
          invoiceNumber: order.invoice.number,
          amount: Number(order.total),
          items,
        }),
      );
    }
  }

  return updated;
}

router.post(
  "/initialize",
  authenticate,
  requireRole("CUSTOMER"),
  validate(paymentInitSchema),
  asyncHandler(async (req, res) => {
    if (!env.PAYSTACK_SECRET_KEY) {
      throw new AppError(
        503,
        "Online payment is not configured yet. Please contact us to pay by transfer.",
        "PAYMENT_NOT_CONFIGURED",
      );
    }
    const input = req.body;
    const customer = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    let amount = input.amount ?? null;
    let quotationId: string | null = null;
    let projectId: string | null = null;
    let invoiceId: string | null = null;

    if (input.invoiceId) {
      const invoice = await prisma.invoice.findUnique({ where: { id: input.invoiceId } });
      if (!invoice || invoice.customerId !== customer.id) throw new AppError(404, "Invoice not found.", "NOT_FOUND");
      const balance = Number(invoice.total) - Number(invoice.amountPaid);
      if (balance <= 0) throw new AppError(409, "This invoice is already paid.", "INVOICE_PAID");
      amount = balance;
      invoiceId = invoice.id;
      quotationId = invoice.quotationId;
      projectId = invoice.projectId;
    } else if (input.quotationId) {
      const quotation = await prisma.quotation.findUnique({ where: { id: input.quotationId } });
      if (!quotation || quotation.customerId !== customer.id) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
      if (quotation.status !== "ACCEPTED") throw new AppError(409, "Accept the quotation before paying.", "QUOTATION_NOT_ACCEPTED");
      amount = amount ?? Number(quotation.total) * 0.5;
      quotationId = quotation.id;
    } else if (input.projectId) {
      const project = await prisma.project.findUnique({ where: { id: input.projectId }, include: { quotation: true } });
      if (!project || project.customerId !== customer.id) throw new AppError(404, "Project not found.", "NOT_FOUND");
      projectId = project.id;
      quotationId = project.quotationId;
    }

    if (!amount || amount <= 0) throw new AppError(422, "Enter a valid payment amount.", "INVALID_AMOUNT");
    const paymentReference = makeReference("PAY");
    const payment = await prisma.payment.create({
      data: {
        reference: paymentReference,
        customerId: customer.id,
        amount,
        purpose: input.purpose,
        quotationId,
        projectId,
        invoiceId,
        status: "PENDING",
      },
    });

    try {
      const transaction = await initializePaystack({
        email: customer.email,
        amountNaira: amount,
        reference: paymentReference,
        callbackUrl: `${env.WEB_URL}/portal/payments?reference=${paymentReference}`,
        metadata: {
          paymentId: payment.id,
          customerId: customer.id,
          purpose: input.purpose,
          invoiceId,
          projectId,
        },
      });
      res.status(201).json({
        data: {
          reference: paymentReference,
          authorizationUrl: transaction.authorization_url,
          accessCode: transaction.access_code,
          amount,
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

router.post(
  "/verify",
  authenticate,
  validate(z.object({ reference: z.string().min(5) })),
  asyncHandler(async (req, res) => {
    const payment = await prisma.payment.findUnique({ where: { reference: req.body.reference } });
    if (!payment) throw new AppError(404, "Payment not found.", "NOT_FOUND");
    if (payment.customerId !== req.user!.id && req.user!.role === "CUSTOMER") {
      throw new AppError(403, "You cannot verify this payment.", "FORBIDDEN");
    }
    if (payment.status === "SUCCESS") {
      res.json({ data: { status: "SUCCESS", reference: payment.reference } });
      return;
    }
    const verified = await verifyPaystack(payment.reference).catch(() => {
      throw new AppError(502, "We cannot confirm this payment yet. Please wait a moment and try again.", "VERIFY_FAILED");
    });
    await applyVerifiedPayment(verified);
    res.json({ data: { status: "SUCCESS", reference: payment.reference, amount: Number(payment.amount) } });
  }),
);

router.post(
  "/webhook",
  asyncHandler(async (req, res) => {
    const signature = req.headers["x-paystack-signature"] as string | undefined;
    if (!validPaystackSignature(req.rawBody, signature)) {
      res.status(401).json({ error: { message: "Invalid signature." } });
      return;
    }
    const event = req.body as { event?: string; data?: { reference?: string } };
    if (event.event === "charge.success" && event.data?.reference) {
      try {
        const verified = await verifyPaystack(event.data.reference);
        await applyVerifiedPayment(verified);
      } catch (error) {
        console.error("Paystack webhook processing failed", error);
        res.status(500).json({ error: { message: "Processing failed." } });
        return;
      }
    }
    res.status(200).json({ received: true });
  }),
);

export default router;
