import type { NextFunction, Request, Response } from "express";
import { prisma } from "../lib/prisma.js";
import { AppError } from "../lib/http.js";
import { verifyAccessToken } from "../lib/tokens.js";

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      throw new AppError(401, "Please sign in to continue.", "UNAUTHENTICATED");
    }
    const payload = verifyAccessToken(header.slice(7));
    const user = await prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null, status: "ACTIVE" },
      select: { id: true, role: true, email: true, status: true },
    });
    if (!user) throw new AppError(401, "Your sign-in has ended. Please sign in again.", "UNAUTHENTICATED");
    req.user = { id: user.id, role: user.role, email: user.email };
    next();
  } catch (error) {
    next(error instanceof AppError ? error : new AppError(401, "Your sign-in has ended. Please sign in again.", "UNAUTHENTICATED"));
  }
};

export const requireRole =
  (...roles: Array<"ADMIN" | "STAFF" | "CUSTOMER">) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError(401, "Please sign in to continue.", "UNAUTHENTICATED"));
    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "You do not have permission to do this.", "FORBIDDEN"));
    }
    next();
  };

export const staffOnly = [authenticate, requireRole("ADMIN", "STAFF")];
