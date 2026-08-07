import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { Link } from "@saas/i18n/navigation";
import { Badge } from "@saas/ui/badge";
import { Button } from "@saas/ui/button";
import { requireFeature, isFeatureEnabled } from "@/config/features";
import { getNewsPost, getNewsPosts } from "@/lib/content/news";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export const dynamicParams = false;

export async function generateStaticParams({ params }: { params: { locale: string } }) {
  const { locale } = params;
  if (!isFeatureEnabled("news")) return [];
  const posts = await getNewsPosts(locale);
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const post = await getNewsPost(locale, slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.excerpt ?? post.description,
  };
}

export default async function NewsPostPage({ params }: Props) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  requireFeature("news");
  const t = await getTranslations("news");

  const post = await getNewsPost(locale, slug);
  if (!post) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
      <Button asChild variant="ghost" className="-ml-3 mb-8">
        <Link href="/news">← {t("back")}</Link>
      </Button>

      <article>
        <header className="mb-8">
          <div className="flex items-center gap-3">
            <p className="text-muted-foreground text-sm">
              {new Date(post.date).toLocaleDateString(locale, {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </p>
            {post.category && <Badge variant="secondary">{post.category}</Badge>}
          </div>
          <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{post.title}</h1>
        </header>

        <div className="prose prose-neutral dark:prose-invert max-w-none">{post.content}</div>
      </article>
    </div>
  );
}
