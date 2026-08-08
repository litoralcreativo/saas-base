"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { toast } from "@saas/ui/sonner";
import { Button } from "@saas/ui/button";
import { Input } from "@saas/ui/input";
import { Label } from "@saas/ui/label";

export function ChangePasswordForm() {
  const t = useTranslations("settings");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const change = async (event: FormEvent) => {
    event.preventDefault();

    if (newPassword !== confirmPassword) {
      toast.error(t("passwordMismatch"));
      return;
    }

    setBusy(true);
    const res = await fetch("/api/settings/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    setBusy(false);

    if (!res.ok) {
      toast.error(t("passwordError"));
      return;
    }

    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast.success(t("passwordChanged"));
  };

  return (
    <form onSubmit={change} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="settings-current-password">{t("currentPassword")}</Label>
        <Input
          id="settings-current-password"
          type="password"
          value={currentPassword}
          required
          autoComplete="current-password"
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="settings-new-password">{t("newPassword")}</Label>
        <Input
          id="settings-new-password"
          type="password"
          value={newPassword}
          minLength={8}
          required
          autoComplete="new-password"
          onChange={(event) => setNewPassword(event.target.value)}
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="settings-confirm-password">{t("confirmPassword")}</Label>
        <Input
          id="settings-confirm-password"
          type="password"
          value={confirmPassword}
          minLength={8}
          required
          autoComplete="new-password"
          onChange={(event) => setConfirmPassword(event.target.value)}
        />
      </div>

      <Button type="submit" disabled={busy} className="w-fit">
        {t("changePassword")}
      </Button>
    </form>
  );
}
