
# Life Tracking Dashboard — Development Steps

This is the build checklist for Cursor to implement the app end-to-end.

---

## 0) Repo Setup

1. Create Next app:
   ```bash
   npx create-next-app@latest life-dashboard --ts --eslint --tailwind --src-dir --app
   cd life-dashboard
   ```
2. Install deps:
   ```bash
   npm i @supabase/supabase-js recharts zod @tanstack/react-query
   npm i -D @types/node
   ```
3. Ensure Tailwind is set up (Next template does this). Confirm tailwind.config.js has content globs for app/**/*.

---

## 1) Supabase Project & SQL

1. Create a Supabase project; copy SUPABASE_URL, ANON_KEY, and SERVICE_ROLE_KEY.
2. Run the SQL from ARCHITECTURE.md (Enums, Tables, Derived columns, Views, RLS). Put it in repo as supabase/migrations/0001_init.sql.
3. In Auth, enable Email (magic link) or a chosen provider.

---

## 2) Edge Functions

### 2.1 notion_sync

- Create at supabase/functions/notion_sync/index.ts (Deno).
- Responsibilities:
  - Read payload { user_id } (or iterate all profiles).
  - Query Notion DB for pages last_edited_time >= last_synced_at (checkpoint in sync_state).
  - Insert raw payload into notion_days_raw (append-only).
  - Normalize → upsert into days (key: notion_page_id).
  - Update sync_state.last_synced_at.
- Parsing helpers:
  - text() joins rich_text.
  - num() clamps ratings to 0..10.
  - time() parses HH:MM, 10:15 PM, 22h15 into time.
  - select() maps Notion select names → Postgres enums with defaults.

### 2.2 compute_cycle_metrics

- Create at supabase/functions/compute_cycle_metrics/index.ts.
- Input: { user_id, cycle_no }.
- Fetch v_day_numeric for the cycle; compute:
  - Pearson correlations
  - Optional lag (yesterday sleep → today satisfaction)
  - Optional outliers (z-score of residuals)
- Upsert into cycle_metrics.

### 2.3 Deploy & Schedule

- Deploy both functions via Supabase CLI or dashboard.
- Create a Scheduled Function (Cron) for notion_sync every 15 minutes: */15 * * * *.
- (Optional) Nightly cron for compute_cycle_metrics: 0 2 * * *.

---

## 3) Next.js — Library & Utilities

Create files:

```
/lib
  supabase/server.ts      # server client using cookies
  supabase/client.ts      # browser client
  queries.ts              # typed server queries
  types.ts                # DayRow, enums, CycleMetrics
  format.ts               # date & time formatters
  analytics.ts            # small math helpers if needed
```

Example query helpers:

```ts
// lib/queries.ts
import { createServerClient } from './supabase/server';

export async function getCycleSummary(cycle: number) {
  const supabase = createServerClient();
  return supabase.from('v_cycle_summary').select('*').eq('cycle_no', cycle).single();
}

export async function getDaysForCycle(cycle: number) {
  const supabase = createServerClient();
  return supabase.from('v_day_numeric').select('*').eq('cycle_no', cycle).order('day_date', { ascending: true });
}

export async function getCycleMetrics(cycle: number) {
  const supabase = createServerClient();
  const { data } = await supabase.from('cycle_metrics').select('metrics').eq('cycle_no', cycle).maybeSingle();
  return data?.metrics ?? null;
}
```

---

## 4) Auth

- Implement a simple sign-in page (Supabase Auth UI or custom).
- On sign-in, ensure a profiles row exists (insert if missing) and store notion_database_id if you don’t use a global env var.

---

## 5) API Routes

- /api/sync (POST): triggers Edge Function notion_sync with current user_id.
- /api/recompute (POST): triggers compute_cycle_metrics for selected cycle_no.

```ts
// app/api/sync/route.ts
import { createServerClient } from '@/lib/supabase/server';
export async function POST() {
  // get user id, call supabase edge function with service key via fetch (server-side)
  return new Response(JSON.stringify({ ok: true }));
}
```

---

## 6) Pages & Components

### 6.1 Dashboard /dashboard (current cycle)

- Server-side load:
  - Determine current cycle = max(cycle_no) for user (or store in state).
  - Fetch v_cycle_summary, v_day_numeric, cycle_metrics.
- Components:
  - KPI Cards: Avg Satisfaction / Energy / Sleep / Hydration / Sport (+ deltas)
  - Charts:
    - EnergyTrendChart (line)
    - SatisfactionHeatmap
    - SleepVsSatisfaction (scatter + regression line)
    - BedtimeWakingScatter
    - FactorCorrelationBar (from cycle_metrics.metrics.pearson)
    - RadarLifestyle (normalized scores)
  - Insight Cards (from cycle_metrics): strongest positives/negatives, outliers, contemplation effect
  - Controls: Cycle selector, Sync now, Recompute Insights

### 6.2 /dashboard/[cycle]

- Same as above but filtered to params.cycle.

### 6.3 /day/[id]

- Detail view; display all fields and justifications.
- Add “Open in Notion” link using notion_page_id (Notion page URL pattern).

---

## 7) Realtime & UX

- Optional: Supabase Realtime on days to refresh charts when the sync job writes new rows.
- Show Last sync timestamp from sync_state.
- Show toast after new data arrives (“3 days updated from Notion”).

---

## 8) Testing

- Create seed data in days for a fake user.
- Unit-test correlation utility (Pearson) with Vitest.
- Smoke-test /dashboard rendering with Playwright.

---

## 9) Deployment

- Add env vars (see CONFIGURATION_CHECKLIST.md) to Vercel.
- Connect to Supabase project.
- Confirm Edge Functions & Cron schedules.
- Validate RLS by checking only the authenticated user can access their data.
