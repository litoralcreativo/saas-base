import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@saas/auth/server";
import { Badge } from "@saas/ui/badge";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { UsageDemo } from "@/components/usage/usage-demo";
import { requireFeature } from "@/config/features";

type Props = {
  params: Promise<{ locale: string }>;
};

export const dynamic = "force-dynamic";

export default async function DashboardPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await requireUser();
  const t = await getTranslations("dashboard");
  requireFeature("usage");

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            {t("welcome", { name: session.user.name })}
          </h2>
          <p className="text-muted-foreground mt-1">{session.user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{session.user.role}</Badge>
          <SignOutButton />
        </div>
      </div>

      <UsageDemo />
    </div>
  );
}
