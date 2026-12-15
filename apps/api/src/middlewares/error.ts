import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { env } from "../config/env.js";
import { AppError } from "../lib/http.js";

export const notFound = (req: Request, res: Response) => {
  res.status(404).json({ error: { message: "We could not find that page.", code: "NOT_FOUND" } });
};

export const errorHandler = (error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof AppError) {
    res.status(error.status).json({
      error: { message: error.message, code: error.code, details: error.details },
    });
    return;
  }
  if (error instanceof ZodError) {
    res.status(422).json({
      error: { message: "Some details are missing or not correct. Please check them and try again.", code: "VALIDATION_ERROR", details: error.flatten() },
    });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") {
      res.status(409).json({ error: { message: "This already exists. You do not need to add it again.", code: "DUPLICATE" } });
      return;
    }
    if (error.code === "P2025") {
      res.status(404).json({ error: { message: "We could not find that item.", code: "NOT_FOUND" } });
      return;
    }
  }
  if (env.NODE_ENV !== "test") console.error(error);
  res.status(500).json({
    error: {
      message: "Something went wrong on our side. Please try again.",
      code: "INTERNAL_ERROR",
      ...(env.NODE_ENV === "development" && error instanceof Error ? { detail: error.message } : {}),
    },
  });
};
