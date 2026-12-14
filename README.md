# Yakında — Local SEO autopilot for small businesses

**"Where do you rank on Google Maps?"** Yakında shows a local business its Google Maps rank across its whole neighbourhood, tracks it every week, watches competitors, drafts Turkish review replies with AI and prepares monthly Business Profile posts. It is built for Turkish SMEs first (Turkish UI, TRY pricing, Turkish AI replies) and ships with English as well.

| | |
|---|---|
| `web/` | Next.js 16 app: landing page, free public scan, paid dashboard, API, worker, admin |
| `mobile/` | Expo SDK 58 app (Android / iOS / web) for the dashboard: rankings, review approvals, posts |

## Features

- **Free scan** (`/tara`): pick your business, type a keyword, get a 5×5 grid of your rank on a map, a profile score and the top competitors. The report has a shareable link and can be printed as a PDF. Abuse is limited by Turnstile, per-IP limits and a daily cap.
- **Grid rank tracking**: 5–15 keywords per location, grids of 5×5, 7×7 or 9×9 with a 0.5–5 km radius, and automatic weekly scans. Each scan reports the average rank, the share of the area where you are in the top 3, and a trend.
- **Competitors**: shows who appears in the top 3 most often and how fast they gain reviews ("X got 14 reviews this month, you got 2").
- **Review assistant**: AI writes reply drafts in your tone. Negative reviews (1–3★) always need manual approval. You copy the reply and open the review on Google. One-click publishing is planned once Google Business Profile API access is approved.
- **Post assistant**: 4 ready-made Business Profile posts per month, with seasonal themes.
- **Checklist and monthly report**: profile improvement items you can tick off, plus a printable monthly summary.
- **Admin**: API spend against the monthly cap, users and manual plan assignment, free-scan leads, and the outbox.

## Stack and design choices

- **Next.js 16** (App Router, Turbopack, `proxy.ts`), React 19, Tailwind 4, Leaflet.
- **Data**: Supabase Postgres, accessed only server-side with the service role. RLS is on with no policies, so client keys can read nothing. Without Supabase keys the app runs on a local JSON file (`web/.data/`), so the whole product works offline as a demo.
- **Auth**: built in. Passwords use scrypt. Sessions store a hashed token, as an httpOnly cookie on the web and a Bearer token on mobile.
- **Maps data**: DataForSEO Google Maps SERP. Live mode costs about $0.002 per point and is used for free and on-demand scans. The standard queue costs about $0.0006 per point and is used for weekly scans, so a 7×7 grid costs about $0.03. Without keys, a deterministic mock provider is used.
- **AI**: an OpenRouter chain of free models with a fallback order and a Turkish output check. Without a key, Turkish templates are used.
- **Spend guards**: a global monthly API budget (`MAX_MONTHLY_API_USD`). When it is reached the worker stops and the admins get an email. Plan quotas and rate limits also apply.
- **Worker**: `/api/worker`, called every 5 minutes by Supabase `pg_cron` + `pg_net`. It queues due weekly scans, polls pending tasks and syncs reviews.

## Quick start (demo mode, no keys)

```bash
cd web
npm install
npm run dev          # http://localhost:3900
```

Mobile (needs Node ≥ 22.13):

```bash
cd mobile
npm install
npm run web          # http://localhost:8088, talks to http://localhost:3900
```

## Tests

```bash
cd web && npm run check      # typecheck + lint + 48 unit tests
cd web && npm run smoke      # live: real DataForSEO + OpenRouter call (~$0.02, needs keys)
cd web && npm run olcum      # live: cost/latency measurement, 7×7 scans (~$0.60, needs keys)
cd mobile && npm run check   # typecheck + lint + unit tests
```

## Configuration

See `web/.env.example`. Each service is optional: when a key is missing, that part runs in demo mode.

| Variable | Purpose |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Database. Apply `web/supabase/migrations/*.sql` first. |
| `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD` | Real Google Maps ranks and reviews |
| `OPENROUTER_API_KEY` | AI review replies and posts |
| `SESSION_SECRET`, `WORKER_SECRET` | **Required in production** |
| `ADMIN_EMAILS` | Comma-separated admin accounts |
| `RESEND_API_KEY`, `MAIL_FROM` | Email; without it, mail goes to the outbox table |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | Bot protection for the free scan |
| `NEXT_PUBLIC_MAPTILER_KEY` | Map tiles in production |

## License

Proprietary. All rights reserved.
