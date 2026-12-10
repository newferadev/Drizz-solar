import { createRequire } from "node:module";
import { env } from "../config/env.js";
import { prisma } from "./prisma.js";

// web-push is CommonJS. Import it through require so ESM builds load it correctly.
const require = createRequire(import.meta.url);
const webpush = require("web-push") as typeof import("web-push");

export const pushConfigured = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY);

if (pushConfigured) {
  webpush.setVapidDetails(env.VAPID_SUBJECT, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
}

export interface PushPayload {
  title: string;
  body: string;
  link?: string | null;
  type?: string;
  notificationId?: string;
  tag?: string;
}

export interface PushResult {
  sent: number;
  removed: number;
  failed: number;
}

/**
 * Send one browser push to every device the user saved.
 * Expired subscriptions (404/410) are deleted so the list stays clean.
 */
export async function sendPushToUser(userId: string, payload: PushPayload): Promise<PushResult> {
  const result: PushResult = { sent: 0, removed: 0, failed: 0 };
  if (!pushConfigured) return result;

  const subscriptions = await prisma.pushSubscription.findMany({ where: { userId } });

  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: subscription.endpoint,
            keys: { p256dh: subscription.p256dh, auth: subscription.auth },
          },
          JSON.stringify({
            title: payload.title,
            body: payload.body,
            link: payload.link ?? "/portal/notifications",
            type: payload.type ?? "SYSTEM",
            notificationId: payload.notificationId,
            tag: payload.tag ?? payload.notificationId ?? "drizz-solar",
          }),
          { TTL: 60 * 60 * 24 },
        );
        result.sent += 1;
        await prisma.pushSubscription
          .update({ where: { id: subscription.id }, data: { lastUsedAt: new Date() } })
          .catch(() => undefined);
      } catch (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        if (statusCode === 404 || statusCode === 410) {
          await prisma.pushSubscription.delete({ where: { id: subscription.id } }).catch(() => undefined);
          result.removed += 1;
          return;
        }
        result.failed += 1;
        console.error("Push delivery failed", statusCode ?? error);
      }
    }),
  );

  return result;
}
