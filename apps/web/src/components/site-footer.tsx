import { getTranslations } from "next-intl/server";
import { Link } from "@saas/i18n/navigation";
import { isFeatureEnabled } from "@/config/features";

export async function SiteFooter() {
  const t = await getTranslations("footer");
  const navigation = await getTranslations("navigation");

  const productLinks = [
    { label: navigation("features"), href: "/#features" },
    { label: navigation("pricing"), href: "/pricing" },
    isFeatureEnabled("news") && { label: navigation("news"), href: "/news" },
    isFeatureEnabled("docs") && { label: navigation("docs"), href: "/docs" },
  ].filter(Boolean) as Array<{ label: string; href: string }>;

  const groups = [
    {
      title: t("product"),
      links: productLinks,
    },
    {
      title: t("legal"),
      links: [
        { label: t("privacy"), href: "/privacy" },
        { label: t("terms"), href: "/terms" },
      ],
    },
  ];

  return (
    <footer className="border-t">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <Link href="/" className="flex items-center gap-2 font-semibold">
            <span className="bg-primary size-6 rounded-md" />
            <span>SaaS Base</span>
          </Link>
          <p className="text-muted-foreground mt-4 max-w-xs text-sm">{t("tagline")}</p>
        </div>

        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="text-sm font-medium">{group.title}</h3>
            <ul className="mt-4 space-y-2">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t">
        <div className="text-muted-foreground mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-sm sm:flex-row sm:px-6">
          <p>
            © {new Date().getFullYear()} SaaS Base. {t("rights")}
          </p>
        </div>
      </div>
    </footer>
  );
}
