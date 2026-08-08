import type { Metadata } from "next";
import { Suspense } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link, redirect } from "@saas/i18n/navigation";
import { getSession } from "@saas/auth/server";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@saas/ui/card";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getSocialProviders } from "@/lib/auth-providers";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("loginTitle") };
}

export default async function SignInPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  const socialProviders = getSocialProviders();

  const session = await getSession();
  if (session?.user) {
    redirect({
      href: session.user.onboardingCompleted ? "/dashboard" : "/onboarding",
      locale,
    });
  }

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>{t("loginTitle")}</CardTitle>
          <CardDescription>{t("welcomeBack")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={
              <div className="grid gap-4">
                <div className="bg-muted h-10 w-full animate-pulse rounded-md" />
                <div className="bg-muted h-10 w-full animate-pulse rounded-md" />
                <div className="bg-muted h-10 w-full animate-pulse rounded-md" />
              </div>
            }
          >
            <SignInForm socialProviders={socialProviders} />
          </Suspense>
          <p className="text-muted-foreground mt-6 text-center text-sm">
            {t("noAccount")}{" "}
            <Link href="/signup" className="font-medium underline-offset-4 hover:underline">
              {t("signUp")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
