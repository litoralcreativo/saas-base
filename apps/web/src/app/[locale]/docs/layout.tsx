import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { requireFeature } from "@/config/features";
import { getDocsGroups } from "@/lib/content/docs";
import { DocsSidebar, DocsSidebarSheet } from "@/components/docs/docs-sidebar";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export default async function DocsLayout({ children, params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  requireFeature("docs");
  const t = await getTranslations("docs");

  const groups = (await getDocsGroups(locale)).map((group) => ({
    group: group.group,
    items: group.pages.map((page) => ({ slug: page.slug, title: page.title })),
  }));

  return (
    <div className="mx-auto flex w-full max-w-6xl gap-10 px-4 py-10 sm:px-6">
      <aside className="hidden w-56 shrink-0 lg:block">
        <div className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto">
          <DocsSidebar groups={groups} />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <DocsSidebarSheet groups={groups} title={t("title")} />
        </div>
        {children}
      </div>
    </div>
  );
}
