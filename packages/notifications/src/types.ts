export const NOTIFICATION_TYPES = ["billing", "team", "system"] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];
