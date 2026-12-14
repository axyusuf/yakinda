# Yakında — web

Next.js 16 app: landing, free scan, dashboard, API, worker, admin. See the [root README](../README.md) and [KURULUM.md](../KURULUM.md).

```bash
npm install
npm run dev        # http://localhost:3900 — demo mode without keys
npm run check      # typecheck + lint + unit tests
npm run build
```

- `src/lib/` — domain logic (grid, scans, providers, AI, budget, auth, plans)
- `src/app/api/` — JSON API used by the web UI and the mobile app (Bearer or cookie)
- `supabase/migrations/` — schema (RLS on, no policies) and the 5-minute worker cron
- `tests/` — unit tests (`npm test`); `tests/live/` — paid live checks (`npm run smoke`, `npm run olcum`)
