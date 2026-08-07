import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getSessionCookie } from "@saas/auth/cookies";
import { routing } from "@saas/i18n/routing";
import i18nMiddleware from "@saas/i18n/middleware";

const protectedPrefixes = ["/dashboard", "/settings", "/admin"];
const authPrefixes = ["/login", "/signup"];

function stripLocale(pathname: string): string {
  for (const locale of routing.locales) {
    if (pathname === `/${locale}`) return "/";
    if (pathname.startsWith(`/${locale}/`)) return pathname.slice(locale.length + 1);
  }
  return pathname;
}

export default async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/api") || pathname.startsWith("/_next") || pathname.includes(".")) {
    return i18nMiddleware(request);
  }

  const stripped = stripLocale(pathname);
  const hasSession = Boolean(getSessionCookie(request));
  const localePath = pathname.startsWith("/es") ? "/es" : "";

  const isProtected = protectedPrefixes.some(
    (prefix) => stripped === prefix || stripped.startsWith(`${prefix}/`),
  );
  const isAuthPage = authPrefixes.some(
    (prefix) => stripped === prefix || stripped.startsWith(`${prefix}/`),
  );

  if (isProtected && !hasSession) {
    const url = new URL(`${localePath}/login`, request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (isAuthPage && hasSession) {
    return NextResponse.redirect(new URL(`${localePath}/dashboard`, request.url));
  }

  return i18nMiddleware(request);
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};
