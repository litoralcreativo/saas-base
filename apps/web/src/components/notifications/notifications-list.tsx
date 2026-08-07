"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@saas/i18n";
import { CheckCheck } from "lucide-react";
import type { Notification } from "@prisma/client";
import { Button } from "@saas/ui/button";
import { Card, CardContent } from "@saas/ui/card";

type Props = {
  initialNotifications: Notification[];
};

export function NotificationsList({ initialNotifications }: Props) {
  const t = useTranslations("notifications");
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);

  const markAllRead = async () => {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    setNotifications((items) => items.map((item) => ({ ...item, readAt: new Date() })));
    router.refresh();
  };

  const markRead = async (id: string) => {
    await fetch("/api/notifications/read", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids: [id] }),
    });
    setNotifications((items) =>
      items.map((item) => (item.id === id ? { ...item, readAt: new Date() } : item)),
    );
  };

  if (notifications.length === 0) {
    return (
      <Card>
        <CardContent className="text-muted-foreground flex h-32 items-center justify-center text-sm">
          {t("empty")}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-3">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={markAllRead}>
          {t("markAllRead")}
        </Button>
      </div>
      {notifications.map((notification) => (
        <Card key={notification.id} className={!notification.readAt ? "border-primary/40" : ""}>
          <CardContent className="flex items-start justify-between gap-4 py-4">
            <div className="grid gap-1">
              <p className={!notification.readAt ? "font-semibold" : "text-muted-foreground"}>
                {notification.title}
              </p>
              {notification.body && (
                <p className="text-muted-foreground text-sm">{notification.body}</p>
              )}
            </div>
            {!notification.readAt && (
              <Button
                variant="ghost"
                size="icon"
                aria-label={t("markRead")}
                onClick={() => markRead(notification.id)}
              >
                <CheckCheck className="size-4" />
              </Button>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
