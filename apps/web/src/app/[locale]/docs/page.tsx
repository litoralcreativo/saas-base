import { redirect } from "@saas/i18n/navigation";
import { getDocsGroups } from "@/lib/content/docs";

type Props = {
  params: Promise<{ locale: string }>;
};

export default async function DocsIndexPage({ params }: Props) {
  const { locale } = await params;
  const groups = await getDocsGroups(locale);
  const firstPage = groups[0]?.pages[0];

  if (!firstPage) {
    redirect({ href: "/", locale });
    return;
  }

  redirect({ href: `/docs/${firstPage.slug}`, locale });
}
