import { getTranslations } from "next-intl/server";
import { Link } from "@saas/i18n/navigation";
import { getCurrentUser } from "@saas/auth/server";
import { Button } from "@saas/ui/button";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeToggle } from "@/components/theme-toggle";
import { NotificationBell } from "@/components/notifications/notification-bell";
import { isFeatureEnabled } from "@/config/features";

export async function SiteHeader() {
  const t = await getTranslations("navigation");
  const user = await getCurrentUser();
  const notificationsEnabled = isFeatureEnabled("notifications");

  const links = [
    { href: "/#features", label: t("features") },
    { href: "/pricing", label: t("pricing") },
    isFeatureEnabled("news") && { href: "/news", label: t("news") },
    isFeatureEnabled("docs") && { href: "/docs", label: t("docs") },
  ].filter(Boolean) as Array<{ href: string; label: string }>;

  return (
    <header className="bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-0 z-40 w-full border-b backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="bg-primary size-6 rounded-md" />
          <span>SaaS Base</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:bg-accent hover:text-foreground rounded-md px-3 py-2 text-sm transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <LanguageSwitcher />
          {notificationsEnabled && user && <NotificationBell />}
          <Button asChild variant="ghost" className="hidden sm:inline-flex">
            <Link href="/login">{t("login")}</Link>
          </Button>
          <Button asChild>
            <Link href="/signup">{t("signup")}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
