"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { Badge } from "@saas/ui/badge";
import { Button } from "@saas/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@saas/ui/card";
import type { PlanId, PlanInterval } from "@saas/billing";

type PricingPlan = {
  id: PlanId;
  name: string;
  description: string;
  amount: Record<PlanInterval, number | null>;
  features: string[];
};

type Props = {
  plans: PricingPlan[];
  currentPlanId: string | null;
};

export function PricingSection({ plans, currentPlanId }: Props) {
  const t = useTranslations("pricing");
  const [interval, setInterval] = useState<PlanInterval>("monthly");
  const [loading, setLoading] = useState<PlanId | null>(null);

  async function handleSelect(planId: PlanId) {
    setLoading(planId);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId, interval }),
      });
      if (!response.ok) {
        if (response.status === 307 || response.redirected) {
          window.location.href = response.url;
          return;
        }
        return;
      }
      const data = (await response.json()) as { url?: string };
      if (data.url) {
        window.location.href = data.url;
      }
    } finally {
      setLoading(null);
    }
  }

  function formatPrice(amount: number | null): string {
    if (amount === null) return "Custom";
    if (amount === 0) return "$0";
    return `$${(amount / 100).toFixed(0)}`;
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="text-muted-foreground max-w-2xl">{t("subtitle")}</p>
      </div>

      <div className="mt-8 flex items-center justify-center gap-2">
        <Button
          variant={interval === "monthly" ? "default" : "outline"}
          size="sm"
          onClick={() => setInterval("monthly")}
        >
          {t("monthly")}
        </Button>
        <Button
          variant={interval === "yearly" ? "default" : "outline"}
          size="sm"
          onClick={() => setInterval("yearly")}
        >
          {t("yearly")}
          <Badge variant="secondary">{t("save")}</Badge>
        </Button>
      </div>

      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const isPopular = plan.id === "pro";

          return (
            <Card key={plan.id} className={isPopular ? "border-primary shadow-lg" : undefined}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-xl">{plan.name}</CardTitle>
                  {isPopular && <Badge>{t("popular")}</Badge>}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold">{formatPrice(plan.amount[interval])}</span>
                  <span className="text-muted-foreground">{t("perMonth")}</span>
                </div>
                <div className="grid gap-2">
                  <p className="text-sm font-medium">{t("featuresLabel")}</p>
                  <ul className="grid gap-2">
                    {plan.features.map((feature) => (
                      <li
                        key={feature}
                        className="text-muted-foreground flex items-center gap-2 text-sm"
                      >
                        <Check className="text-primary size-4 shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  variant={isCurrent ? "outline" : isPopular ? "default" : "outline"}
                  disabled={isCurrent || loading === plan.id}
                  onClick={() => handleSelect(plan.id)}
                >
                  {isCurrent ? t("currentPlan") : t("choose", { name: plan.name })}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
