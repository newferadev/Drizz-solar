import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";

const convert = (value: unknown): unknown => {
  if (value === null || value === undefined) return value;
  if (Prisma.Decimal.isDecimal(value)) return Number(value.toString());
  if (value instanceof Date) return value;
  if (Array.isArray(value)) return value.map(convert);
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, nested]) => [key, convert(nested)]),
    );
  }
  return value;
};

export const serializeDecimals = (_req: Request, res: Response, next: NextFunction) => {
  const originalJson = res.json.bind(res);
  res.json = (body: unknown) => originalJson(convert(body));
  next();
};
