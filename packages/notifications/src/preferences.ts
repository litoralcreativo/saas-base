import "server-only";
import { prisma } from "@saas/db";
import { NOTIFICATION_TYPES, type NotificationType } from "./types";

export interface NotificationPreferenceValue {
  type: NotificationType;
  inApp: boolean;
  email: boolean;
}

const DEFAULT_PREFERENCES = { inApp: true, email: true } as const;

export async function getNotificationPreferences(
  userId: string,
): Promise<NotificationPreferenceValue[]> {
  const existing = await prisma.notificationPreference.findMany({ where: { userId } });
  const byType = new Map(existing.map((preference) => [preference.type, preference]));

  return NOTIFICATION_TYPES.map((type) => {
    const preference = byType.get(type);
    return {
      type,
      inApp: preference?.inApp ?? DEFAULT_PREFERENCES.inApp,
      email: preference?.email ?? DEFAULT_PREFERENCES.email,
    };
  });
}

export async function updateNotificationPreference(
  userId: string,
  type: NotificationType,
  values: { inApp?: boolean; email?: boolean },
): Promise<void> {
  await prisma.notificationPreference.upsert({
    where: { userId_type: { userId, type } },
    create: {
      id: crypto.randomUUID(),
      userId,
      type,
      inApp: values.inApp ?? DEFAULT_PREFERENCES.inApp,
      email: values.email ?? DEFAULT_PREFERENCES.email,
    },
    update: values,
  });
}
