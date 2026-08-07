"use client";

import { useTranslations } from "next-intl";
import { authClient } from "@saas/auth/client";
import { useRouter } from "@saas/i18n";
import { Button } from "@saas/ui/button";

export function SignOutButton() {
  const t = useTranslations("navigation");
  const router = useRouter();

  return (
    <Button
      variant="outline"
      onClick={async () => {
        await authClient.signOut();
        router.push("/");
        router.refresh();
      }}
    >
      {t("logout")}
    </Button>
  );
}
