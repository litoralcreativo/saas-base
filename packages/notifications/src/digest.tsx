import "server-only";
import { prisma } from "@saas/db";
import { sendEmail } from "@saas/email";
import { DigestEmail } from "./emails/digest-email";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

function startOfToday(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export async function getDigestNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId, readAt: null, createdAt: { gte: startOfToday() } },
    orderBy: { createdAt: "desc" },
  });
}

export async function sendNotificationDigest(userId: string): Promise<boolean> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user?.email) return false;

  const preferences = await prisma.notificationPreference.findMany({ where: { userId } });
  const emailDisabledTypes = new Set(
    preferences.filter((preference) => !preference.email).map((preference) => preference.type),
  );

  const notifications = await getDigestNotifications(userId);
  const eligible = notifications.filter(
    (notification) => !emailDisabledTypes.has(notification.type),
  );
  if (eligible.length === 0) return false;

  await sendEmail({
    to: user.email,
    subject: "Your daily digest",
    react: (
      <DigestEmail
        appUrl={APP_URL}
        notifications={eligible.map((notification) => ({
          title: notification.title,
          body: notification.body ?? undefined,
          href: notification.href ?? undefined,
        }))}
      />
    ),
  });

  return true;
}

export async function sendDigestsForAll(): Promise<number> {
  const users = await prisma.notification.findMany({
    where: { readAt: null, createdAt: { gte: startOfToday() } },
    select: { userId: true },
    distinct: ["userId"],
  });

  let sent = 0;
  for (const { userId } of users) {
    try {
      if (await sendNotificationDigest(userId)) {
        sent += 1;
      }
    } catch (error) {
      console.error(`[notifications] Digest failed for user ${userId}:`, error);
    }
  }
  return sent;
}
