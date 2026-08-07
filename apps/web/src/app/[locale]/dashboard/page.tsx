import { getTranslations, setRequestLocale } from "next-intl/server";
import { requireUser } from "@saas/auth/server";
import { Badge } from "@saas/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@saas/ui/card";
import { SignOutButton } from "@/components/auth/sign-out-button";

type Props = {
  params: Promise<{ locale: string }>;
};

export const dynamic = "force-dynamic";

export default async function DashboardPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await requireUser();
  const t = await getTranslations("dashboard");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {t("welcome", { name: session.user.name })}
          </h1>
          <p className="text-muted-foreground mt-1">{session.user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="secondary">{session.user.role}</Badge>
          <SignOutButton />
        </div>
      </div>

      <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Coming soon</CardTitle>
          </CardHeader>
          <CardContent className="text-muted-foreground text-sm">
            This dashboard is a placeholder — billing, teams and more will live here.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
