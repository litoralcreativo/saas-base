"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter, Link } from "@saas/i18n";
import { Building2, Check, X } from "lucide-react";
import { Button } from "@saas/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@saas/ui/card";
import { Input } from "@saas/ui/input";
import { Label } from "@saas/ui/label";

type Organization = { id: string; name: string; slug: string };
type Invitation = { id: string; organizationId: string; role: string; organizationName?: string };

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function TeamsManager() {
  const t = useTranslations("organizations");
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const res = await fetch("/api/organizations", { cache: "no-store" });
    if (!res.ok) throw new Error();
    const data = (await res.json()) as {
      organizations: Organization[];
      invitations: Invitation[];
      activeOrganizationId: string | null;
    };
    setOrganizations(data.organizations);
    setInvitations(data.invitations);
    setActiveId(data.activeOrganizationId);
  };

  useEffect(() => {
    void load().catch(() => setError(t("error")));
  }, [t]);

  const create = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/organizations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, slug }),
    });
    setBusy(false);
    if (!res.ok) {
      setError(((await res.json()) as { error?: string }).error ?? t("error"));
      return;
    }
    setName("");
    setSlug("");
    await load();
    router.refresh();
  };

  const setActive = async (organizationId: string) => {
    setBusy(true);
    const res = await fetch(`/api/organizations/${organizationId}/set-active`, { method: "POST" });
    setBusy(false);
    if (res.ok) {
      setActiveId(organizationId);
      router.refresh();
    }
  };

  const respond = async (invitationId: string, action: "accept" | "reject") => {
    setBusy(true);
    const res = await fetch(`/api/organizations/invitations/${invitationId}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(false);
    if (res.ok) {
      await load();
      router.refresh();
    } else {
      setError(t("error"));
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="grid gap-3">
        {organizations.length === 0 ? (
          <Card>
            <CardContent className="text-muted-foreground flex h-28 items-center justify-center text-sm">
              {t("empty")}
            </CardContent>
          </Card>
        ) : (
          organizations.map((organization) => (
            <Card
              key={organization.id}
              className={organization.id === activeId ? "border-primary/50" : ""}
            >
              <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
                <div className="flex items-center gap-3">
                  <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-md">
                    <Building2 className="size-4" />
                  </span>
                  <div>
                    <p className="font-semibold">{organization.name}</p>
                    <p className="text-muted-foreground text-sm">{organization.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {organization.id === activeId ? (
                    <span className="text-primary text-sm font-medium">{t("active")}</span>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy}
                      onClick={() => void setActive(organization.id)}
                    >
                      {t("switch")}
                    </Button>
                  )}
                  <Button asChild size="sm">
                    <Link href={`/dashboard/teams/${organization.id}`}>{t("open")}</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}

        {invitations.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("pendingInvitations")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {invitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span>{invitation.organizationName ?? invitation.organizationId}</span>
                  <div className="flex gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={t("accept")}
                      disabled={busy}
                      onClick={() => void respond(invitation.id, "accept")}
                    >
                      <Check className="size-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      aria-label={t("reject")}
                      disabled={busy}
                      onClick={() => void respond(invitation.id, "reject")}
                    >
                      <X className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>

      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="text-base">{t("create")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4" onSubmit={create}>
            <div className="grid gap-2">
              <Label htmlFor="organization-name">{t("name")}</Label>
              <Input
                id="organization-name"
                value={name}
                required
                onChange={(event) => {
                  setName(event.target.value);
                  if (!slug) setSlug(slugify(event.target.value));
                }}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="organization-slug">{t("slug")}</Label>
              <Input
                id="organization-slug"
                value={slug}
                required
                onChange={(event) => setSlug(slugify(event.target.value))}
              />
            </div>
            {error && <p className="text-destructive text-sm">{error}</p>}
            <Button type="submit" disabled={busy}>
              {t("create")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
