# KPIBEAM — project guide for Claude sessions

KPIBEAM is a Meta (Facebook/Instagram) ads analytics SaaS. Tagline: **"See the number that matters."**
Users sign up, connect Meta ad accounts (read-only), and see spend, revenue, ROAS, purchases, CPA, CTR, CPM,
campaign → ad set → ad drill-down, and top winners / money wasters. Simpler, calmer, cheaper than Triple Whale / Madgicx.
Audience: small shops to agencies (multi-account). Many users check numbers on their phone: **mobile-first**.

Design target: mockups at https://claude.ai/artifact/JiziBoL8ub9gatkr94TYTG (dashboard desktop + phone, landing).

## Stack
- Next.js 16 (App Router, TypeScript, `src/`), deployed to **Cloudflare Workers** via `@opennextjs/cloudflare` 1.x.
- Tailwind CSS 4 (tokens in `src/app/globals.css` `@theme`), lucide-react icons.
- D1 + Drizzle ORM (`src/db`), Better Auth (`src/lib/auth*.ts`): email/password (PBKDF2 via WebCrypto), Google (enabled
  only when its env vars exist), organization plugin = "workspace" (auto-created on first session), Resend for email.
- KV (OAuth state, cooldowns), Queues + Cron Triggers (Meta sync), all on the same Worker.
- Meta Graph / Marketing API **v26.0** (keep the version in one constant/env var `META_GRAPH_VERSION`).

## Commands
- `npm run dev` — Next dev server (bindings via `initOpenNextCloudflareForDev`, local secrets from `.dev.vars`).
- `npm run preview` — build for Workers and run locally in workerd (closest to production).
- `npm run deploy` — build + deploy (normally done by Workers Builds on push to `main`).
- `npm run db:generate` — new SQL migration from `src/db/schema` changes; `npm run db:migrate:local` applies it locally.
- `npm run auth:schema` — regenerate Better Auth tables (`src/db/schema/auth.ts`) after changing auth plugins/fields.
- `npm run lint` — TypeScript check. `npm run cf-typegen` — regenerate `cloudflare-env.d.ts` after editing `wrangler.jsonc`.

## Deploy
GitHub `main` → Cloudflare Workers Builds (auto). Build: `npx opennextjs-cloudflare build`; deploy: `npm run deploy:ci`
(applies D1 migrations, then deploys). Live: https://kpibeam.kpibeam.workers.dev. Work happens on feature branches + PRs; merging to `main` deploys.
Secrets: `wrangler secret put NAME` (production) and `.dev.vars` (local, git-ignored). **Never commit secrets.**

## Architecture rules
- No Next.js middleware/`proxy.ts` (OpenNext does not support Node middleware). Gate auth in server layouts.
- No `export const runtime = "edge"` (unsupported by OpenNext Cloudflare).
- Access bindings with `getCloudflareContext()` from `@opennextjs/cloudflare`.
- Everything tenant-scoped carries `workspace_id`. Money stored as integer micros; ratios (ROAS, CPA, CTR, CPM)
  computed from sums, never stored or averaged.
- Meta tokens encrypted at rest (AES-GCM, `TOKEN_ENCRYPTION_KEY`). Never log tokens.
- Sync never runs in a request: cron enqueues, queue consumer fetches. Respect Meta usage headers; back off.
  `worker.ts` = custom Worker entry (OpenNext fetch + `scheduled` + `queue`). Sync code lives in `src/sync/` and must
  not import Next.js APIs. Planner: `src/sync/plan.ts` (hourly cron `17 * * * *`; 90-day backfill in 30-day chunks per
  level; refresh last 7 days every ~3h, 28 days at 03:xx UTC). Consumer: `src/sync/consumer.ts` (jobs in `sync_jobs`;
  auth error → connection expired; rate limit → delayed retry; 5 attempts → error; DLQ `kpibeam-sync-dlq`).
  Purchases: first of omni_purchase › purchase › offsite_conversion.fb_pixel_purchase (never summed).
  Test cron locally: `npx wrangler dev --test-scheduled` then GET `/__scheduled?cron=17+*+*+*+*`.
- Dates on dashboards are in the ad account's timezone (Meta reports days in it).
- Dashboard: `/dashboard/[accountId]` (overview), `/c/[campaignId]` (ad sets), `/s/[adsetId]` (ads). Server-rendered,
  no chart library (SVG in `src/components/dashboard/chart.tsx`). Range/sort live in the URL (`range`, `from`, `to`,
  `sort`, `dir`). Queries in `src/queries/dashboard.ts` (raw D1 SQL, sums → `metrics()`); CTR = link clicks / impressions.
  Winners/wasters: ads with ≥2% of period spend; winners best ROAS with purchases, wasters worst ROAS.
  Always scope by workspace via `accountOr404()`.

## Brand rules (follow exactly)
- Colours (Tailwind names): `ink` #0A0A0B (main dark bg), `lime` #C6F432 (accent, ≤10% of a screen: the ONE key
  number or the main button; text on lime is always ink), `paper` #F3F1EA (light bg), `graphite` #26272B (cards on
  dark), `stone` #D9D5C8 (dividers on light), `signal` #4C6FFF (links, 2nd chart series), `coral` #FF6B4A (negative
  changes, always with ▼). Never lime text on paper/white.
- Fonts: Geist headings (`font-heading`), Inter body (`font-sans`), Geist Mono labels & numbers (`num`, `label`
  utilities, tabular figures). IBM Plex Sans Arabic later for RTL.
- Dark-first dashboard with optional light mode (app area only; use tokens — `bg-ink`/`text-paper`/`bg-graphite`/
  `text-muted`/`border-line`/`bg-bar`/`text-key`/`bg-keycard`/`text-on-lime` — never raw hex in app components), generous space, 8px grid, radii 8/16/24 (`rounded-sm/md/lg`), pill buttons (`rounded-full`),
  no gradients, no emoji, thin lucide icons (stroke 1.5). Charts: everything neutral except the series that matters (lime).
- Logos in `public/brand/` (`kpibeam-logo-for-dark-bg.svg`, `kpibeam-logo-black.svg` on light, `kpibeam-icon-rounded.svg`).
- Tone: short, clear, numbers first. "Your ROAS is 3.4× this week, up 18%." Never hype.

## Conventions
- TypeScript strict; `@/*` → `src/*`. Server components by default; `"use client"` only where needed.
- Touch targets ≥ 44px; tables become stacked cards under `sm`.
- Commit after each working step with a clear message. Update this file when conventions change.

## Roadmap
V1: setup → hello-world deploy → auth → landing → Meta connect → sync → dashboard/settings/multi-account.
Done after V1: light mode (app only, `kb_theme` cookie → `data-theme` on the app shell; tokens flip in
`globals.css`; key number = ink on a lime card in light), owner-only `/admin` (`ADMIN_EMAILS` secret, 404 otherwise).
Later (schema must allow): Shopify true ROAS, team members & roles, billing, weekly email reports, Arabic RTL, AI insights.
