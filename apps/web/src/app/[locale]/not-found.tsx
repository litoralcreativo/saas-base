import { useTranslations } from "next-intl";
import { Link } from "@saas/i18n/navigation";
import { Button } from "@saas/ui/button";

export default function NotFoundPage() {
  const t = useTranslations("common");

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-4 text-center">
      <h1 className="text-6xl font-bold">404</h1>
      <p className="text-muted-foreground">{t("notFound")}</p>
      <Button asChild>
        <Link href="/">{t("back")}</Link>
      </Button>
    </div>
  );
}
