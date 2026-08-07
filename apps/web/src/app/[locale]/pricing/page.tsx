import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { getCurrentUser } from "@saas/auth/server";
import { plans, getUserPlan } from "@saas/billing";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { PricingSection } from "@/components/pricing/pricing-section";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  return { title: t("title") };
}

export default async function PricingPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  const currentPlanId = user ? (await getUserPlan(user.id)).id : null;

  const pricingPlans = plans.map((plan) => ({
    id: plan.id,
    name: plan.name,
    description: plan.description,
    amount: plan.amount,
    features: plan.features,
  }));

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="flex-1">
        <PricingSection plans={pricingPlans} currentPlanId={currentPlanId} />
      </main>
      <SiteFooter />
    </div>
  );
}
