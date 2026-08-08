import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@saas/i18n/navigation";
import { requireUser } from "@saas/auth/server";
import { OrganizationSwitcher } from "@/components/teams/organization-switcher";
import { isFeatureEnabled } from "@/config/features";

type Props = {
  children: React.ReactNode;
};

export default async function DashboardLayout({ children }: Props) {
  const t = await getTranslations("navigation");
  const session = await requireUser();

  if (!session.user.onboardingCompleted) {
    redirect("/onboarding");
  }

  const tabs = [
    { href: "/dashboard", label: t("dashboard") },
    { href: "/dashboard/chat", label: t("chat") },
    { href: "/dashboard/billing", label: t("billing") },
    isFeatureEnabled("notifications") && {
      href: "/dashboard/notifications",
      label: t("notifications"),
    },
    isFeatureEnabled("organizations") && { href: "/dashboard/teams", label: t("teams") },
    { href: "/dashboard/settings", label: t("settings") },
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  return (
    <div className="bg-muted/40 min-h-screen">
      <div className="border-b">
        <div className="mx-auto flex h-12 w-full max-w-6xl items-center gap-1 px-4 sm:px-6">
          {tabs.map((tab) => (
            <Link
              key={tab.href}
              href={tab.href}
              className="text-muted-foreground hover:text-foreground rounded-md px-3 py-1.5 text-sm font-medium transition-colors"
            >
              {tab.label}
            </Link>
          ))}
          {isFeatureEnabled("organizations") && <OrganizationSwitcher />}
        </div>
      </div>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
