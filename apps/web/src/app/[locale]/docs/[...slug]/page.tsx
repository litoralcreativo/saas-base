import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@saas/i18n/navigation";
import { Separator } from "@saas/ui/separator";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@saas/ui/breadcrumb";
import { getDoc, getDocs } from "@/lib/content/docs";
import { isFeatureEnabled } from "@/config/features";

type Props = {
  params: Promise<{ locale: string; slug: string[] }>;
};

export const dynamicParams = false;

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!isFeatureEnabled("docs")) return [];
  const docs = await getDocs(locale);
  return docs.map((doc) => ({ slug: doc.slug.split("/") }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const doc = await getDoc(locale, slug.join("/"));
  if (!doc) return {};
  return {
    title: doc.title,
    description: doc.description,
  };
}

export default async function DocPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const slugPath = slug.join("/");
  const [doc, allDocs] = await Promise.all([getDoc(locale, slugPath), getDocs(locale)]);

  if (!doc) {
    notFound();
  }

  const currentIndex = allDocs.findIndex((page) => page.slug === slugPath);
  const previous = currentIndex > 0 ? allDocs[currentIndex - 1] : undefined;
  const next =
    currentIndex >= 0 && currentIndex < allDocs.length - 1 ? allDocs[currentIndex + 1] : undefined;

  return (
    <article className="min-w-0">
      <Breadcrumb className="mb-6">
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link href="/docs">Docs</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>{doc.group}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div className="prose prose-neutral dark:prose-invert max-w-none">{doc.content}</div>

      {(previous || next) && (
        <div className="mt-12">
          <Separator className="mb-6" />
          <div className="flex items-center justify-between gap-4">
            {previous ? (
              <Link href={`/docs/${previous.slug}`} className="group min-w-0">
                <p className="text-muted-foreground text-xs uppercase tracking-wider">← Previous</p>
                <p className="group-hover:text-foreground text-foreground truncate text-sm font-medium transition-colors">
                  {previous.title}
                </p>
              </Link>
            ) : (
              <span />
            )}
            {next ? (
              <Link href={`/docs/${next.slug}`} className="group min-w-0 text-right">
                <p className="text-muted-foreground text-xs uppercase tracking-wider">Next →</p>
                <p className="group-hover:text-foreground text-foreground truncate text-sm font-medium transition-colors">
                  {next.title}
                </p>
              </Link>
            ) : (
              <span />
            )}
          </div>
        </div>
      )}
    </article>
  );
}
