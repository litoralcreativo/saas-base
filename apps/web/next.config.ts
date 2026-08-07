import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: ["@saas/ui", "@saas/i18n", "@saas/utils"],
};

export default withNextIntl(nextConfig);
