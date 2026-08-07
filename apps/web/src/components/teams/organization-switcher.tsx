"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@saas/i18n";
import { Building2 } from "lucide-react";
import { Button } from "@saas/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@saas/ui/dropdown-menu";

type Organization = { id: string; name: string };

export function OrganizationSwitcher() {
  const t = useTranslations("organizations");
  const router = useRouter();
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/organizations")
      .then(async (res) =>
        res.ok
          ? (res.json() as Promise<{
              organizations: Organization[];
              activeOrganizationId: string | null;
            }>)
          : null,
      )
      .then((data) => {
        if (data) {
          setOrganizations(data.organizations);
          setActiveId(data.activeOrganizationId);
        }
      });
  }, []);

  if (organizations.length === 0) return null;

  const active = organizations.find((organization) => organization.id === activeId);

  const setActive = async (organizationId: string) => {
    const res = await fetch(`/api/organizations/${organizationId}/set-active`, { method: "POST" });
    if (res.ok) {
      setActiveId(organizationId);
      router.refresh();
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="ml-auto max-w-44 gap-2">
          <Building2 className="size-4 shrink-0" />
          <span className="truncate">{active?.name ?? t("switch")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{t("switch")}</DropdownMenuLabel>
        {organizations.map((organization) => (
          <DropdownMenuItem key={organization.id} onSelect={() => void setActive(organization.id)}>
            {organization.name}
            {organization.id === activeId && <span className="ml-auto">✓</span>}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
