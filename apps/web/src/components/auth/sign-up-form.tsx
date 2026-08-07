"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Github } from "lucide-react";
import { authClient } from "@saas/auth/client";
import { useRouter } from "@saas/i18n";
import { Alert, AlertDescription } from "@saas/ui/alert";
import { Button } from "@saas/ui/button";
import { Input } from "@saas/ui/input";
import { Label } from "@saas/ui/label";
import { Separator } from "@saas/ui/separator";
import type { SocialProvider } from "@/lib/auth-providers";

type Props = {
  socialProviders: SocialProvider[];
};

export function SignUpForm({ socialProviders }: Props) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const formData = new FormData(event.currentTarget);
    const { error: authError } = await authClient.signUp.email({
      name: String(formData.get("name") ?? ""),
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    });

    if (authError) {
      setError(authError.message ?? t("error"));
      setLoading(false);
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="grid gap-4">
      {socialProviders.length > 0 && (
        <>
          <div className="grid gap-2">
            {socialProviders.map((provider) => (
              <Button
                key={provider}
                type="button"
                variant="outline"
                onClick={() =>
                  authClient.signIn.social({
                    provider,
                    callbackURL: "/dashboard",
                  })
                }
              >
                {provider === "github" && <Github className="size-4" />}
                {t(`continueWith${provider === "github" ? "Github" : "Google"}`)}
              </Button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-muted-foreground text-xs">{t("orContinueWith")}</span>
            <Separator className="flex-1" />
          </div>
        </>
      )}

      <form onSubmit={handleSubmit} className="grid gap-4">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <div className="grid gap-2">
          <Label htmlFor="name">{t("name")}</Label>
          <Input id="name" name="name" type="text" autoComplete="name" required />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="email">{t("email")}</Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="password">{t("password")}</Label>
          <Input
            id="password"
            name="password"
            type="password"
            minLength={8}
            autoComplete="new-password"
            required
          />
          <p className="text-muted-foreground text-xs">{t("passwordMin")}</p>
        </div>

        <Button type="submit" disabled={loading}>
          {loading ? t("signUpLoading") : t("signUp")}
        </Button>
      </form>
    </div>
  );
}
