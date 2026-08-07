import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@saas/auth/server";
import { getUserBilling } from "@saas/billing";
import { formatDate } from "@saas/utils";
import { Button } from "@saas/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@saas/ui/card";
import { BillingPortalButton } from "@/components/billing/billing-portal-button";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "billing" });
  return { title: t("title") };
}

export default async function BillingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("billing");
  const session = await requireUser();
  const { plan, subscription } = await getUserBilling(session.user.id);

  return (
    <div className="grid gap-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{t("title")}</h2>
        <p className="text-muted-foreground">
          {t("currentPlan")}: {plan.name}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("currentPlan")}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-2xl font-bold">{plan.name}</p>
              {subscription?.currentPeriodEnd ? (
                <p className="text-muted-foreground text-sm">
                  {t("renewsOn", { date: formatDate(subscription.currentPeriodEnd, locale) })}
                </p>
              ) : (
                <p className="text-muted-foreground text-sm">{t("noSubscription")}</p>
              )}
            </div>
            <div className="flex gap-2">
              <BillingPortalButton />
              {!subscription && (
                <Button asChild variant="outline">
                  <Link href="/pricing">{t("upgrade")}</Link>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
