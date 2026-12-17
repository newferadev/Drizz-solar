import type { Prisma } from "@prisma/client";

export interface OrderHistoryEntry {
  status: string;
  at: string;
}

/** Read the saved status history of a marketplace order. */
export function orderHistory(value: unknown): OrderHistoryEntry[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object")
    .filter((entry) => typeof entry.status === "string" && typeof entry.at === "string")
    .map((entry) => ({ status: String(entry.status), at: String(entry.at) }));
}

/** Add one status change to the history. */
export function appendOrderHistory(value: unknown, status: string, at: Date = new Date()): Prisma.InputJsonValue {
  const next: OrderHistoryEntry[] = [...orderHistory(value), { status, at: at.toISOString() }];
  return next as unknown as Prisma.InputJsonValue;
}
