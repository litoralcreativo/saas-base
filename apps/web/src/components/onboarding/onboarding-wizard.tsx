"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@saas/i18n";
import { Alert, AlertDescription } from "@saas/ui/alert";
import { Button } from "@saas/ui/button";
import { Input } from "@saas/ui/input";
import { Label } from "@saas/ui/label";

type Props = {
  initialName: string;
  initialEmail: string;
  initialImage?: string;
};

export function OnboardingWizard({ initialName, initialEmail, initialImage }: Props) {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName);
  const [image, setImage] = useState(initialImage ?? "");
  const [organizationName, setOrganizationName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const finish = async (createTeam: boolean) => {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/onboarding/complete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        image: image || undefined,
        organizationName: createTeam ? organizationName : undefined,
      }),
    });
    setBusy(false);

    if (!res.ok) {
      const data = (await res.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t("error"));
      return;
    }

    router.push("/dashboard");
    router.refresh();
  };

  const handleNext = (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!name.trim()) {
      setError(t("error"));
      return;
    }
    setStep(1);
  };

  return (
    <div className="grid gap-6">
      <div className="text-muted-foreground text-sm">
        {t("stepProfile")} · {t("stepTeam")}
      </div>

      {step === 0 ? (
        <form onSubmit={handleNext} className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-2">
            <Label htmlFor="onboarding-name">{t("name")}</Label>
            <Input
              id="onboarding-name"
              value={name}
              required
              onChange={(event) => setName(event.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="onboarding-email">{t("email")}</Label>
            <Input id="onboarding-email" value={initialEmail} disabled />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="onboarding-image">{t("image")}</Label>
            <Input
              id="onboarding-image"
              type="url"
              value={image}
              onChange={(event) => setImage(event.target.value)}
            />
            <p className="text-muted-foreground text-xs">{t("imageHint")}</p>
          </div>

          <Button type="submit" disabled={busy}>
            {t("finish")} →
          </Button>
        </form>
      ) : (
        <div className="grid gap-4">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-2">
            <Label htmlFor="onboarding-organization">{t("organizationName")}</Label>
            <Input
              id="onboarding-organization"
              value={organizationName}
              onChange={(event) => setOrganizationName(event.target.value)}
            />
            <p className="text-muted-foreground text-xs">{t("organizationNameHint")}</p>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" disabled={busy} onClick={() => setStep(0)}>
              ← {t("back")}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void finish(false)}
            >
              {t("skipTeam")}
            </Button>
          </div>
          <Button type="button" disabled={busy} onClick={() => void finish(true)}>
            {busy ? t("saving") : t("createTeam")}
          </Button>
        </div>
      )}
    </div>
  );
}
