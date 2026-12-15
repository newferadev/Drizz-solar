import { Router } from "express";
import { inspectionUpdateSchema } from "@solar/validation";
import { formatDate } from "@solar/shared";
import { sendEmail } from "../../emails/service.js";
import { inspectionEmail } from "../../emails/templates.js";
import { AppError, asyncHandler } from "../../lib/http.js";
import { writeAudit } from "../../lib/audit.js";
import { notifyUser } from "../../lib/notifications.js";
import { prisma } from "../../lib/prisma.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

const slotTaken = async (date: Date, timeSlot: string, excludeId?: string) => {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setHours(23, 59, 59, 999);
  return prisma.inspection.findFirst({
    where: {
      scheduledDate: { gte: start, lte: end },
      timeSlot,
      status: { in: ["PENDING", "APPROVED", "RESCHEDULED"] },
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
  });
};

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const from = typeof req.query.from === "string" ? new Date(req.query.from) : undefined;
    const to = typeof req.query.to === "string" ? new Date(req.query.to) : undefined;
    const status = typeof req.query.status === "string" && req.query.status !== "ALL" ? req.query.status : undefined;
    const inspections = await prisma.inspection.findMany({
      where: {
        ...(status ? { status: status as "PENDING" } : {}),
        ...(from || to
          ? {
              scheduledDate: {
                ...(from ? { gte: from } : {}),
                ...(to ? { lte: to } : {}),
              },
            }
          : {}),
      },
      orderBy: { scheduledDate: "asc" },
      include: {
        customer: { select: { id: true, firstName: true, lastName: true, phone: true, email: true } },
        assignedTo: { select: { id: true, firstName: true, lastName: true } },
      },
    });
    res.json({ data: inspections });
  }),
);

router.patch(
  "/:id",
  validate(inspectionUpdateSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.inspection.findUnique({ where: { id: req.params.id }, include: { customer: true, enquiry: true } });
    if (!existing) throw new AppError(404, "Inspection not found.", "NOT_FOUND");
    const scheduledDate = req.body.scheduledDate ? new Date(req.body.scheduledDate) : existing.scheduledDate;
    const timeSlot = req.body.timeSlot ?? existing.timeSlot;
    if (scheduledDate && ["PENDING", "APPROVED", "RESCHEDULED"].includes(req.body.status ?? existing.status)) {
      const clash = await slotTaken(scheduledDate, timeSlot, existing.id);
      if (clash) throw new AppError(409, "Another visit is already booked for this time. Please choose a different time.", "SLOT_TAKEN");
    }
    const inspection = await prisma.inspection.update({
      where: { id: existing.id },
      data: {
        ...(req.body.status ? { status: req.body.status } : {}),
        ...(scheduledDate ? { scheduledDate } : {}),
        ...(req.body.timeSlot ? { timeSlot: req.body.timeSlot } : {}),
        ...(req.body.adminNotes !== undefined ? { adminNotes: req.body.adminNotes } : {}),
        ...(req.body.assignedToId !== undefined ? { assignedToId: req.body.assignedToId } : {}),
      },
      include: { customer: true },
    });
    if (req.body.status === "APPROVED" && inspection.scheduledDate) {
      const email = inspection.customer?.email ?? existing.enquiry?.email;
      const name = inspection.customer?.firstName ?? existing.enquiry?.name ?? "Customer";
      if (email) {
        void sendEmail(
          email,
          "inspection-approved",
          inspectionEmail({
            name,
            reference: inspection.reference,
            date: formatDate(inspection.scheduledDate),
            time: inspection.timeSlot,
            address: inspection.address,
            approved: true,
          }),
        );
      }
      if (inspection.customerId) {
        await notifyUser({
          userId: inspection.customerId,
          type: "PROJECT",
          title: "Inspection confirmed",
          message: `${formatDate(inspection.scheduledDate)} · ${inspection.timeSlot}`,
          link: "/portal",
        });
      }
    }
    await writeAudit({
      actorId: req.user!.id,
      action: "inspection.update",
      entity: "Inspection",
      entityId: inspection.id,
      metadata: req.body,
    });
    res.json({ data: inspection });
  }),
);

export default router;
