"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@saas/ui/sonner";
import { Button } from "@saas/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@saas/ui/card";
import { UsageMeter, type UsageValue } from "@/components/usage/usage-meter";

export function UsageDemo() {
  const t = useTranslations("usage");
  const [usage, setUsage] = useState<Record<string, UsageValue> | null>(null);
  const [isPending, setIsPending] = useState(false);

  const refresh = async () => {
    const res = await fetch("/api/usage?keys=aiCredits");
    if (res.ok) {
      const data = (await res.json()) as { usage: Record<string, UsageValue> };
      setUsage(data.usage);
    }
  };

  useEffect(() => {
    refresh().catch(() => {
      toast.error(t("periodUsed"));
    });
  }, []);

  const consume = async () => {
    setIsPending(true);
    const res = await fetch("/api/usage/consume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "aiCredits", amount: 1 }),
    });
    setIsPending(false);
    if (res.status === 402) {
      toast.error(t("limitExceeded"));
      return;
    }
    if (!res.ok) {
      toast.error(t("periodUsed"));
      return;
    }
    const data = (await res.json()) as { usage: UsageValue };
    setUsage({ aiCredits: data.usage });
  };

  const topUp = async () => {
    setIsPending(true);
    const res = await fetch("/api/usage/top-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "aiCredits", amount: 100 }),
    });
    setIsPending(false);
    if (!res.ok) {
      toast.error(t("periodUsed"));
      return;
    }
    const data = (await res.json()) as { usage: UsageValue };
    setUsage({ aiCredits: data.usage });
  };

  const aiCredits = usage?.aiCredits;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-base">{t("title")}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6">
        {aiCredits ? (
          <UsageMeter
            label="AI Credits"
            usage={aiCredits}
            usedLabel={t("periodUsed")}
            walletLabel={t("wallet")}
            unlimitedLabel={t("unlimited")}
            notAvailableLabel={t("notAvailable")}
          />
        ) : (
          <p className="text-muted-foreground text-sm">{t("periodUsed")}</p>
        )}

        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" disabled={isPending} onClick={consume}>
            {t("consume")}
          </Button>
          <Button size="sm" variant="outline" disabled={isPending} onClick={topUp}>
            {t("topUp")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
