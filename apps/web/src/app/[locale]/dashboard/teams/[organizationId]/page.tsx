import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@saas/auth/server";
import { TeamDetail } from "@/components/teams/team-detail";
import { requireFeature } from "@/config/features";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; organizationId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "organizations" });
  return { title: t("title") };
}

export default async function TeamPage({ params }: Props) {
  const { locale, organizationId } = await params;
  setRequestLocale(locale);
  requireFeature("organizations");
  const session = await requireUser();
  return <TeamDetail organizationId={organizationId} currentUserId={session.user.id} />;
}
