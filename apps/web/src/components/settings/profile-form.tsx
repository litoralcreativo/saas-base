"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@saas/ui/sonner";
import { Button } from "@saas/ui/button";
import { Input } from "@saas/ui/input";
import { Label } from "@saas/ui/label";

type Props = {
  initialName: string;
  initialEmail: string;
  initialImage?: string;
};

export function ProfileForm({ initialName, initialEmail, initialImage }: Props) {
  const t = useTranslations("settings");
  const [name, setName] = useState(initialName);
  const [image, setImage] = useState(initialImage ?? "");
  const [busy, setBusy] = useState(false);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const res = await fetch("/api/settings/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, image: image || undefined }),
    });
    setBusy(false);

    if (!res.ok) {
      toast.error(t("profileError"));
      return;
    }
    toast.success(t("profileSaved"));
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="settings-name">{t("name")}</Label>
        <Input
          id="settings-name"
          value={name}
          required
          onChange={(event) => setName(event.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="settings-email">{t("email")}</Label>
        <Input id="settings-email" value={initialEmail} disabled />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="settings-image">{t("image")}</Label>
        <Input
          id="settings-image"
          type="url"
          value={image}
          onChange={(event) => setImage(event.target.value)}
        />
        <p className="text-muted-foreground text-xs">{t("imageHint")}</p>
      </div>

      <Button type="submit" disabled={busy} className="w-fit">
        {t("saveProfile")}
      </Button>
    </form>
  );
}
