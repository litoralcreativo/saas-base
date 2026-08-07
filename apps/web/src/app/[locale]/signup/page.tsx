import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@saas/i18n/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@saas/ui/card";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { getSocialProviders } from "@/lib/auth-providers";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("signupTitle") };
}

export default async function SignUpPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  const socialProviders = getSocialProviders();

  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle>{t("signupTitle")}</CardTitle>
          <CardDescription>{t("signupSubtitle")}</CardDescription>
        </CardHeader>
        <CardContent>
          <SignUpForm socialProviders={socialProviders} />
          <p className="text-muted-foreground mt-6 text-center text-sm">
            {t("haveAccount")}{" "}
            <Link href="/login" className="font-medium underline-offset-4 hover:underline">
              {t("signIn")}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
