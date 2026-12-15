import { Router } from "express";
import { z } from "zod";
import { AppError, asyncHandler } from "../lib/http.js";
import { notifyUser } from "../lib/notifications.js";
import { prisma } from "../lib/prisma.js";
import { pushConfigured, sendPushToUser } from "../lib/push.js";
import { env } from "../config/env.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const router = Router();
router.use(authenticate);

const subscribeSchema = z.object({
  endpoint: z.string().url(),
  keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
  userAgent: z.string().max(300).optional(),
});

router.get(
  "/push/public-key",
  asyncHandler(async (_req, res) => {
    res.json({ data: { publicKey: env.VAPID_PUBLIC_KEY ?? null, enabled: pushConfigured } });
  }),
);

router.get(
  "/push/status",
  asyncHandler(async (req, res) => {
    const devices = await prisma.pushSubscription.count({ where: { userId: req.user!.id } });
    res.json({ data: { enabled: pushConfigured, devices } });
  }),
);

router.post(
  "/push/subscribe",
  validate(subscribeSchema),
  asyncHandler(async (req, res) => {
    if (!pushConfigured) throw new AppError(503, "Phone and computer alerts are not ready yet. Please contact support.");
    const input = req.body as z.infer<typeof subscribeSchema>;

    await prisma.pushSubscription.upsert({
      where: { endpoint: input.endpoint },
      create: {
        userId: req.user!.id,
        endpoint: input.endpoint,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: input.userAgent ?? req.headers["user-agent"]?.slice(0, 300) ?? null,
      },
      update: {
        userId: req.user!.id,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: input.userAgent ?? req.headers["user-agent"]?.slice(0, 300) ?? null,
      },
    });

    const devices = await prisma.pushSubscription.count({ where: { userId: req.user!.id } });
    res.status(201).json({ data: { subscribed: true, devices } });
  }),
);

router.delete(
  "/push/subscribe",
  validate(z.object({ endpoint: z.string().url() })),
  asyncHandler(async (req, res) => {
    await prisma.pushSubscription.deleteMany({
      where: { endpoint: (req.body as { endpoint: string }).endpoint, userId: req.user!.id },
    });
    res.json({ data: { subscribed: false } });
  }),
);

router.post(
  "/push/test",
  asyncHandler(async (req, res) => {
    if (!pushConfigured) throw new AppError(503, "Phone and computer alerts are not ready yet. Please contact support.");
    const devices = await prisma.pushSubscription.count({ where: { userId: req.user!.id } });
    if (!devices) throw new AppError(400, "Turn on notifications on this device first.");

    await notifyUser({
      userId: req.user!.id,
      type: "SYSTEM",
      title: "Push notifications are on 🎉",
      message: "This is a test. You will now get Drizz Solar updates on this device, even when the site is closed.",
      link: req.user!.role === "CUSTOMER" ? "/portal/notifications" : "/admin/notifications",
    });

    res.json({ data: { sent: true, devices } });
  }),
);

router.get(
  "/",
  asyncHandler(async (req, res) => {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    res.json({ data: notifications });
  }),
);

router.patch(
  "/:id/read",
  asyncHandler(async (req, res) => {
    const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!notification || notification.userId !== req.user!.id) throw new AppError(404, "We could not find that message.");
    await prisma.notification.update({ where: { id: notification.id }, data: { readAt: new Date() } });
    res.json({ data: { read: true } });
  }),
);

router.post(
  "/read-all",
  asyncHandler(async (req, res) => {
    await prisma.notification.updateMany({ where: { userId: req.user!.id, readAt: null }, data: { readAt: new Date() } });
    res.json({ data: { read: true } });
  }),
);

export default router;
