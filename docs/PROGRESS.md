# Progress log

Detailed per-phase record of what was built, decisions taken, and gotchas found. Updated as phases are completed.

## Phase 1 — Monorepo scaffold ✅

- Initialized git repo and configured local git identity.
- pnpm workspace: `apps/*`, `packages/*`; root `pnpm-workspace.yaml`.
- Turborepo config (`turbo.json`) with `build`, `lint`, `typecheck`, `dev`, `clean` tasks.
- Shared configs as packages: `@saas/eslint-config` (flat), `@saas/prettier-config`, `@saas/tsconfig`.
- husky + lint-staged for pre-commit formatting/linting.
- GitHub Actions CI: quality (lint + typecheck) and build jobs.
- `@saas/utils` package (date/currency/formatters).
- Environment: Node v22.12.0, pnpm 10.34.5.
- **Pins (important)**: ESLint `^9` and TypeScript `^5` — v10 / v7 break `eslint-plugin-react` peer deps.

## Phase 2 — Web app base ✅

- `apps/web`: Next.js 15 App Router with `src/` dir, TypeScript.
- `@saas/ui`: 23 shadcn/ui components, design tokens in `packages/ui/src/styles/globals.css`.
- Workspace imports use subpath exports (`@saas/ui/button`) — avoids barrel import issues; `@saas/ui` package exports use wildcard patterns (`./components/*.tsx`, `./lib/*.ts`, `./hooks/*.ts`).
- `@saas/i18n`: next-intl routing (`locales: en, es`, `defaultLocale: en`, `localePrefix: "as-needed"`), navigation helpers, middleware, messages in `en.json` / `es.json`.
- Landing/home page with features grid, localized not-found page, theme toggle, language switcher, site header/footer.
- Verified: `/`, `/pricing`, `/es/pricing` → 200; `/en` → 307 → `/`; `/en/pricing` → 307 → `/pricing`.

## Phase 3 — Database ✅

- `@saas/db` with Prisma 6.19.3, schema at `packages/db/prisma/schema.prisma`.
- Models: Better Auth tables (`User`, `Session`, `Account`, `Verification` incl. `twoFactorSecret`, `backupCodes`), organizations (`Organization`, `Member`, `Invitation`), Stripe (`Customer`, `Subscription`), notifications (`Notification`, `NotificationPreference`). `@@map` to plural snake_case tables.
- Client singleton, `seed.ts`, `.env.example`. `prisma generate` works without `.env`.
- Root `postinstall` runs `pnpm --filter @saas/db run db:generate`.

## Phase 4 — Auth ✅

- `@saas/auth`: Better Auth 1.6.26 config, server helpers (`getSession`, `getCurrentUser`, `requireUser`), client (`authClient` with `inferAdditionalFields`, `twoFactor`, `organizationClient`), cookies re-export.
- Route handler `/api/auth/[...all]` in the app.
- `middleware.ts` combining i18n + auth guards: protected prefixes `/dashboard`, `/settings`, `/admin`; auth pages redirect if logged in; locale-aware redirects.
- Login/signup pages + forms (email+password + GitHub/Google social via `getSocialProviders`), sign-out button, protected dashboard placeholder.
- **Gotchas (Better Auth 1.6)**:
  - `emailAndPassword` is **not** a plugin — it's core config (`emailAndPassword.enabled`).
  - `getSessionCookieFromNextRequest` doesn't exist — re-export `getSessionCookie` from `better-auth/cookies`.
  - User `role` / `banned` must be declared via `user.additionalFields`.
- Dashboard page needs `export const dynamic = "force-dynamic"` (auth session makes SSG hang).
- Login page must wrap the `useSearchParams` user in `<Suspense>`.
- Build requires `BETTER_AUTH_SECRET` (build fails without it). CI passes inline env vars.
- Verified: `/dashboard` → 307 `/login?next=/dashboard`, `/es/dashboard` → 307 `/es/login?next=/es/dashboard`, `/api/auth/get-session` → 200 (null session).

## Phase 5 — Billing ✅

- `@saas/billing`: plans (free/pro/business with amounts + `STRIPE_PRICE_*` env ids), lazy Stripe client, checkout/portal/customer helpers, webhook handler (signature verification; `checkout.session.completed`, `customer.subscription.created/updated/deleted`).
- API routes: `POST /api/billing/checkout`, `POST /api/billing/portal`, `POST /api/stripe/webhook`.
- Pricing page (EN/ES) with monthly/yearly toggle; billing tab in dashboard with current plan, renewal date, portal button.
- Translations added: `pricing` and `billing` namespaces in `en.json`/`es.json`.
- **Gotchas fixed during the phase**:
  - **Stripe 18.5**: `current_period_start` / `current_period_end` live on the **`SubscriptionItem`**, not the top-level `Subscription` type. Read them from `subscription.items.data[0]`.
  - **Eager Stripe client broke the build**: constructing `new Stripe()` at module load throws without `STRIPE_SECRET_KEY`. Made the client lazy (`getStripe()`).
  - **Server actions from client components broke the Turbopack bundle**: a `"use server"` file imported by a client component caused `@saas/auth/server` (uses `next/headers`) to be bundled client-side → build error. Worked around by using API routes + `fetch` instead of server actions from clients.
  - **Middleware never ran in dev**: with a `src/` directory, Next.js 15 requires the middleware file at **`apps/web/src/middleware.ts`** (root-level `apps/web/middleware.ts` was compiled but never invoked). Verified: root location broken in dev, works in production; `src/` location works everywhere.
  - **Invalid root page**: `src/app/page.tsx` redirecting to `/en` had no root layout (webpack errors) and conflicted with `as-needed` routing. Removed it — next-intl middleware now serves `/` for the default locale.
  - **Turbopack dev warnings** about `@prisma/client` being external (pnpm hoisting): added `@prisma/client` to `apps/web` dependencies.
- Verified: `/pricing`, `/es/pricing` → 200; `/dashboard` anon → 307 `/login`; `/api/billing/checkout` anon → 307; `pnpm typecheck` / `lint` / `build` all green.

## Phase 6 — Email ✅

- `@saas/email`: react-email (`@react-email/components` 0.0.36, `@react-email/render` 1.4.0) + Resend 4.8.0.
- Templates in `packages/email/src/emails/`: shared `EmailLayout` (preview, header, cta button, footer) + `WelcomeEmail`, `VerificationEmail`, `ResetPasswordEmail`, `InvoiceEmail`; barrel re-exports them.
- `sendEmail` helper: lazy `getResend()` (never constructs the client at module load), renders via `render()` and sends through Resend. `EMAIL_FROM` env with `onboarding@yourdomain.com` default. `renderEmail()` helper also exported (renders a template to HTML string without sending).
- Wired into **auth** (`packages/auth/src/auth.ts`): `emailAndPassword.sendResetPassword` → `sendPasswordResetEmail`; `emailVerification.sendOnSignUp` (only when email verification is required) → `sendVerificationEmail`; `databaseHooks.user.create.after` → `sendWelcomeEmail`.
- Wired into **billing** (`packages/billing/src/webhooks.ts`): `handleInvoicePaid` formats amount with `Intl.NumberFormat` (currency from `invoice.currency.toUpperCase()`) and sends `InvoiceEmail`; added `case "invoice.paid"`.
- **Gotchas (React Email / pnpm)**:
  - `render()` from `@react-email/render` is **async** in v1.4 — must `await render(...)`.
  - Any package containing JSX must use a `.tsx` extension; the email barrel is `src/index.tsx`.
  - Consumers importing a JSX package need `"jsx": "react-jsx"` in their tsconfig (added to `@saas/auth` and `@saas/billing`).
  - **pnpm strict hoisting**: `apps/web` cannot `import "@react-email/render"` directly (not a direct dep). `@saas/email` added to `apps/web` deps; the test route used the package's `renderEmail()` instead of importing `@react-email/render` in the app.
  - `.next/types` can go stale after deleting a route — `pnpm typecheck` fails with TS2307 until `.next` is removed.
- Verified: temp route `/api/test-emails` rendered all 4 templates (≈3.5 kB each) → 200; route removed after validation. `pnpm typecheck` / `lint` / `build` all green.

## Phase 7 — AI ✅

- `@saas/ai`: Vercel AI SDK 7 (`ai` 7.0.56, `@ai-sdk/react` 4.0.59) + providers `@ai-sdk/openai` 4, `@ai-sdk/anthropic` 4, `@ai-sdk/openai-compatible` 3.
- `getModel()` provider-agnostic helper (`packages/ai/src/model.ts`): switches on `AI_PROVIDER` (`openai` | `openai-compatible` | `anthropic`), reads `AI_API_KEY`, `AI_MODEL` (default `gpt-4o-mini`), `AI_BASE_URL`.
- `streamChat()` (`packages/ai/src/server.ts`): wraps `streamText` + `convertToModelMessages` and returns a UI-message-stream `Response` (`createUIMessageStreamResponse` + `toUIMessageStream`).
- Web app: `POST /api/chat` route (auth-guarded with `requireUser`, `runtime = "nodejs"`, `maxDuration = 30`), chat page at `/dashboard/chat` with client `Chat` component (`useChat` from `@ai-sdk/react`, `DefaultChatTransport`, streaming text with Enter-to-send, stop button, error handling). `chat` namespace added to `en.json`/`es.json`.
- **Gotchas (AI SDK 7)**:
  - `streamText` uses **`instructions`** (the `system` param was renamed); `convertToModelMessages(messages)` is **async** (`await` it).
  - Client reads `message.parts` (not `message.content`); `useChat` renders parts of type `text`.
  - `@ai-sdk/openai`'s default model targets the **Responses API** — `compatibility: "compatible"` still returns a Responses stream. For OpenAI-compatible endpoints (Ollama, LM Studio, Groq, etc.) you must use **`@ai-sdk/openai-compatible`** (`createOpenAICompatible`); its `baseURL` is required.
  - `@ai-sdk/react` peer requires React **~19.1.2**: bumped web React to `19.1.2` and added `pnpm-workspace.yaml` `overrides` (react/react-dom `19.1.2`) to collapse the duplicated `next` installs that pnpm had created per peer-React version (caused `NextRequest` type mismatches in `middleware.ts`).
  - The UI-message stream response body is SSE `data:` lines — assert on `data: [DONE]` + `text-delta` parts when testing, not raw text.
- Verified end-to-end with a local mock OpenAI-compatible server (`createOpenAICompatible` → `/chat/completions` SSE): text deltas streamed and finished with `finishReason: "stop"`; a mock 500 produced an error stream. Runtime: `/dashboard/chat` anon → redirects to login; `POST /api/chat` anon → 307. `pnpm typecheck` / `lint` / `build` all green.

## Phase 8 — Content foundation (News + Docs) 🔨

- **Decision**: the "blog" module was renamed to **"news"** (product updates/announcements) per user preference — a neutral term that fits more SaaS products than the editorial "blog". Full rename: routes `/news`, flag `news`, `apps/web/content/<locale>/news/`, helper `news.ts`, i18n namespaces `news` + `navigation.news` + `home.features.news` (ES label "Novedades"). Sample content rewritten as short announcements (`announcing-ai-chat`, `pricing-update`, `v0.1-available`) with optional `category` frontmatter shown as a badge on cards/detail.
- `apps/web/src/config/features.ts`: central feature flags (`news`, `docs`, `notifications`) + `isFeatureEnabled()` + `requireFeature()` (server-side `notFound()` for whole-route gating). Gating is **visibility-only + route 404**, not security.
- Routes gate at render time (`requireFeature` in layouts/pages) **and** in `generateStaticParams` (empty array when disabled → no routes built, `dynamicParams = false` → 404).
- Verified gating: with `docs: false` → `/docs`, `/es/docs`, `/docs/...` → 404 and home/nav links hidden; with `news: true` → 200 + links present.
- Content lives in-repo at `apps/web/content/<locale>/{news,docs}/` (MDX). Helpers in `apps/web/src/lib/content/`:
  - `files.ts` — filesystem helpers, `contentRoot` from `process.cwd()`, per-file **EN fallback** (`defaultContentLocale`), `resolveLocale()`.
  - `mdx.tsx` — shared `mdxComponents` (internal links via `Link`, external open in new tab), `mdxOptions` (GFM), `MdxContent` (`MDXRemote` RSC).
  - `docs.tsx` — frontmatter (`title`, `description`, `group`, `order`), `getDocs()`, `getDocsGroups()` (grouped sidebar), `getDoc()` (renders via `evaluate`).
  - `news.ts` — frontmatter (`title`, `date`, `excerpt`, optional `category`), `getNewsPosts()` (date desc), `getNewsPost()`.
- Routes (public, `dynamicParams = false`, `generateStaticParams`):
  - `/[locale]/docs` → redirects to first doc; `/[locale]/docs/[...slug]` with grouped `DocsSidebar` (sticky desktop, `Sheet` on mobile), breadcrumb, prev/next pagination.
  - `/[locale]/news` (cards with date + category badge) and `/[locale]/news/[slug]`.
- `docs` + `news` i18n namespaces added to `en.json`/`es.json`; `navigation.docs`/`navigation.news`; `home.features.docs`/`home.features.news`.
- Navigation gating: `site-header.tsx`, `site-footer.tsx` hide links when flag off; home features grid filters by flag.
- Stack: `next-mdx-remote-client@^2.1.0` (2.1.11), `remark-gfm@^4.0.0`, `@tailwindcss/typography@^0.5.0` (dev), `@types/mdx`, `server-only`.
- **Gotchas (MDX / Tailwind v4 / next-intl)**:
  - Tailwind v4 is CSS-first: `@plugin "@tailwindcss/typography";` must be added to `globals.css` (after the `@saas/ui/styles.css` import) for `prose` to work — no `tailwind.config` entry.
  - Turbopack only accepts remark/rehype plugins with **serializable options** — shiki-style non-serializable options are rejected; code blocks use plain `prose` styling.
  - `getFrontmatter` / `evaluate` generic constraint is `Record<string, unknown>` — frontmatter types must be `type X = {...} & Record<string, unknown>` (a plain `interface` fails the constraint).
  - `next-intl` v4 `redirect` (and `Link` hrefs) are **objects** `{ href, locale, forcePrefix? }`, not bare strings; `redirect()` returns `never` but add an explicit `return` after it so TS narrows optional access.
  - `mdx/types` requires `@types/mdx` as a devDependency of `apps/web`.
  - **Dots in slugs break unprefixed (default-locale) URLs**: with `localePrefix: "as-needed"`, a static segment containing a dot (e.g. `v0.1-available`) 404s on `/news/v0.1-available` while `/en/news/v0.1-available` works — the internal locale rewrite mishandles dotted segments. Avoid dots in slugs (`v0-1-available`).
- Verified: `pnpm typecheck` / `lint` green; `pnpm build` + runtime smoke: `/news`, `/es/news`, `/news/[slug]` → 200; `/blog` (old path) → 404; ES nav shows "Novedades"; home links to `/news`.

## Phase 9 — Notifications ✅

- **Decisions (user survey)**: in-app notifications bell in the **global header** (logged-in only, flag-gated); **helper + cron route** for the daily email digest (no external scheduler dependency); **yes** to minimal dashboard nav tabs.
- `@saas/notifications` package (`packages/notifications/`): types (`NOTIFICATION_TYPES = ["billing", "team", "system"]`), `createNotification` (respects the user's `inApp` preference per type — skips creation when disabled), `getNotifications` (desc), `getUnreadCount`, `markNotificationsRead(userId, ids?)` (all unread when `ids` omitted), `getNotificationPreferences`/`updateNotificationPreference` (upsert on `userId_type`; defaults `inApp: true`, `email: true`), and `DigestEmail` (react-email template reusing `EmailLayout` from `@saas/email`).
- Digest senders (`packages/notifications/src/digest.tsx`, JSX → `.tsx`): `sendNotificationDigest(userId)` gathers today's unread notifications, filters out types the user disabled by email, sends one digest; `sendDigestsForAll()` fans out to every user with today's unread items (per-user try/catch). `server-only` + lazy/real Prisma only.
- Prisma models `Notification` + `NotificationPreference` already existed (Phase 3) — no migration needed.
- API routes (`requireUser` from `@saas/auth/server`):
  - `GET /api/notifications` (optional `limit`), `GET /api/notifications/unread-count`, `POST /api/notifications/read` (`{ ids? }`), `POST /api/notifications/preferences` (`{ type, inApp?, email? }`, validates type against `NOTIFICATION_TYPES`).
  - `GET /api/cron/notifications-digest` — guarded by `x-cron-secret` header === `CRON_SECRET` env (added to `apps/web/.env.example`); calls `sendDigestsForAll()`.
- Billing integration (`packages/billing/src/webhooks.ts`): `invoice.paid` now also `createNotification({ type: "billing", title, body, href: "/dashboard/billing", data: { invoiceId, amount } })` — in-app only; the daily email digest covers email.
- UI:
  - `NotificationBell` (`components/notifications/notification-bell.tsx`): client dropdown in the global `SiteHeader`, shown only when `notifications` flag on **and** a user is logged in; badge with unread count, polls every 30s + on window focus, fetches list on open, "mark all as read", mark-on-click + navigate to `href`, footer link to settings.
  - Dashboard layout (`/[locale]/dashboard/layout.tsx`): minimal nav tabs (Dashboard, Chat, Billing, Notifications — hidden when flag off) + container; existing dashboard/billing/chat pages slimmed to content only.
  - `/dashboard/notifications` page + `NotificationsList` client component (mark read / mark all read); `/dashboard/notifications/settings` page + `NotificationPreferencesForm` (per type × inApp/email switches, optimistic update + `toast` on error).
- i18n: `notifications` namespace + `navigation.notifications`/`navigation.chat`/`navigation.billing` in `en.json`/`es.json`.
- `@saas/ui/sonner` now re-exports `toast` (ui package already depended on `sonner`).
- **Gotchas (this phase)**:
  - Any package shipping JSX needs a `.tsx` extension (`digest.ts` → `digest.tsx`) and `@types/react`/`react`/`react-dom` as devDeps (mirrors `@saas/email`).
  - **pnpm strict hoisting**: direct imports must be declared — `@react-email/components` added to `@saas/notifications` deps; the `Notification` type is imported from `@prisma/client` in `apps/web` (a direct dep there) and from `@saas/db` (which re-exports `@prisma/client`) in the package.
  - `data?: Prisma.InputJsonValue` for the Prisma `Json` column — a bare `Record<string, unknown>` is not assignable.
  - Serialized JSON API responses return `readAt`/`createdAt` as strings at runtime but Prisma types them `Date` — use `new Date()` (not `.toISOString()`) when optimistic-updating client state to stay type-compatible.
- Verified: `pnpm typecheck` / `lint` / `build` green (all 10 workspace tasks). Smoke (dev server): `/`, `/en`, `/es`, `/en/news`, `/en/docs` → 200; `/api/cron/notifications-digest` without header → 401, with `x-cron-secret` → runs query (500 only because local Postgres isn't running); `/dashboard/notifications`(+`/settings`) and `/api/notifications*` anon → 307 to login.

## Phase 10 — Organizations ✅

- `@saas/organizations` package wraps Better Auth's flat server API (`auth.api.createOrganization`, `listOrganizations`, `getFullOrganization`, membership/invitation methods) with request headers. It exports typed `OrgRole` (`owner`, `admin`, `member`) and server-only helpers; no Prisma migration was needed because the Better Auth organization models existed from Phase 3.
- API routes are authenticated with `requireUser` and keep mutations server-side: organization list/create/detail/update/delete, activate an organization, leave, invite, role update/remove, cancel invitation, and accept/reject a user invitation.
- Team notifications use the existing `team` notification type: an existing user receives an in-app notification when invited, a member is notified when their role changes or they are removed, and an inviter is notified when the invitation is accepted. Better Auth continues to enforce all organization permissions.
- UI: feature-gated `/dashboard/teams` lists teams, creates organizations, switches the active organization, and handles pending invitations. `/dashboard/teams/[organizationId]` manages members, member roles, invitations, organization name, leaving and owner-only deletion. `OrganizationSwitcher` is shown in the dashboard nav when the user belongs to at least one organization.
- i18n: `organizations` namespace and `navigation.teams` added for EN/ES. `features.organizations` is enabled; the pages call `requireFeature("organizations")`, so disabled builds surface a 404 and hide the dashboard tab/switcher.
- **Gotchas (Better Auth 1.6)**:
  - The client API is namespaced (`authClient.organization.create`), but the server API is flat: `auth.api.createOrganization`, `auth.api.listOrganizations`, `auth.api.updateMemberRole`, etc. `auth.api.organization.*` is not an API surface.
  - Direct server API calls require the incoming `headers()` so Better Auth can resolve the session and update the active organization session state.
  - `deleteOrganization` takes a POST-style `body`, `removeMember` takes `memberIdOrEmail`, and `cancelInvitation` only takes `invitationId`; rely on the endpoint types rather than assuming query shapes.
- Verified: `pnpm typecheck`, `pnpm lint` and `pnpm --filter @saas/web build` green (11 workspaces). Dev smoke: `/` → 200; `/dashboard/teams`, `/dashboard/teams/example`, and `/api/organizations` anon → 307 login. Full member/invitation flows require a running local Postgres instance and authenticated test users.

## Next

Phase 11 — Dashboard & product features.
