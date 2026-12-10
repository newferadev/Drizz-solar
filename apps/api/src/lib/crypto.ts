import { createHash, randomBytes } from "node:crypto";

export const randomToken = (bytes = 32) => randomBytes(bytes).toString("hex");

export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export const reference = (prefix: string) => {
  const date = new Date();
  const stamp = [
    date.getFullYear().toString().slice(2),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("");
  return `${prefix}-${stamp}-${randomBytes(3).toString("hex").toUpperCase()}`;
};
