import { Router } from "express";
import { asyncHandler } from "../../lib/http.js";
import { prisma } from "../../lib/prisma.js";

const router = Router();

const monthKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

router.get(
  "/",
  asyncHandler(async (_req, res) => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      totalEnquiries,
      newEnquiries,
      activeCustomers,
      activeProjects,
      completedProjects,
      pendingQuotations,
      outstandingInvoices,
      successfulPayments,
      successInvoices,
      upcomingInspections,
      recentAudit,
      enquiryGroups,
      projectGroups,
      recentEnquiries,
      recentPayments,
    ] = await Promise.all([
      prisma.enquiry.count({ where: { deletedAt: null } }),
      prisma.enquiry.count({ where: { status: "NEW", deletedAt: null } }),
      prisma.user.count({ where: { role: "CUSTOMER", status: "ACTIVE", deletedAt: null } }),
      prisma.project.count({ where: { status: { notIn: ["COMPLETED", "CANCELLED"] } } }),
      prisma.project.count({ where: { status: "COMPLETED" } }),
      prisma.quotation.count({ where: { status: { in: ["DRAFT", "SENT"] } } }),
      prisma.invoice.findMany({
        where: { status: { in: ["SENT", "PARTIALLY_PAID", "OVERDUE"] } },
        select: { total: true, amountPaid: true },
      }),
      prisma.payment.findMany({
        where: { status: "SUCCESS", createdAt: { gte: sixMonthsAgo } },
        select: { amount: true, createdAt: true },
      }),
      prisma.invoice.count({ where: { status: "PAID" } }),
      prisma.inspection.findMany({
        where: { scheduledDate: { gte: now }, status: { in: ["PENDING", "APPROVED", "RESCHEDULED"] } },
        orderBy: { scheduledDate: "asc" },
        take: 5,
        include: { customer: { select: { firstName: true, lastName: true, phone: true } } },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        include: { actor: { select: { firstName: true, lastName: true } } },
      }),
      prisma.enquiry.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.enquiry.findMany({
        where: { deletedAt: null },
        orderBy: { createdAt: "desc" },
        take: 6,
        select: { id: true, reference: true, name: true, city: true, status: true, priority: true, createdAt: true },
      }),
      prisma.payment.findMany({
        where: { status: "SUCCESS" },
        orderBy: { paidAt: "desc" },
        take: 6,
        include: { customer: { select: { firstName: true, lastName: true } } },
      }),
    ]);

    const monthlyMap = new Map<string, number>();
    for (let index = 5; index >= 0; index -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
      monthlyMap.set(monthKey(date), 0);
    }
    for (const payment of successfulPayments) {
      const key = monthKey(payment.createdAt);
      if (monthlyMap.has(key)) monthlyMap.set(key, (monthlyMap.get(key) ?? 0) + Number(payment.amount));
    }

    const revenue = successfulPayments.reduce((sum, payment) => sum + Number(payment.amount), 0);
    const monthRevenue = successfulPayments
      .filter((payment) => payment.createdAt >= monthStart)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);

    res.json({
      data: {
        metrics: {
          totalEnquiries,
          newEnquiries,
          activeCustomers,
          activeProjects,
          completedProjects,
          pendingQuotations,
          paidInvoices: successInvoices,
          outstanding: outstandingInvoices.reduce(
            (sum, invoice) => sum + Number(invoice.total) - Number(invoice.amountPaid),
            0,
          ),
          revenue,
          monthRevenue,
        },
        revenueSeries: [...monthlyMap.entries()].map(([month, value]) => ({ month, revenue: value })),
        enquiryStatus: enquiryGroups.map((group) => ({ status: group.status, count: group._count._all })),
        projectStatus: projectGroups.map((group) => ({ status: group.status, count: group._count._all })),
        upcomingInspections,
        recentAudit,
        recentEnquiries,
        recentPayments,
      },
    });
  }),
);

export default router;
