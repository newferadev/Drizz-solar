import { Router } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import {
  calculatorInputSchema,
  contactSchema,
  enquirySchema,
  inspectionSchema,
} from "@solar/validation";
import { calculateSolar, formatDate } from "@solar/shared";
import { env } from "../config/env.js";
import { notifyAdmin, sendEmail } from "../emails/service.js";
import {
  enquiryAdminEmail,
  enquiryCustomerEmail,
  inspectionEmail,
} from "../emails/templates.js";
import { reference } from "../lib/crypto.js";
import { AppError, asyncHandler, parsePagination } from "../lib/http.js";
import { notifyAdmins, notifyUser } from "../lib/notifications.js";
import { prisma } from "../lib/prisma.js";
import { acceptQuotation } from "../lib/projects.js";
import { publicFormLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

const publicBusiness = async () => {
  const setting = await prisma.appSetting.findUnique({ where: { key: "business" } }).catch(() => null);
  const value = (setting?.value ?? {}) as Record<string, unknown>;
  return {
    name: typeof value.name === "string" ? value.name : env.BUSINESS_NAME,
    email: typeof value.email === "string" ? value.email : env.BUSINESS_EMAIL,
    phone: typeof value.phone === "string" ? value.phone : env.BUSINESS_PHONE,
    whatsapp: typeof value.whatsapp === "string" ? value.whatsapp : env.BUSINESS_WHATSAPP,
    address: typeof value.address === "string" ? value.address : "Lagos, Nigeria",
    hours: typeof value.hours === "string" ? value.hours : "Monday–Saturday, 8:00–18:00",
    serviceArea:
      typeof value.serviceArea === "string"
        ? value.serviceArea
        : "Lagos and nationwide project assessment, subject to confirmation.",
  };
};

router.get(
  "/config",
  asyncHandler(async (_req, res) => {
    res.json({ data: { business: await publicBusiness() } });
  }),
);

router.post(
  "/calculations",
  publicFormLimiter,
  validate(calculatorInputSchema),
  asyncHandler(async (req, res) => {
    const input = req.body;
    const result = calculateSolar(input);
    const calculation = await prisma.calculation.create({
      data: {
        propertyType: input.propertyType,
        appliances: input.appliances,
        backupHours: Math.round(input.backupHours),
        gridAvailable: input.gridAvailable,
        solarInterest: input.solarInterest,
        budget: input.budget ?? null,
        result: result as unknown as Prisma.InputJsonValue,
      },
    });
    res.status(201).json({ data: { id: calculation.id, result } });
  }),
);

router.post(
  "/enquiries",
  publicFormLimiter,
  validate(enquirySchema),
  asyncHandler(async (req, res) => {
    const input = req.body;
    const existingUser = await prisma.user.findFirst({
      where: { email: input.email, deletedAt: null },
      select: { id: true },
    });
    const result = input.calculation ? calculateSolar(input.calculation) : null;
    const ref = reference("ENQ");

    const enquiry = await prisma.enquiry.create({
      data: {
        reference: ref,
        userId: existingUser?.id ?? null,
        name: input.name,
        email: input.email,
        phone: input.phone,
        state: input.state,
        city: input.city,
        address: input.address,
        propertyType: input.propertyType,
        energyRequirements: input.energyRequirements,
        budget: input.budget ?? null,
        preferredInspectionDate: input.preferredInspectionDate ? new Date(input.preferredInspectionDate) : null,
        notes: input.notes,
        source: input.source,
        ...(result && input.calculation
          ? {
              calculation: {
                create: {
                  propertyType: input.calculation.propertyType,
                  appliances: input.calculation.appliances,
                  backupHours: Math.round(input.calculation.backupHours),
                  gridAvailable: input.calculation.gridAvailable,
                  solarInterest: input.calculation.solarInterest,
                  budget: input.calculation.budget ?? null,
                  result: result as unknown as Prisma.InputJsonValue,
                },
              },
            }
          : {}),
      },
      include: { calculation: true },
    });

    if (existingUser) {
      await notifyUser({
        userId: existingUser.id,
        type: "ENQUIRY",
        title: "Request received",
        message: `Your enquiry ${ref} is with our team.`,
        link: "/portal/enquiries",
      });
    }

    void sendEmail(input.email, "enquiry-confirmation", enquiryCustomerEmail(input.name, ref, input.propertyType));
    void notifyAdmin(
      "enquiry-admin",
      enquiryAdminEmail({
        ...input,
        reference: ref,
        budget: input.budget ? `₦${Number(input.budget).toLocaleString("en-NG")}` : "Not stated",
      }),
    );
    await notifyAdmins({
      type: "ENQUIRY",
      title: "New enquiry",
      message: `${ref} from ${input.name} in ${input.city}.`,
      link: "/admin/enquiries",
    });

    res.status(201).json({
      data: {
        id: enquiry.id,
        reference: ref,
        estimatedResult: result,
      },
    });
  }),
);

router.post(
  "/inspections",
  publicFormLimiter,
  validate(inspectionSchema),
  asyncHandler(async (req, res) => {
    const input = req.body;
    const preferred = new Date(input.preferredDate);
    if (Number.isNaN(preferred.getTime())) throw new AppError(422, "Choose a valid inspection date.");
    if (preferred < new Date()) throw new AppError(422, "Choose a date in the future.");

    const dayStart = new Date(preferred);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(dayStart);
    dayEnd.setHours(23, 59, 59, 999);

    const clash = await prisma.inspection.findFirst({
      where: {
        scheduledDate: { gte: dayStart, lte: dayEnd },
        timeSlot: input.preferredTime,
        status: { in: ["PENDING", "APPROVED", "RESCHEDULED"] },
      },
    });
    if (clash) {
      throw new AppError(409, "That inspection slot is already reserved. Please choose another time.", "SLOT_TAKEN");
    }

    const user = await prisma.user.findFirst({
      where: { email: input.email, deletedAt: null },
      select: { id: true },
    });
    const ref = reference("INS");
    const inspection = await prisma.inspection.create({
      data: {
        reference: ref,
        enquiryId: input.enquiryId || null,
        customerId: user?.id ?? null,
        scheduledDate: preferred,
        timeSlot: input.preferredTime,
        address: input.address,
        city: input.city,
        state: input.state,
        propertyType: input.propertyType,
        notes: input.notes,
        status: "PENDING",
      },
    });

    if (input.enquiryId) {
      await prisma.enquiry.updateMany({
        where: { id: input.enquiryId },
        data: { status: "INSPECTION_SCHEDULED", preferredInspectionDate: preferred },
      });
    }
    if (user) {
      await notifyUser({
        userId: user.id,
        type: "PROJECT",
        title: "Inspection request received",
        message: `We received your inspection request for ${formatDate(preferred)}.`,
        link: "/portal",
      });
    }

    void sendEmail(
      input.email,
      "inspection-requested",
      inspectionEmail({
        name: input.name,
        reference: ref,
        date: formatDate(preferred),
        time: input.preferredTime,
        address: input.address,
        approved: false,
      }),
    );
    void notifyAdmin(
      "inspection-admin",
      inspectionEmail({
        name: input.name,
        reference: ref,
        date: formatDate(preferred),
        time: input.preferredTime,
        address: `${input.address}, ${input.city}`,
        approved: false,
      }),
    );
    await notifyAdmins({
      type: "PROJECT",
      title: "New inspection request",
      message: `${ref} for ${formatDate(preferred)} in ${input.city}, ${input.state}.`,
      link: "/admin/inspections",
    });

    res.status(201).json({ data: { id: inspection.id, reference: ref } });
  }),
);

router.get(
  "/availability",
  asyncHandler(async (req, res) => {
    const date = String(req.query.date ?? "");
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) throw new AppError(422, "Provide a valid date.");
    const start = new Date(parsed);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setHours(23, 59, 59, 999);
    const booked = await prisma.inspection.findMany({
      where: {
        scheduledDate: { gte: start, lte: end },
        status: { in: ["PENDING", "APPROVED", "RESCHEDULED"] },
      },
      select: { timeSlot: true },
    });
    res.json({ data: { booked: booked.map((item) => item.timeSlot) } });
  }),
);

router.post(
  "/contact",
  publicFormLimiter,
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const input = req.body;
    const ref = reference("MSG");
    await prisma.enquiry.create({
      data: {
        reference: ref,
        name: input.name,
        email: input.email,
        phone: input.phone || "Not provided",
        state: "Not provided",
        city: "Not provided",
        address: "Contact form",
        propertyType: "OTHER",
        energyRequirements: `${input.subject}\n\n${input.message}`,
        source: "CONTACT_PAGE",
      },
    });
    void notifyAdmin(
      "contact-admin",
      enquiryAdminEmail({
        name: input.name,
        reference: ref,
        phone: input.phone || "Not provided",
        email: input.email,
        city: "Contact form",
        state: "—",
        propertyType: "General enquiry",
      }),
    );
    await notifyAdmins({
      type: "ENQUIRY",
      title: "New website message",
      message: `${input.subject} — from ${input.name}.`,
      link: "/admin/enquiries",
    });
    res.status(201).json({ data: { reference: ref, message: "Message received. We will reply shortly." } });
  }),
);

router.get(
  "/projects",
  asyncHandler(async (req, res) => {
    const { limit } = parsePagination(req.query as Record<string, unknown>);
    const type = typeof req.query.type === "string" ? req.query.type : undefined;
    const capacity = req.query.capacity ? Number(req.query.capacity) : undefined;

    const projects = await prisma.project.findMany({
      where: {
        status: "COMPLETED",
        ...(capacity
          ? {
              capacityKw: {
                gte: capacity === 5 ? 5 : capacity,
                lt: capacity === 20 ? undefined : capacity + (capacity === 3 ? 2 : 5),
              },
            }
          : {}),
        ...(type
          ? {
              quotation: {
                enquiry: { propertyType: type as "RESIDENTIAL" | "OFFICE" | "COMMERCIAL" | "OTHER" },
              },
            }
          : {}),
      },
      include: {
        images: { take: 1, orderBy: { createdAt: "desc" } },
        quotation: { include: { enquiry: { select: { city: true, state: true, propertyType: true } } } },
      },
      orderBy: [{ completionDate: "desc" }, { createdAt: "desc" }],
      take: limit,
    });

    res.json({
      data: projects.map((project) => ({
        id: project.id,
        title: project.title,
        capacityKw: project.capacityKw,
        completedAt: project.completionDate,
        city: project.quotation?.enquiry?.city ?? null,
        state: project.quotation?.enquiry?.state ?? null,
        propertyType: project.quotation?.enquiry?.propertyType ?? null,
        image: project.images[0]?.url ?? null,
        summary: project.description,
      })),
    });
  }),
);

router.get(
  "/projects/:id",
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findFirst({
      where: { id: req.params.id, status: "COMPLETED" },
      include: {
        images: true,
        equipment: true,
        quotation: { include: { enquiry: { select: { city: true, state: true, propertyType: true } } } },
      },
    });
    if (!project) throw new AppError(404, "Project not found.", "NOT_FOUND");
    res.json({
      data: {
        id: project.id,
        title: project.title,
        description: project.description,
        capacityKw: project.capacityKw,
        completedAt: project.completionDate,
        city: project.quotation?.enquiry?.city ?? null,
        state: project.quotation?.enquiry?.state ?? null,
        propertyType: project.quotation?.enquiry?.propertyType ?? null,
        images: project.images,
        equipment: project.equipment.map((item) => ({
          name: item.name,
          model: item.model,
          quantity: item.quantity,
        })),
      },
    });
  }),
);

router.get(
  "/reviews",
  asyncHandler(async (_req, res) => {
    const reviews = await prisma.review.findMany({
      where: { status: "APPROVED", productId: null },
      orderBy: { createdAt: "desc" },
      take: 12,
      select: {
        id: true,
        name: true,
        rating: true,
        title: true,
        content: true,
        createdAt: true,
        project: { select: { title: true } },
      },
    });
    res.json({ data: reviews });
  }),
);

router.get(
  "/quotations/:token",
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({
      where: { publicToken: req.params.token },
      include: {
        items: { orderBy: { sortOrder: "asc" } },
        customer: { select: { firstName: true, lastName: true, email: true } },
      },
    });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    const expired = quotation.validUntil < new Date() && quotation.status === "SENT";
    res.json({
      data: {
        reference: quotation.reference,
        title: quotation.title,
        status: expired ? "EXPIRED" : quotation.status,
        subtotal: quotation.subtotal,
        discount: quotation.discount,
        taxRate: quotation.taxRate,
        taxAmount: quotation.taxAmount,
        total: quotation.total,
        paymentTerms: quotation.paymentTerms,
        notes: quotation.notes,
        validUntil: quotation.validUntil,
        sentAt: quotation.sentAt,
        acceptedAt: quotation.acceptedAt,
        rejectedAt: quotation.rejectedAt,
        items: quotation.items,
        customerName: quotation.customer
          ? `${quotation.customer.firstName} ${quotation.customer.lastName}`
          : null,
      },
    });
  }),
);

router.post(
  "/quotations/:token/respond",
  publicFormLimiter,
  validate(z.object({ action: z.enum(["accept", "reject"]), note: z.string().max(1000).optional() })),
  asyncHandler(async (req, res) => {
    const quotation = await prisma.quotation.findUnique({ where: { publicToken: req.params.token } });
    if (!quotation) throw new AppError(404, "Quotation not found.", "NOT_FOUND");
    if (quotation.status === "ACCEPTED" || quotation.status === "REJECTED") {
      throw new AppError(409, "This quotation has already been answered.", "ALREADY_ANSWERED");
    }
    if (quotation.validUntil < new Date()) {
      throw new AppError(410, "This quotation has expired. Please ask for an updated quote.", "QUOTATION_EXPIRED");
    }
    if (req.body.action === "reject") {
      await prisma.quotation.update({
        where: { id: quotation.id },
        data: { status: "REJECTED", rejectedAt: new Date(), notes: req.body.note ? `${quotation.notes ?? ""}\nCustomer note: ${req.body.note}` : quotation.notes },
      });
      if (quotation.enquiryId) {
        await prisma.enquiry.update({ where: { id: quotation.enquiryId }, data: { status: "REJECTED" } });
      }
      res.json({ data: { status: "REJECTED" } });
      return;
    }
    try {
      await acceptQuotation(quotation.id);
    } catch (error) {
      if (error instanceof Error && error.message === "QUOTATION_EXPIRED") {
        throw new AppError(410, "This quotation has expired.", "QUOTATION_EXPIRED");
      }
      throw error;
    }
    if (quotation.customerId) {
      await notifyUser({
        userId: quotation.customerId,
        type: "QUOTATION",
        title: "Quotation accepted",
        message: `You accepted ${quotation.reference}. We will contact you about the deposit.`,
        link: "/portal/projects",
      });
    }
    res.json({ data: { status: "ACCEPTED" } });
  }),
);

export default router;
