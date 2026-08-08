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

## Phase 11a — Usage limits infrastructure ✅

- **Design (user decisions)**: limits are generic `Record<string, number>` keys in `plans.ts` (`-1` unlimited, `0` not available, `>0` cap). Three natures share one primitive: **stock** (count real entities, freed on delete), **periodic** (usage resets each calendar month) and **wallet** (top-up credits that never reset). Wallet is consumed **before** the periodic allowance.
- New Prisma model `UsageMeter` (`@@unique([userId, key, period])`, `period` = `"YYYY-MM"` or the `"wallet"` sentinel) — no explicit reset job needed: lookups target the current month's row; old rows stay as history.
- **Repo now has a `prisma/migrations/` history**: the local dev DB was empty and had no migrations (was `db push`-only), so the full schema was captured in one initial `20260808133617_init` migration that includes `usage_meters`.
- `@saas/billing/limits.ts` (exported as `@saas/billing/limits`): `getUsage`, `consumeUsage` (interactive transaction, wallet-first, throws `LimitExceededError` with the usage summary), `addCredits` (wallet top-up), `assertStockLimit(userId, key, count)`, `getUsageForKeys`, `getCurrentPeriod`, `isUnlimited`, `WALLET_PERIOD`.
- API routes (`requireUser`): `GET /api/usage?keys=` (defaults to all plan limit keys), `POST /api/usage/consume` → 402 `{ error: "limit_exceeded", usage }` on exceed, `POST /api/usage/top-up` (demo; production would gate behind a credit-pack checkout/webhook).
- Feature flag `usage` in `features.ts` (default on). i18n `usage` namespace (EN/ES). Dashboard replaced the "Coming soon" placeholder with a `UsageDemo` card: `UsageMeter` (progress, wallet badge, upgrade hint) + live "Consume +1" / "Top-up +100" buttons proving wallet-first mechanics.
- **Gotchas**:
  - `remaining` must be JSON-safe: unlimited is `-1` (matching `limit` semantics), not `Infinity` (serializes to `null`).
  - `consumeUsage` must handle unlimited plans **before** the `remaining < amount` check (`-1 < amount` is always true).
  - The eslint config has no `react-hooks` plugin — don't emit `eslint-disable` comments for `exhaustive-deps` (rule not found errors).
  - Running billing helpers outside Next fails when importing the barrel (`@saas/notifications` pulls `server-only`); import `@saas/billing/limits` directly for standalone scripts.
- Verified: `pnpm typecheck` / `lint` / `build` green (all 11 workspaces); functional smoke against local Postgres passed — free plan blocks consumption, wallet top-up consumed first, pro periodic allowance exhausts and blocks, stock assertion blocks at 5/5, business is unlimited (still records usage for reporting).

## Next after Phase 11a

- **Usage integration (not done)**: wire real features to the helpers (e.g. `POST /api/chat` consumes `aiCredits`; team invites enforce `seats` via `assertStockLimit`).

## Phase 11b — Onboarding & settings ✅

- `User.onboardingCompleted` boolean (`default(false)`), added to Prisma and to Better Auth's `additionalFields` with `input: false` so it can only be set server-side. Migration `20260808134729_add_user_onboarding_completed`.
- New `/onboarding` page (`requireUser`) with an `OnboardingWizard` (two steps: profile → optional team). `POST /api/onboarding/complete` sets the flag and optionally creates the first organization via `@saas/organizations`.
- Guard in the dashboard layout: if the user hasn't completed onboarding, `redirect("/onboarding")` before rendering any dashboard page.
- `/dashboard/settings` page with `ProfileForm` (name + email via `updateUser`) and `ChangePasswordForm` (`changePassword`, `revokeOtherSessions: true`). Endpoints `POST /api/settings/profile` and `POST /api/settings/password` (both `requireUser`). New "Settings" tab in the dashboard nav.
- `@saas/db` added as a direct dependency of `@saas/web` (pnpm strict hoisting).
- **Bugs fixed along the way**:
  1. **Infinite login ↔ dashboard loop**: the middleware redirected authenticated users off `/login`/`/signup` based on a cookie without validating the session, and also redirected unauthenticated users from the dashboard — two redirects feeding each other. Fix: middleware only guards protected routes; `/login` and `/signup` validate the session server-side and `redirect({ href, locale })` (next-intl v4 object form) to `/dashboard` or `/onboarding`.
  2. **`createOrganization` crashed**: `Session.activeOrganizationId` was missing from the Prisma schema. Migration `20260808141130_add_session_active_organization`.
  3. **`activeOrganizationId is not a valid query param for model 'member'`**: the schema kept the implicit M:N relation `User.organizations` ↔ `Organization.users @relation("OrganizationUsers")` (table `_OrganizationToUser`) alongside the explicit `Member` model. Better Auth's `listOrganizations` followed the implicit relation and sent an invalid query to `member`. Fix: removed the implicit relation entirely (schema comment + migration `20260808143223_drop_implicit_organization_users_relation`); `Member` is now the only membership path.
  4. **Email verification mismatch**: `emailVerification.requireEmailVerification` is now explicitly set and aligned with `AUTH_REQUIRE_EMAIL_VERIFICATION` env.
  5. `GET /api/organizations` wrapped in try/catch (500 → clear error).
- Verified: `pnpm typecheck` / `lint` / `build` green (all 11 workspaces). E2E flow against local Postgres: signup → sign in → `/onboarding` → complete (with org) → dashboard 200, settings 200, `/api/organizations` 200, `/dashboard/teams` 200.

## Phase 12 — Scaffolding CLI ✅

- `pnpm scaffold` now works end to end: `scripts/scaffold/index.mjs` (zero dependencies, Node ≥ 20 built-ins only).
- **What it does**: copies the template into a new target directory (default `../<name>`, sibling of the template), excluding `.git`, `node_modules`, `.next`, `.turbo`, `dist`, `out`, `coverage`, `build`, `generated`, lockfile, and `.env*` (keeps `.env.example`). Then it renames identifiers across all text files:
  - `@saas/` → `<scope>/` (e.g. `@acme/`)
  - `saas-base` → `<slug>`
  - `saas_base` → `<snake_slug>` (used in the `DATABASE_URL` in `.env.example`)
  - `SaaS Base` → `<display_name>` (site header/footer, i18n messages, MDX content)
  - Binary detection skips non-text files (null-byte check).
- **Flags**: `--name <slug>`, `--scope <scope>`, `--display <name>`, `--target <dir>`, `--yes` (non-interactive, defaults for anything not given), `--force` (overwrite existing target), `--no-install`, `--no-git`. Interactive prompts when stdin is a TTY.
- After copying/renaming it runs `pnpm install`, then `pnpm --filter <scope>/db run db:generate` (explicit — pnpm's hardlinked virtual store can clobber the generated client if generate only runs via `postinstall`), then `git init` + `git add -A` + a root commit.
- **Gotchas**:
  - `readline.question` hangs when stdin is not a TTY (EOF before the first answer): only prompt when `process.stdin.isTTY`, otherwise fall back to defaults/`--yes`.
  - `spawnSync(..., { shell: true })` on Windows mangles args with spaces (e.g. the git commit message) — use a dedicated `runGit` with `shell: false` for real executables, and reserve the shell path for `pnpm` (a `.cmd`).
  - The lockfile must be excluded from the copy: workspace package renames would leave it stale; it is regenerated by the post-scaffold `pnpm install`.
- **Identifier split fix (root cause found via scaffold validation)**: `apps/web` imported the `Notification` type from `@prisma/client` directly, but in a freshly scaffolded project pnpm resolved `@prisma/client` to **two** peer variants (web's copy with a `typescript` peer vs. `@saas/db`'s copy), and `prisma generate` only wrote the client into the db copy — so web's typecheck failed with "no exported member 'Notification'". The template repo worked by luck (a single shared copy). Fix: `apps/web` now imports the type from `@saas/db` (which re-exports `@prisma/client`), and the `@prisma/client` direct dependency was removed from `apps/web`.
- Verified: scaffolded a clean project (`--yes`, install + git), then `pnpm typecheck` (11/11), `pnpm lint` (11/11) and `pnpm build` all green in the clone; no leftover `@saas/` / `saas-base` / `saas_base` / `SaaS Base` identifiers remain.

## Next

Phase 13 — Deploy & release: Vercel config, CI polish, docs, first tagged release. (Plus the optional usage-limit integration from Phase 11a.)

## Phase 13 — Deploy & release 🔨 (in progress)

- **Default branch is `main`**: the template repo was renamed `master` → `main` (GitHub default branch updated, remote `master` deleted). The scaffold now runs `git init -b main` so every scaffolded project also starts on `main`.
- **`vercel.json`** (root, copied & renamed by the scaffold): `framework: nextjs`, `installCommand: pnpm install`, `buildCommand: pnpm turbo run build --filter=<scope>/web`, `outputDirectory: apps/web/.next`. This lets users deploy with zero dashboard config — Vercel imports the repo and builds.
- **`.nvmrc`** (root, copied by the scaffold): pins Node 22 (same as CI).
- **CI polish** (`.github/workflows/ci.yml`): push trigger now fires on `main` (it was `master`-era config); added a `scaffold-smoke` job that scaffolds a throwaway `smoke-test` project via the full CLI flow (`--yes`, i.e. `pnpm install` + `db:generate` + `git init -b main`, with `HUSKY=0`), then runs typecheck + build — proving the template + CLI produce a deployable project end to end.
- **README split template vs product**: the README now separates template-internal sections (wrapped in `<!-- scaffold:strip -->…<!-- scaffold:strip-end -->` markers) from product sections. `stripScaffoldOnly` in the CLI removes the marked blocks on scaffold, so the cloned project gets a clean product README (no "Scaffolding a new project", no "From a fresh GitHub clone", no GitHub URL of the template repo). Docs: `docs/SCAFFOLD.md` §3.4, §4.1, §11, §12.
- **Docs**: README gained a "Deploying on Vercel" section (env var table with the three build-critical vars, `db:migrate deploy` step); `docs/SCAFFOLD.md` §6.3 updated to show the `main` root commit.
- TODO (separate iteration): publish `create-saas-base` on npm (tracked as a README TODO).
