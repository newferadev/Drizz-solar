import { Router } from "express";
import { z } from "zod";
import { formatNaira } from "@solar/shared";
import { sendEmail } from "../../emails/service.js";
import { writeAudit } from "../../lib/audit.js";
import { AppError, asyncHandler } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";
import { validate } from "../../middlewares/validate.js";

const router = Router();

router.get(
  "/business",
  asyncHandler(async (_req, res) => {
    const setting = await prisma.appSetting.findUnique({ where: { key: "business" } });
    res.json({ data: setting?.value ?? {} });
  }),
);

router.put(
  "/business",
  validate(
    z.object({
      name: z.string().min(2).max(120),
      email: z.string().email(),
      phone: z.string().min(7).max(20),
      whatsapp: z.string().min(7).max(20),
      address: z.string().max(300),
      hours: z.string().max(200),
      serviceArea: z.string().max(500),
    }),
  ),
  asyncHandler(async (req, res) => {
    if (req.user!.role !== "ADMIN") throw new AppError(403, "Only an administrator can change business settings.", "FORBIDDEN");
    const setting = await prisma.appSetting.upsert({
      where: { key: "business" },
      create: { key: "business", value: req.body },
      update: { value: req.body },
    });
    await writeAudit({ actorId: req.user!.id, action: "settings.business", entity: "AppSetting", entityId: "business" });
    res.json({ data: setting.value });
  }),
);

router.get(
  "/email-log",
  asyncHandler(async (_req, res) => {
    const logs = await prisma.emailLog.findMany({ orderBy: { sentAt: "desc" }, take: 50 });
    res.json({ data: logs });
  }),
);

router.get(
  "/reports",
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 11, 1);
    const [payments, projects, enquiries, expenses] = await Promise.all([
      prisma.payment.findMany({ where: { status: "SUCCESS", createdAt: { gte: start } } }),
      prisma.project.findMany({ where: { createdAt: { gte: start } } }),
      prisma.enquiry.findMany({ where: { createdAt: { gte: start } } }),
      prisma.projectExpense.findMany({ where: { date: { gte: start } } }),
    ]);
    const buckets = new Map<string, { revenue: number; expenses: number; projects: number; enquiries: number }>();
    for (let index = 0; index < 12; index += 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
      buckets.set(`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, {
        revenue: 0,
        expenses: 0,
        projects: 0,
        enquiries: 0,
      });
    }
    for (const payment of payments) {
      const key = `${payment.createdAt.getFullYear()}-${String(payment.createdAt.getMonth() + 1).padStart(2, "0")}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.revenue += Number(payment.amount);
    }
    for (const expense of expenses) {
      const key = `${expense.date.getFullYear()}-${String(expense.date.getMonth() + 1).padStart(2, "0")}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.expenses += Number(expense.amount);
    }
    for (const project of projects) {
      const key = `${project.createdAt.getFullYear()}-${String(project.createdAt.getMonth() + 1).padStart(2, "0")}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.projects += 1;
    }
    for (const enquiry of enquiries) {
      const key = `${enquiry.createdAt.getFullYear()}-${String(enquiry.createdAt.getMonth() + 1).padStart(2, "0")}`;
      const bucket = buckets.get(key);
      if (bucket) bucket.enquiries += 1;
    }
    const totalRevenue = payments.reduce((sum, item) => sum + Number(item.amount), 0);
    const totalExpenses = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
    res.json({
      data: {
        series: [...buckets.entries()].map(([month, values]) => ({ month, ...values })),
        totals: { revenue: totalRevenue, expenses: totalExpenses, margin: totalRevenue - totalExpenses },
        summary: `Revenue ${formatNaira(totalRevenue)} · expenses ${formatNaira(totalExpenses)} · contribution ${formatNaira(totalRevenue - totalExpenses)}.`,
      },
    });
  }),
);

export default router;
