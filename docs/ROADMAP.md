# Roadmap

Build order of the saas-base template. Each phase is an isolated, shippable unit.

Legend: ✅ done · 🔨 in progress · ⏳ pending

| #   | Phase                                                                                                                                                                            | Status |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | **Monorepo scaffold** — pnpm workspaces, Turborepo, shared ESLint/Prettier/TS configs, husky + lint-staged, CI, `@saas/utils`                                                    | ✅     |
| 2   | **Web app base** — Next.js 15 app (App Router, `src/`), `@saas/ui` (shadcn/ui + design tokens), i18n (next-intl, EN default + ES), landing/home page, theme + language switchers | ✅     |
| 3   | **Database** — `@saas/db` with Prisma schema (auth, organizations, billing, notifications), client singleton, seed, `.env.example`                                               | ✅     |
| 4   | **Auth** — Better Auth (email+password, 2FA, OAuth, orgs client), middleware guards, login/signup pages, protected dashboard                                                     | ✅     |
| 5   | **Billing** — Stripe subscriptions: plans, checkout, customer portal, webhooks, pricing page, billing tab in dashboard                                                           | ✅     |
| 6   | **Email** — `@saas/email` with react-email + Resend (welcome, verification, reset password, invoice templates) + sending helper                                                  | ✅     |
| 7   | **AI** — `@saas/ai` with Vercel AI SDK (provider-agnostic helper + streaming chat example)                                                                                       | ✅     |
| 8   | **Content foundation** — MDX news + optional public docs (in-repo, localized with EN fallback, feature-flagged via `apps/web/src/config/features.ts`)                            | 🔨     |
| 9   | **Notifications** — notification model + in-app polling + email digests via preferences                                                                                          | ⏳     |
| 10  | **Organizations** — multi-tenancy on the Better Auth org model, team management UI                                                                                               | ⏳     |
| 11  | **Dashboard & product features** — usage limits by plan, onboarding, settings pages                                                                                              | ⏳     |
| 12  | **Scaffolding CLI** — `pnpm scaffold` to clone/rename the template into a new product                                                                                            | ⏳     |
| 13  | **Deploy & release** — Vercel config, CI polish, docs, first tagged release                                                                                                      | ⏳     |

## Current focus

**Phase 8 — Content foundation.** MDX content in-repo (`apps/web/content/<locale>/`), a localized news section (product updates/announcements: index + post pages), and an optional public docs section (grouped sidebar, catch-all routes) toggled by feature flags. Content resolves with an English fallback when a locale lacks a page.
