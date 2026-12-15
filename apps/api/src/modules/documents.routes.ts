import { Router } from "express";
import { env } from "../config/env.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { streamDocument, type DocumentData } from "../lib/pdf.js";
import { prisma } from "../lib/prisma.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

const business = async () => {
  const setting = await prisma.appSetting.findUnique({ where: { key: "business" } }).catch(() => null);
  const value = (setting?.value ?? {}) as Record<string, string>;
  return {
    name: value.name || env.BUSINESS_NAME,
    email: value.email || env.BUSINESS_EMAIL,
    phone: value.phone || env.BUSINESS_PHONE,
    address: value.address || "Lagos, Nigeria",
  };
};

router.get(
  "/quotations/:token.pdf",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({
      where: { publicToken: String(req.params.token).replace(/\.pdf$/, "") },
      include: { items: { orderBy: { sortOrder: "asc" } }, customer: true, enquiry: true },
    });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    const info = await business();
    const data: DocumentData = {
      kind: "Quotation",
      number: quotation.reference,
      issued: quotation.createdAt,
      validUntil: quotation.validUntil,
      business: info,
      billTo: {
        name: quotation.customer ? `${quotation.customer.firstName} ${quotation.customer.lastName}` : quotation.enquiry?.name ?? "Customer",
        email: quotation.customer?.email ?? quotation.enquiry?.email,
        phone: quotation.customer?.phone ?? quotation.enquiry?.phone,
        address: quotation.enquiry?.address,
      },
      items: quotation.items.map((item) => ({
        description: item.description,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        total: Number(item.total),
        category: item.category,
      })),
      subtotal: Number(quotation.subtotal),
      discount: Number(quotation.discount),
      tax: Number(quotation.taxAmount),
      total: Number(quotation.total),
      status: quotation.status,
      notes: quotation.notes,
      terms: quotation.paymentTerms,
    };
    streamDocument(res, data, `${quotation.reference}.pdf`);
  }),
);

router.get(
  "/invoices/:id.pdf",
  authenticate,
  asyncHandler(async (req, res) => {
    const invoice = await prisma.invoice.findUnique({
      where: { id: String(req.params.id).replace(/\.pdf$/, "") },
      include: { items: true, customer: { include: { customerProfile: true } }, project: true },
    });
    if (!invoice) throw new AppError(404, "Invoice not found.", "NOT_FOUND");
    if (req.user!.role === "CUSTOMER" && invoice.customerId !== req.user!.id) {
      throw new AppError(404, "Invoice not found.", "NOT_FOUND");
    }
    const info = await business();
    const data: DocumentData = {
      kind: "Invoice",
      number: invoice.number,
      issued: invoice.issuedAt,
      validUntil: invoice.dueDate,
      business: info,
      billTo: {
        name: `${invoice.customer.firstName} ${invoice.customer.lastName}`,
        email: invoice.customer.email,
        phone: invoice.customer.phone,
        address: invoice.customer.customerProfile?.address,
      },
      items: invoice.items.map((item) => ({
        description: item.description,
        quantity: Number(item.quantity),
        unitPrice: Number(item.unitPrice),
        total: Number(item.total),
        category: "Invoice line",
      })),
      subtotal: Number(invoice.subtotal),
      tax: Number(invoice.tax),
      total: Number(invoice.total),
      amountPaid: Number(invoice.amountPaid),
      status: invoice.status,
      notes: invoice.notes,
      terms: "Payment is due by the date shown. Online payments are verified by Paystack before they are applied.",
    };
    streamDocument(res, data, `${invoice.number}.pdf`);
  }),
);

router.get(
  "/payments/:id/receipt.pdf",
  authenticate,
  asyncHandler(async (req, res) => {
    const payment = await prisma.payment.findUnique({
      where: { id: req.params.id },
      include: { customer: { include: { customerProfile: true } }, invoice: true },
    });
    if (!payment) throw new AppError(404, "Payment not found.", "NOT_FOUND");
    if (req.user!.role === "CUSTOMER" && payment.customerId !== req.user!.id) {
      throw new AppError(404, "Payment not found.", "NOT_FOUND");
    }
    if (payment.status !== "SUCCESS") throw new AppError(409, "You can download a receipt only after the payment goes through.", "NOT_PAID");
    const info = await business();
    const data: DocumentData = {
      kind: "Receipt",
      number: payment.reference,
      issued: payment.paidAt ?? payment.createdAt,
      business: info,
      billTo: {
        name: `${payment.customer.firstName} ${payment.customer.lastName}`,
        email: payment.customer.email,
        phone: payment.customer.phone,
        address: payment.customer.customerProfile?.address,
      },
      items: [
        {
          description: `${payment.purpose.replaceAll("_", " ")} payment`,
          quantity: 1,
          unitPrice: Number(payment.amount),
          total: Number(payment.amount),
          category: payment.invoice?.number ?? payment.channel ?? "Paystack",
        },
      ],
      subtotal: Number(payment.amount),
      total: Number(payment.amount),
      amountPaid: Number(payment.amount),
      status: "PAID",
      notes: payment.invoice ? `Invoice ${payment.invoice.number}` : undefined,
      terms: "This receipt confirms a verified successful payment.",
    };
    streamDocument(res, data, `${payment.reference}-receipt.pdf`);
  }),
);

export default router;
