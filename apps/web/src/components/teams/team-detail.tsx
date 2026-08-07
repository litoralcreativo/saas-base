"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { useRouter, Link } from "@saas/i18n";
import { Trash2, UserMinus } from "lucide-react";
import { Button } from "@saas/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@saas/ui/card";
import { Input } from "@saas/ui/input";
import { Label } from "@saas/ui/label";

type Organization = { id: string; name: string; slug: string };
type Member = {
  id: string;
  userId: string;
  role: "owner" | "admin" | "member";
  user: { name: string; email: string; image?: string | null };
};
type Invitation = { id: string; email: string; role: string; status: string };

type Props = { organizationId: string; currentUserId: string };

const roles = ["member", "admin"] as const;

export function TeamDetail({ organizationId, currentUserId }: Props) {
  const t = useTranslations("organizations");
  const router = useRouter();
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<(typeof roles)[number]>("member");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    const res = await fetch(`/api/organizations/${organizationId}`, { cache: "no-store" });
    if (!res.ok) throw new Error();
    const data = (await res.json()) as {
      organization: Organization;
      members: Member[];
      invitations: Invitation[];
    };
    setOrganization(data.organization);
    setName(data.organization.name);
    setMembers(data.members);
    setInvitations(data.invitations.filter((invitation) => invitation.status === "pending"));
  };

  useEffect(() => {
    void load().catch(() => setError(t("error")));
  }, [organizationId, t]);

  const currentMember = members.find((member) => member.userId === currentUserId);
  const canManage = currentMember?.role === "owner" || currentMember?.role === "admin";
  const isOwner = currentMember?.role === "owner";

  const request = async (url: string, init: RequestInit) => {
    setBusy(true);
    setError("");
    const res = await fetch(url, init);
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? t("error"));
      return false;
    }
    return true;
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (
      await request(`/api/organizations/${organizationId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      })
    )
      await load();
  };

  const invite = async (event: FormEvent) => {
    event.preventDefault();
    if (
      await request(`/api/organizations/${organizationId}/invite`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      })
    ) {
      setEmail("");
      await load();
    }
  };

  const updateRole = async (memberId: string, nextRole: string) => {
    if (
      await request(`/api/organizations/${organizationId}/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      })
    )
      await load();
  };

  const remove = async (memberId: string) => {
    if (
      await request(`/api/organizations/${organizationId}/members/${memberId}`, {
        method: "DELETE",
      })
    ) {
      await load();
    }
  };

  const cancelInvitation = async (invitationId: string) => {
    if (await request(`/api/organizations/invitations/${invitationId}`, { method: "DELETE" })) {
      await load();
    }
  };

  const leave = async () => {
    if (await request(`/api/organizations/${organizationId}/leave`, { method: "POST" })) {
      router.push("/dashboard/teams");
      router.refresh();
    }
  };

  const removeOrganization = async () => {
    if (await request(`/api/organizations/${organizationId}`, { method: "DELETE" })) {
      router.push("/dashboard/teams");
      router.refresh();
    }
  };

  if (!organization && !error) {
    return <p className="text-muted-foreground text-sm">{t("loading")}</p>;
  }

  if (!organization) {
    return <p className="text-destructive text-sm">{error}</p>;
  }

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Button asChild variant="ghost" size="sm" className="-ml-3">
            <Link href="/dashboard/teams">{t("back")}</Link>
          </Button>
          <h2 className="text-2xl font-bold tracking-tight">{organization.name}</h2>
          <p className="text-muted-foreground text-sm">{organization.slug}</p>
        </div>
      </div>

      {error && <p className="text-destructive text-sm">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("members")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {members.map((member) => (
              <div key={member.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{member.user.name}</p>
                  <p className="text-muted-foreground truncate text-xs">{member.user.email}</p>
                </div>
                {canManage && member.role !== "owner" ? (
                  <select
                    className="border-input bg-background h-8 rounded-md border px-2 text-xs"
                    value={member.role}
                    disabled={busy}
                    onChange={(event) => void updateRole(member.id, event.target.value)}
                  >
                    {roles.map((value) => (
                      <option key={value} value={value}>
                        {t(value)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-muted-foreground text-xs">{t(member.role)}</span>
                )}
                {canManage && member.userId !== currentUserId && member.role !== "owner" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t("remove")}
                    disabled={busy}
                    onClick={() => void remove(member.id)}
                  >
                    <UserMinus className="size-4" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t("invitations")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {canManage && (
              <form className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2" onSubmit={invite}>
                <Input
                  type="email"
                  placeholder={t("inviteEmail")}
                  value={email}
                  required
                  onChange={(event) => setEmail(event.target.value)}
                />
                <select
                  className="border-input bg-background rounded-md border px-2 text-sm"
                  value={role}
                  onChange={(event) => setRole(event.target.value as (typeof roles)[number])}
                >
                  {roles.map((value) => (
                    <option key={value} value={value}>
                      {t(value)}
                    </option>
                  ))}
                </select>
                <Button type="submit" disabled={busy}>
                  {t("invite")}
                </Button>
              </form>
            )}
            {invitations.length === 0 ? (
              <p className="text-muted-foreground text-sm">{t("noInvitations")}</p>
            ) : (
              invitations.map((invitation) => (
                <div
                  key={invitation.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="truncate">{invitation.email}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-xs">{t(invitation.role)}</span>
                    {canManage && (
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={busy}
                        onClick={() => void cancelInvitation(invitation.id)}
                      >
                        {t("cancelInvitation")}
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">{t("settings")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_auto]">
            <form className="grid gap-2" onSubmit={save}>
              <Label htmlFor="team-name">{t("name")}</Label>
              <div className="flex gap-2">
                <Input
                  id="team-name"
                  value={name}
                  disabled={!canManage || busy}
                  onChange={(event) => setName(event.target.value)}
                />
                <Button type="submit" disabled={!canManage || busy}>
                  {t("save")}
                </Button>
              </div>
            </form>
            <div className="flex items-end gap-2">
              {isOwner ? (
                <Button
                  variant="destructive"
                  disabled={busy}
                  onClick={() => void removeOrganization()}
                >
                  <Trash2 className="size-4" />
                  {t("delete")}
                </Button>
              ) : (
                <Button variant="outline" disabled={busy} onClick={() => void leave()}>
                  {t("leave")}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
