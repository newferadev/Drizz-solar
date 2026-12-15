import { Router } from "express";
import { z } from "zod";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@solar/validation";
import { env, isProduction } from "../config/env.js";
import { sendEmail } from "../emails/service.js";
import { resetPasswordEmail, verificationEmail, welcomeEmail } from "../emails/templates.js";
import { hashToken } from "../lib/crypto.js";
import { AppError, asyncHandler } from "../lib/http.js";
import { hashPassword, verifyPassword } from "../lib/passwords.js";
import { prisma } from "../lib/prisma.js";
import {
  signAccessToken,
  signEmailToken,
  signRefreshToken,
  signResetToken,
  verifyActionToken,
  verifyRefreshToken,
} from "../lib/tokens.js";
import { authenticate } from "../middlewares/auth.js";
import { authLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";

const router = Router();

const refreshCookie = {
  httpOnly: true,
  secure: isProduction,
  sameSite: "lax" as const,
  path: "/api/auth",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const publicUser = (user: {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
  status: "ACTIVE" | "PENDING" | "SUSPENDED";
  emailVerifiedAt: Date | null;
  createdAt: Date;
  customerProfile?: {
    companyName: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
  } | null;
}) => ({
  id: user.id,
  email: user.email,
  firstName: user.firstName,
  lastName: user.lastName,
  phone: user.phone,
  role: user.role,
  status: user.status,
  emailVerified: Boolean(user.emailVerifiedAt),
  createdAt: user.createdAt,
  profile: user.customerProfile ?? null,
});

async function issueSession(user: {
  id: string;
  email: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
}) {
  const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
  const refreshToken = signRefreshToken(user.id);
  await prisma.user.update({
    where: { id: user.id },
    data: { refreshTokenHash: hashToken(refreshToken) },
  });
  return { accessToken, refreshToken };
}

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  asyncHandler(async (req, res) => {
    const { firstName, lastName, email, phone, password } = req.body as z.infer<typeof registerSchema>;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new AppError(409, "An account with this email already exists. Please sign in.", "EMAIL_IN_USE");
    }
    const user = await prisma.user.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        passwordHash: await hashPassword(password),
        role: "CUSTOMER",
        status: "ACTIVE",
        customerProfile: { create: {} },
      },
      include: { customerProfile: true },
    });

    const session = await issueSession(user);
    res.cookie("refresh_token", session.refreshToken, refreshCookie);

    void sendEmail(user.email, "welcome", welcomeEmail(user.firstName));
    void sendEmail(user.email, "verify-email", verificationEmail(user.firstName, signEmailToken(user.id)));

    res.status(201).json({ data: { user: publicUser(user), accessToken: session.accessToken } });
  }),
);

router.post(
  "/login",
  authLimiter,
  validate(loginSchema),
  asyncHandler(async (req, res) => {
    const { email, password } = req.body as z.infer<typeof loginSchema>;
    const user = await prisma.user.findFirst({
      where: { email, deletedAt: null },
      include: { customerProfile: true },
    });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new AppError(401, "Email or password is incorrect.", "INVALID_CREDENTIALS");
    }
    if (user.status === "SUSPENDED") {
      throw new AppError(403, "This account is suspended. Please contact support.", "ACCOUNT_SUSPENDED");
    }
    const session = await issueSession(user);
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    res.cookie("refresh_token", session.refreshToken, refreshCookie);
    res.json({ data: { user: publicUser(user), accessToken: session.accessToken } });
  }),
);

router.post(
  "/refresh",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.refresh_token as string | undefined;
    if (!token) throw new AppError(401, "Your sign-in has ended. Please sign in again.", "UNAUTHENTICATED");
    let payload: { sub: string };
    try {
      payload = verifyRefreshToken(token);
    } catch {
      throw new AppError(401, "Your sign-in has ended. Please sign in again.", "UNAUTHENTICATED");
    }
    const user = await prisma.user.findFirst({
      where: { id: payload.sub, deletedAt: null, status: "ACTIVE" },
      include: { customerProfile: true },
    });
    if (!user || user.refreshTokenHash !== hashToken(token)) {
      throw new AppError(401, "Your sign-in has ended. Please sign in again.", "UNAUTHENTICATED");
    }
    const session = await issueSession(user);
    res.cookie("refresh_token", session.refreshToken, refreshCookie);
    res.json({ data: { user: publicUser(user), accessToken: session.accessToken } });
  }),
);

router.post(
  "/logout",
  asyncHandler(async (req, res) => {
    const token = req.cookies?.refresh_token as string | undefined;
    if (token) {
      try {
        const payload = verifyRefreshToken(token);
        await prisma.user.update({ where: { id: payload.sub }, data: { refreshTokenHash: null } });
      } catch {
        // The cookie is invalid or already expired; clear it anyway.
      }
    }
    res.clearCookie("refresh_token", { ...refreshCookie, maxAge: undefined });
    res.status(204).send();
  }),
);

router.get(
  "/me",
  authenticate,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.user!.id },
      include: { customerProfile: true },
    });
    res.json({ data: { user: publicUser(user) } });
  }),
);

router.post(
  "/verify-email",
  validate(z.object({ token: z.string().min(20) })),
  asyncHandler(async (req, res) => {
    let payload: { sub: string };
    try {
      payload = verifyActionToken(req.body.token, "verify-email");
    } catch {
      throw new AppError(400, "This link is not valid or has expired. Please ask for a new one.", "INVALID_TOKEN");
    }
    const user = await prisma.user.update({
      where: { id: payload.sub },
      data: { emailVerifiedAt: new Date() },
      include: { customerProfile: true },
    });
    res.json({ data: { user: publicUser(user) } });
  }),
);

router.post(
  "/resend-verification",
  authenticate,
  authLimiter,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    if (user.emailVerifiedAt) {
      res.json({ data: { alreadyVerified: true } });
      return;
    }
    void sendEmail(user.email, "verify-email", verificationEmail(user.firstName, signEmailToken(user.id)));
    res.json({ data: { sent: true } });
  }),
);

router.post(
  "/forgot-password",
  authLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findFirst({ where: { email: req.body.email, deletedAt: null } });
    if (user) {
      void sendEmail(user.email, "reset-password", resetPasswordEmail(user.firstName, signResetToken(user.id)));
    }
    res.json({ data: { message: "If that email is registered, a reset link is on its way." } });
  }),
);

router.post(
  "/reset-password",
  authLimiter,
  validate(resetPasswordSchema),
  asyncHandler(async (req, res) => {
    let payload: { sub: string };
    try {
      payload = verifyActionToken(req.body.token, "reset-password");
    } catch {
      throw new AppError(400, "This reset link is not valid or has expired. Please ask for a new one.", "INVALID_TOKEN");
    }
    await prisma.user.update({
      where: { id: payload.sub },
      data: {
        passwordHash: await hashPassword(req.body.password),
        refreshTokenHash: null,
      },
    });
    res.json({ data: { message: "Your password has been changed. Please sign in." } });
  }),
);

router.patch(
  "/profile",
  authenticate,
  validate(
    z.object({
      firstName: z.string().trim().min(2).max(60).optional(),
      lastName: z.string().trim().min(2).max(60).optional(),
      phone: z.string().trim().min(7).max(20).optional(),
      companyName: z.string().trim().max(120).nullable().optional(),
      address: z.string().trim().max(300).nullable().optional(),
      city: z.string().trim().max(80).nullable().optional(),
      state: z.string().trim().max(80).nullable().optional(),
    }),
  ),
  asyncHandler(async (req, res) => {
    const { companyName, address, city, state, ...userFields } = req.body;
    await prisma.user.update({ where: { id: req.user!.id }, data: userFields });
    if (req.user!.role === "CUSTOMER") {
      await prisma.customerProfile.upsert({
        where: { userId: req.user!.id },
        create: { userId: req.user!.id, companyName, address, city, state },
        update: { companyName, address, city, state },
      });
    }
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.user!.id },
      include: { customerProfile: true },
    });
    res.json({ data: { user: publicUser(user) } });
  }),
);

export default router;
