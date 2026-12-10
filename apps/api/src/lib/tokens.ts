import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";

export interface AccessPayload {
  sub: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
  email: string;
  type: "access";
}

export interface ActionPayload {
  sub: string;
  type: "refresh" | "verify-email" | "reset-password";
}

const sign = (payload: object, secret: string, expiresIn: string) =>
  jwt.sign(payload, secret, { expiresIn } as SignOptions);

export const signAccessToken = (payload: Omit<AccessPayload, "type">) =>
  sign({ ...payload, type: "access" }, env.JWT_ACCESS_SECRET, env.JWT_ACCESS_TTL);

export const signRefreshToken = (userId: string) =>
  sign({ sub: userId, type: "refresh" }, env.JWT_REFRESH_SECRET, env.JWT_REFRESH_TTL);

export const signEmailToken = (userId: string) =>
  sign({ sub: userId, type: "verify-email" }, env.JWT_ACCESS_SECRET, "24h");

export const signResetToken = (userId: string) =>
  sign({ sub: userId, type: "reset-password" }, env.JWT_ACCESS_SECRET, "30m");

export const verifyAccessToken = (token: string) => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessPayload;
  if (payload.type !== "access") throw new Error("Invalid token type");
  return payload;
};

export const verifyRefreshToken = (token: string) => {
  const payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as ActionPayload;
  if (payload.type !== "refresh") throw new Error("Invalid token type");
  return payload;
};

export const verifyActionToken = (token: string, type: "verify-email" | "reset-password") => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET) as ActionPayload;
  if (payload.type !== type) throw new Error("Invalid token type");
  return payload;
};
