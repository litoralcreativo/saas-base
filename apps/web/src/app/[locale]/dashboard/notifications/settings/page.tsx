import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@saas/auth/server";
import { getNotificationPreferences } from "@saas/notifications";
import { NotificationPreferencesForm } from "@/components/notifications/notification-preferences-form";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "notifications" });
  return { title: t("settingsTitle") };
}

export default async function NotificationSettingsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("notifications");
  const session = await requireUser();
  const preferences = await getNotificationPreferences(session.user.id);

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("settingsTitle")}</h2>
        <p className="text-muted-foreground">{t("settingsSubtitle")}</p>
      </div>
      <NotificationPreferencesForm initialPreferences={preferences} />
    </div>
  );
}
