import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma.js";
import { reference } from "./crypto.js";

type Tx = Prisma.TransactionClient;

export async function createProjectFromQuotation(
  tx: Tx,
  quotationId: string,
  actorId?: string | null,
) {
  const quotation = await tx.quotation.findUniqueOrThrow({
    where: { id: quotationId },
    include: {
      items: true,
      enquiry: true,
      customer: { include: { customerProfile: true } },
      project: true,
    },
  });

  if (quotation.project) return quotation.project;
  if (!quotation.customerId) return null;

  const address =
    quotation.customer?.customerProfile?.address ??
    quotation.enquiry?.address ??
    "Address to be confirmed";

  const project = await tx.project.create({
    data: {
      reference: reference("PRJ"),
      quotationId: quotation.id,
      customerId: quotation.customerId,
      title: quotation.title,
      description: `Installation created from quotation ${quotation.reference}.`,
      status: "PAYMENT_PENDING",
      progress: 10,
      address,
      milestones: {
        create: [
          { name: "Site assessment", status: "COMPLETED", completedAt: new Date(), sortOrder: 0 },
          { name: "Procurement", status: "PENDING", sortOrder: 1 },
          { name: "Installation", status: "PENDING", sortOrder: 2 },
          { name: "Testing and commissioning", status: "PENDING", sortOrder: 3 },
          { name: "Handover and documentation", status: "PENDING", sortOrder: 4 },
        ],
      },
    },
  });

  const deposit = Number(quotation.total) * 0.5;
  await tx.invoice.create({
    data: {
      number: reference("INV"),
      customerId: quotation.customerId,
      projectId: project.id,
      quotationId: quotation.id,
      status: "SENT",
      subtotal: deposit,
      total: deposit,
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      notes: "Initial deposit (50%). Installation scheduling follows confirmation of this payment.",
      items: {
        create: [
          {
            description: "Initial deposit — 50% of accepted quotation",
            quantity: 1,
            unitPrice: deposit,
            total: deposit,
          },
        ],
      },
    },
  });

  if (quotation.enquiryId) {
    await tx.enquiry.update({
      where: { id: quotation.enquiryId },
      data: { status: "ACCEPTED" },
    });
  }

  if (actorId) {
    await tx.auditLog.create({
      data: {
        actorId,
        action: "project.create_from_quotation",
        entity: "Project",
        entityId: project.id,
        metadata: { quotationId },
      },
    });
  }

  return project;
}

export const projectProgressForStatus: Record<string, number> = {
  APPROVED: 5,
  PAYMENT_PENDING: 10,
  PROCUREMENT: 30,
  INSTALLATION: 55,
  TESTING: 80,
  HANDOVER: 92,
  COMPLETED: 100,
  ON_HOLD: 45,
  CANCELLED: 0,
};

export async function acceptQuotation(quotationId: string, actorId?: string | null) {
  return prisma.$transaction(async (tx) => {
    const quotation = await tx.quotation.findUniqueOrThrow({ where: { id: quotationId } });
    if (quotation.status === "ACCEPTED") return quotation;
    if (quotation.status === "EXPIRED" || quotation.validUntil < new Date()) {
      throw new Error("QUOTATION_EXPIRED");
    }
    if (quotation.status === "CANCELLED" || quotation.status === "REJECTED") {
      throw new Error("QUOTATION_CLOSED");
    }
    const updated = await tx.quotation.update({
      where: { id: quotationId },
      data: { status: "ACCEPTED", acceptedAt: new Date() },
    });
    await createProjectFromQuotation(tx, quotationId, actorId);
    return updated;
  });
}
