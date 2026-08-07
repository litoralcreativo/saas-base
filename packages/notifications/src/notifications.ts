import "server-only";
import { prisma } from "@saas/db";
import type { Notification, Prisma } from "@saas/db";
import type { NotificationType } from "./types";

export interface CreateNotificationInput {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string;
  href?: string;
  data?: Prisma.InputJsonValue;
}

export async function createNotification(
  input: CreateNotificationInput,
): Promise<Notification | null> {
  const preference = await prisma.notificationPreference.findUnique({
    where: { userId_type: { userId: input.userId, type: input.type } },
  });
  const inAppEnabled = preference ? preference.inApp : true;
  if (!inAppEnabled) return null;

  return prisma.notification.create({
    data: {
      id: crypto.randomUUID(),
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body,
      href: input.href,
      data: input.data,
    },
  });
}

export async function getNotifications(userId: string, limit = 50): Promise<Notification[]> {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getUnreadCount(userId: string): Promise<number> {
  return prisma.notification.count({ where: { userId, readAt: null } });
}

export async function markNotificationsRead(userId: string, ids?: string[]): Promise<void> {
  await prisma.notification.updateMany({
    where: ids?.length ? { userId, id: { in: ids } } : { userId, readAt: null },
    data: { readAt: new Date() },
  });
}
