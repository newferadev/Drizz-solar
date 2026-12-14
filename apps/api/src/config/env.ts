import { existsSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const rootEnv = resolve(process.cwd(), "../../.env");
const localEnv = resolve(process.cwd(), ".env");
if (existsSync(rootEnv)) dotenv.config({ path: rootEnv });
if (existsSync(localEnv)) dotenv.config({ path: localEnv, override: true });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().default(4000),
  API_URL: z.string().url().default("http://localhost:4000"),
  WEB_URL: z.string().url().default("http://localhost:5173"),
  CORS_ORIGINS: z.string().default("http://localhost:5173"),
  // Number of trusted proxy hops. Set to 2 when Vercel rewrites proxy to Heroku
  // (Vercel edge + Heroku router), so req.ip stays the real client address.
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(1),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL: z.string().default("7d"),
  BUSINESS_NAME: z.string().default("Drizz Solar"),
  BUSINESS_EMAIL: z.string().default("hello@example.com"),
  BUSINESS_PHONE: z.string().default("+2348000000000"),
  BUSINESS_WHATSAPP: z.string().default("2348000000000"),
  ADMIN_EMAIL: z.string().email().optional(),
  ADMIN_PASSWORD: z.string().optional(),
  ADMIN_NAME: z.string().default("Business Owner"),
  RESEND_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("Drizz Solar <notifications@example.com>"),
  ADMIN_NOTIFICATION_EMAIL: z.string().optional(),
  PAYSTACK_SECRET_KEY: z.string().optional(),
  PAYSTACK_PUBLIC_KEY: z.string().optional(),
  PAYSTACK_CURRENCY: z.string().default("NGN"),
  CLOUDINARY_CLOUD_NAME: z.string().optional(),
  CLOUDINARY_API_KEY: z.string().optional(),
  CLOUDINARY_API_SECRET: z.string().optional(),
  CLOUDINARY_UPLOAD_FOLDER: z.string().default("drizz-solar"),
  VAPID_PUBLIC_KEY: z.string().optional(),
  VAPID_PRIVATE_KEY: z.string().optional(),
  VAPID_SUBJECT: z.string().default("mailto:hello@example.com"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment configuration:");
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export const isProduction = env.NODE_ENV === "production";
export const corsOrigins = env.CORS_ORIGINS.split(",").map((origin) => origin.trim());
