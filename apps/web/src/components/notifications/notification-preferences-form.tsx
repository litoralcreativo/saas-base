"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@saas/ui/sonner";
import type { NotificationPreferenceValue } from "@saas/notifications";
import { Switch } from "@saas/ui/switch";
import { Label } from "@saas/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@saas/ui/card";

type Props = {
  initialPreferences: NotificationPreferenceValue[];
};

export function NotificationPreferencesForm({ initialPreferences }: Props) {
  const t = useTranslations("notifications");
  const [preferences, setPreferences] = useState(initialPreferences);
  const [isPending, startTransition] = useTransition();

  const update = (type: string, key: "inApp" | "email", value: boolean) => {
    const next = preferences.map((preference) =>
      preference.type === type ? { ...preference, [key]: value } : preference,
    );
    setPreferences(next);

    startTransition(async () => {
      const res = await fetch("/api/notifications/preferences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, [key]: value }),
      });
      if (!res.ok) {
        toast.error(t("saveError"));
        setPreferences(preferences);
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("channels")}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">
        {preferences.map((preference) => (
          <div key={preference.type} className="grid gap-2">
            <p className="text-sm font-semibold">{t(`types.${preference.type}`)}</p>
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor={`${preference.type}-inapp`}>{t("inApp")}</Label>
                <p className="text-muted-foreground text-xs">{t("inAppDescription")}</p>
              </div>
              <Switch
                id={`${preference.type}-inapp`}
                checked={preference.inApp}
                disabled={isPending}
                onCheckedChange={(checked) => update(preference.type, "inApp", checked)}
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div>
                <Label htmlFor={`${preference.type}-email`}>{t("email")}</Label>
                <p className="text-muted-foreground text-xs">{t("emailDescription")}</p>
              </div>
              <Switch
                id={`${preference.type}-email`}
                checked={preference.email}
                disabled={isPending}
                onCheckedChange={(checked) => update(preference.type, "email", checked)}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
