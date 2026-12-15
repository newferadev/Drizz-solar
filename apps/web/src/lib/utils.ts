import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));

export const initials = (first?: string, last?: string) =>
  `${first?.charAt(0) ?? ""}${last?.charAt(0) ?? ""}`.toUpperCase() || "DS";

export const statusLabel = (status?: string | null) =>
  status ? status.replaceAll("_", " ").toLowerCase().replace(/^\w/, (letter) => letter.toUpperCase()) : "—";

export const statusTone = (status?: string | null) => {
  const value = (status ?? "").toUpperCase();
  if (["SUCCESS", "PAID", "ACCEPTED", "COMPLETED", "RESOLVED", "APPROVED", "CLOSED", "DELIVERED"].includes(value)) return "success";
  if (["PENDING", "SENT", "IN_PROGRESS", "SCHEDULED", "PROCUREMENT", "INSTALLATION", "TESTING", "HANDOVER", "CONFIRMED", "SHIPPED"].includes(value)) return "warning";
  if (["FAILED", "REJECTED", "CANCELLED", "OVERDUE", "SUSPENDED", "URGENT"].includes(value)) return "danger";
  return "neutral";
};

export const downloadFile = (url: string, filename?: string) => {
  const anchor = document.createElement("a");
  anchor.href = url;
  if (filename) anchor.download = filename;
  anchor.target = "_blank";
  anchor.rel = "noopener noreferrer";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
};
