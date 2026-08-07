import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@saas/auth/server";
import { TeamsManager } from "@/components/teams/teams-manager";
import { requireFeature } from "@/config/features";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "organizations" });
  return { title: t("title") };
}

export default async function TeamsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  requireFeature("organizations");
  const t = await getTranslations("organizations");
  await requireUser();

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("title")}</h2>
        <p className="text-muted-foreground">{t("subtitle")}</p>
      </div>
      <TeamsManager />
    </div>
  );
}
