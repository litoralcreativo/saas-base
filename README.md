# saas-base

A production-ready, reusable **SaaS template** monorepo. Clone it, rename it, ship a new product.

Includes auth, subscriptions/billing, email, AI, news, documentation, notifications, organizations, i18n, dashboard and a scaffolding CLI — each as an isolated workspace package so you only wire in what you need.

## Stack

| Concern   | Choice                                                         |
| --------- | -------------------------------------------------------------- |
| Monorepo  | pnpm workspaces + Turborepo                                    |
| Framework | Next.js 15 (App Router, Turbopack) + React 19 + TypeScript     |
| Styling   | Tailwind CSS v4 + shadcn/ui                                    |
| i18n      | next-intl (EN default, `as-needed` prefix; ES optional)        |
| Auth      | Better Auth (email+password, 2FA, OAuth, organizations)        |
| Database  | Prisma + Supabase Postgres                                     |
| Billing   | Stripe (subscriptions, customer portal, webhooks)              |
| Email     | react-email + Resend (welcome, verification, reset, invoice)   |
| AI        | Vercel AI SDK 7 (provider-agnostic `@saas/ai`, streaming chat) |
| Content   | In-repo MDX news + optional public docs (EN/ES, feature flags) |
| Deploy    | Vercel                                                         |

## Repository structure

```
apps/
  web/                  Next.js application (App Router)
packages/
  auth/                 Better Auth server + client setup
  billing/              Stripe plans, checkout, portal, webhooks
  db/                   Prisma schema, client, seed
  email/                react-email templates + Resend client (welcome, verification, reset, invoice)
  ai/                   Vercel AI SDK helpers (provider-agnostic model + streaming chat)
  notifications/        in-app notifications, preferences + email digest helpers
  organizations/        Better Auth organization helpers + team notifications
  i18n/                 next-intl routing, middleware, messages (en/es)
  ui/                   shadcn/ui components + design tokens (globals.css)
  utils/                shared helpers (dates, currency, formatters)
  eslint-config/        shared ESLint flat config
  prettier-config/      shared Prettier config
  tsconfig/             shared TypeScript configs
  web/content/          in-repo MDX content (news + docs, localized)
  web/src/config/       feature flags (news, docs, notifications, organizations)
scripts/
  scaffold/             CLI to clone & rename the template into a new product
.github/workflows/      CI (lint, typecheck, build, scaffold-smoke)
vercel.json             Vercel build config (copied & renamed on scaffold)
.nvmrc                  Node version pin (22, copied on scaffold)
```

## Getting started

Requirements: Node.js ≥ 20, pnpm 10.

```bash
pnpm install                 # installs deps + runs prisma generate (postinstall)
cp apps/web/.env.example apps/web/.env   # then fill in values
pnpm dev                    # start apps/web at http://localhost:3000
```

The database schema lives in `packages/db/prisma/schema.prisma`. Apply changes with:

```bash
pnpm --filter @saas/db run db:migrate --name <migration>
```

## Scaffolding a new project

`pnpm scaffold` copies this template into a new project, renaming the package scope, project name, database name and the "SaaS Base" brand along the way:

```bash
pnpm scaffold                      # interactive prompts (name, scope, display name, target)
pnpm scaffold --yes --name acme    # non-interactive, everything else defaults
```

It installs dependencies, generates the Prisma client, and creates a fresh git commit in the target directory (default: `../<name>`). See `--help` for all flags (`--scope`, `--display`, `--target`, `--force`, `--no-install`, `--no-git`).

### From a fresh GitHub clone

To start a new product from this repo you only need the source once — the CLI is zero-dependency, so **no `pnpm install` is needed in the template** (it runs only inside the new project):

```bash
git clone --depth 1 https://github.com/litoralcreativo/saas-base.git   # shallow: no history
cd saas-base
pnpm scaffold --yes --name acme                                         # defaults for scope/display/target
cd .. && rm -rf saas-base                                               # the clone is disposable
```

The generated project is fully standalone (fresh git repo, its own `.git`, its own lockfile). The clone can be deleted once done.

> **TODO — publish `create-saas-base` on npm**: package this repo as `create-saas-base` (`"bin"`, `"files"`, drop `"private": true`) so users can run `pnpm create saas-base -- --name acme` with no git clone. The CLI already resolves its template root relative to itself, which works from inside an installed package. See `docs/SCAFFOLD.md`.

## Deploying on Vercel

This repo and every scaffolded project are pre-configured for Vercel (`vercel.json` + `.nvmrc` are copied and renamed by the scaffold):

1. Push the new project to a git remote (the scaffolded repo's default branch is `main`).
2. In Vercel, import the repo — no root directory or build settings needed: `vercel.json` sets `framework: nextjs`, `pnpm install`, and `pnpm turbo run build --filter=<scope>/web`.
3. Add the environment variables below (minimum for a successful build in bold):

| Variable                                                                                                | Required | Notes                                                    |
| ------------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------- |
| **`NEXT_PUBLIC_APP_URL`**                                                                               | **yes**  | Production URL (`https://...vercel.app` or your domain). |
| **`BETTER_AUTH_SECRET`**                                                                                | **yes**  | `openssl rand -base64 32` — build fails without it.      |
| **`DATABASE_URL`**                                                                                      | **yes**  | Postgres connection string.                              |
| `AUTH_REQUIRE_EMAIL_VERIFICATION`                                                                       | no       | `"true"` to require email verification.                  |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` / `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`               | no       | Social OAuth providers.                                  |
| `RESEND_API_KEY` / `EMAIL_FROM`                                                                         | no       | Only needed when sending emails.                         |
| `CRON_SECRET`                                                                                           | no       | Guards `/api/cron/*` (add crons in Vercel UI).           |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` / `STRIPE_PRICE_*` | no       | Stripe plans.                                            |
| `AI_PROVIDER` / `AI_API_KEY` / `AI_MODEL` / `AI_BASE_URL`                                               | no       | AI chat provider.                                        |

4. Run migrations against your production database:

```bash
pnpm --filter <scope>/db run db:migrate deploy
```

5. Deploy. Optional: connect a domain and enable Vercel Cron for the scheduled jobs.

## Environment variables

See [`apps/web/.env.example`](apps/web/.env.example) for the full list and comments. Minimum set to run locally:

- `NEXT_PUBLIC_APP_URL` — base URL of the app
- `BETTER_AUTH_SECRET` — generate with `openssl rand -base64 32` (required, build fails without it)
- `DATABASE_URL` — Supabase Postgres connection string
- `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` / `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` — Stripe (only needed for billing at runtime)
- `STRIPE_PRICE_PRO_MONTHLY`, `STRIPE_PRICE_PRO_YEARLY`, `STRIPE_PRICE_BUSINESS_MONTHLY`, `STRIPE_PRICE_BUSINESS_YEARLY` — Stripe price IDs for the plans
- `RESEND_API_KEY` / `EMAIL_FROM` — Resend (only needed when actually sending emails at runtime)
- `AI_PROVIDER` (`openai` \| `openai-compatible` \| `anthropic`), `AI_API_KEY`, `AI_MODEL`, `AI_BASE_URL` — AI provider (only needed for the chat at runtime)

## Content (news & docs)

Markdown/MDX lives in `apps/web/content/<locale>/{news,docs}` (English is the fallback locale). Each module is toggled from `apps/web/src/config/features.ts` — disabling one hides its nav links and returns 404, without affecting the rest of the app. Add a `.mdx` file with frontmatter (`title`, `date`/`group`, `order`) and the routes pick it up.

## Scripts (root)

| Command          | Description                               |
| ---------------- | ----------------------------------------- |
| `pnpm dev`       | Run the web app in dev mode (Turbopack)   |
| `pnpm build`     | Production build                          |
| `pnpm lint`      | ESLint across all packages                |
| `pnpm typecheck` | TypeScript `--noEmit` across all packages |
| `pnpm format`    | Prettier write                            |
| `pnpm scaffold`  | Scaffold a new project from this template |

## Roadmap & progress

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for the full phase plan and [`docs/PROGRESS.md`](docs/PROGRESS.md) for a detailed, per-phase log including decisions and gotchas encountered.
