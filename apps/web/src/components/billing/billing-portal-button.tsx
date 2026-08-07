"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@saas/ui/button";

export function BillingPortalButton() {
  const t = useTranslations("billing");
  const [loading, setLoading] = useState(false);

  return (
    <Button
      disabled={loading}
      onClick={async () => {
        setLoading(true);
        try {
          const response = await fetch("/api/billing/portal", { method: "POST" });
          const data = (await response.json()) as { url?: string };
          if (data.url) {
            window.location.href = data.url;
          }
        } catch {
          // Ignore network errors; the button re-enables.
        } finally {
          setLoading(false);
        }
      }}
    >
      {loading ? t("common.loading") : t("manage")}
    </Button>
  );
}
