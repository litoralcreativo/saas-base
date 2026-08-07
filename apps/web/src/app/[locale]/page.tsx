import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { BookOpen, Bot, CreditCard, Globe, Mail, PenSquare, ShieldCheck } from "lucide-react";
import { Link } from "@saas/i18n/navigation";
import { Badge } from "@saas/ui/badge";
import { Button } from "@saas/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@saas/ui/card";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { isFeatureEnabled } from "@/config/features";

type Props = {
  params: Promise<{ locale: string }>;
};

const featureIcons = {
  auth: ShieldCheck,
  billing: CreditCard,
  email: Mail,
  ai: Bot,
  blog: PenSquare,
  docs: BookOpen,
  i18n: Globe,
};

const featureKeys = ["auth", "billing", "email", "ai", "blog", "docs", "i18n"] as const;

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");
  const homeFeatures = featureKeys.filter((feature) => {
    if (feature === "blog" || feature === "docs") {
      return isFeatureEnabled(feature);
    }
    return true;
  });

  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="relative overflow-hidden border-b">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,var(--color-primary)_0%,transparent_60%)] opacity-10" />
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 py-24 text-center sm:px-6 lg:py-32">
            <Badge variant="secondary">{t("badge")}</Badge>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">
              {t("title")}
            </h1>
            <p className="text-muted-foreground max-w-2xl text-lg">{t("subtitle")}</p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/signup">{t("primaryCta")}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/#features">{t("secondaryCta")}</Link>
              </Button>
            </div>
          </div>
        </section>

        <section id="features" className="mx-auto w-full max-w-6xl px-4 py-24 sm:px-6">
          <div className="flex flex-col items-center gap-4 text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("featureTitle")}</h2>
            <p className="text-muted-foreground max-w-2xl">{t("featureSubtitle")}</p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {homeFeatures.map((feature) => {
              const Icon = featureIcons[feature];
              const featureTranslations = t.raw(`features.${feature}`) as {
                title: string;
                description: string;
              };

              return (
                <Card key={feature}>
                  <CardHeader>
                    <div className="bg-primary/10 flex size-10 items-center justify-center rounded-lg">
                      <Icon className="text-primary size-5" />
                    </div>
                    <CardTitle className="mt-4">{featureTranslations.title}</CardTitle>
                    <CardDescription>{featureTranslations.description}</CardDescription>
                  </CardHeader>
                  <CardContent />
                </Card>
              );
            })}
          </div>
        </section>

        <section className="bg-muted/40 border-t">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center gap-6 px-4 py-24 text-center sm:px-6">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("ctaTitle")}</h2>
            <p className="text-muted-foreground max-w-2xl">{t("ctaSubtitle")}</p>
            <Button asChild size="lg">
              <Link href="/signup">{t("primaryCta")}</Link>
            </Button>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
