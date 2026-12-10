import type { NotificationType } from "@prisma/client";
import { prisma } from "./prisma.js";
import { sendPushToUser } from "./push.js";

/**
 * Save an in-app notification, then push it to the user's devices.
 * The browser shows it even when the site is closed.
 */
export const notifyUser = async (input: {
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}) => {
  const notification = await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      message: input.message,
      link: input.link,
    },
  });

  await sendPushToUser(input.userId, {
    title: input.title,
    body: input.message,
    link: input.link,
    type: input.type,
    notificationId: notification.id,
  }).catch((error) => console.error("Push notification failed", error));

  return notification;
};

/** Notify every active admin and staff member in-app and by push. */
export const notifyAdmins = async (input: {
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
}) => {
  const admins = await prisma.user.findMany({
    where: { role: { in: ["ADMIN", "STAFF"] }, status: "ACTIVE", deletedAt: null },
    select: { id: true },
  });
  await Promise.all(admins.map((admin) => notifyUser({ userId: admin.id, ...input })));
};
