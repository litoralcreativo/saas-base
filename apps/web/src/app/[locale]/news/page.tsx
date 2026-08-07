import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";
import { Link } from "@saas/i18n/navigation";
import { Badge } from "@saas/ui/badge";
import { Card, CardDescription, CardHeader, CardTitle } from "@saas/ui/card";
import { requireFeature } from "@/config/features";
import { getNewsPosts } from "@/lib/content/news";

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "news" });
  return { title: t("title") };
}

export default async function NewsIndexPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  requireFeature("news");
  const t = await getTranslations("news");
  const posts = await getNewsPosts(locale);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{t("title")}</h1>
        <p className="text-muted-foreground max-w-2xl">{t("subtitle")}</p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((post) => (
          <Link key={post.slug} href={`/news/${post.slug}`}>
            <Card className="hover:border-primary/50 h-full transition-colors">
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-muted-foreground text-xs uppercase tracking-wider">
                    {new Date(post.date).toLocaleDateString(locale, {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                  {post.category && <Badge variant="secondary">{post.category}</Badge>}
                </div>
                <CardTitle>{post.title}</CardTitle>
                {post.excerpt && <CardDescription>{post.excerpt}</CardDescription>}
              </CardHeader>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
