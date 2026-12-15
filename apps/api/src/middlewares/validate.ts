import type { NextFunction, Request, Response } from "express";
import { ZodError, type ZodTypeAny } from "zod";
import { AppError } from "../lib/http.js";

export const validate =
  (schema: ZodTypeAny) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError(422, "Please check the highlighted fields.", "VALIDATION_ERROR", result.error.flatten()));
    }
    req.body = result.data;
    next();
  };

export const validateQuery =
  (schema: ZodTypeAny) => (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      return next(new AppError(422, "Some filters are not correct. Please choose them again.", "VALIDATION_ERROR", result.error.flatten()));
    }
    req.query = result.data as Request["query"];
    next();
  };

export const isZodError = (error: unknown): error is ZodError => error instanceof ZodError;
