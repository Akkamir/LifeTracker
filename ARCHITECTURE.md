
# Life Tracking Dashboard — Architecture

Stack: Next.js (App Router) • React • Tailwind CSS • Supabase (Postgres, Auth, Edge Functions, Cron) • Recharts  
Source of Truth: Notion database (you keep entering your days in Notion). The app pulls from Notion and caches into Postgres for fast analytics.

---

## 1) Data Flow

Notion (SoT) → Sync Job (Supabase Edge Function `notion_sync`) → Postgres Cache (Supabase)  
→ Analytics Views / Edge Function `compute_cycle_metrics` → Next.js Dashboard

- We cache in Postgres for speed & analytics (correlations, charts, lag analysis, etc.).
- Sync runs on a schedule (e.g., every 15 min) and on-demand (a “Sync now” button in the UI).
- Raw Notion payloads are archived in an append-only staging table for audit & replays.

---

## 2) Database Schema (Supabase / Postgres)

### 2.1 Enums

```sql
create type satisfaction_enum as enum ('Bad','Low-Medium','Medium','Good','Excellent');
create type sport_intensity_enum as enum ('No','Low','Medium','High');
create type hydration_enum as enum ('Low','Medium','Good');
create type contemplation_enum as enum ('None','Mindfulness','Writing','Vibe catching','Social','Creative','Spiritual','Nature');
```

### 2.2 Profiles

```sql
create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  notion_database_id text,
  created_at timestamptz default now()
);
```

### 2.3 Raw Notion Staging + Sync State

```sql
create table public.notion_days_raw (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  notion_page_id text not null,
  notion_last_edited timestamptz not null,
  raw jsonb not null,
  received_at timestamptz default now()
);
create index on public.notion_days_raw (user_id, notion_page_id, notion_last_edited);

create table public.sync_state (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  last_synced_at timestamptz not null default '1970-01-01'
);
```

### 2.4 Normalized days Table

```sql
create table public.days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,

  day_date date not null,
  day_name text generated always as (to_char(day_date, 'Day')) stored,

  scan_body integer check (scan_body between 0 and 10),
  scan_mind integer check (scan_mind between 0 and 10),

  waking_time time,
  hours_slept numeric(4,2),
  energy_sleep integer check (energy_sleep between 0 and 10),
  sleep_justification text,

  meal_text text,
  energy_food integer check (energy_food between 0 and 10),
  food_justification text,

  sport_intensity sport_intensity_enum default 'No',
  sports text,
  hydration hydration_enum,

  work_toward_goals boolean,
  work_done text,

  contemplation contemplation_enum default 'None',

  bedtime time,
  satisfaction satisfaction_enum,
  satisfaction_justification text,

  week smallint check (week in (1,2,3)),
  cycle_no integer not null,

  notion_page_id text unique,
  notion_last_edited timestamptz,

  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index on public.days (user_id, day_date);
create unique index on public.days (user_id, day_date);
```

### 2.5 Derived Columns & Maps

```sql
alter table public.days
  add column waking_hour_decimal numeric generated always as (extract(hour from waking_time) + extract(minute from waking_time)/60.0) stored,
  add column bedtime_hour_decimal numeric generated always as (extract(hour from bedtime) + extract(minute from bedtime)/60.0) stored,
  add column sleep_debt numeric generated always as (greatest(0, 8.0 - coalesce(hours_slept,0))) stored;

create table public.satisfaction_map (label satisfaction_enum primary key, score int);
insert into public.satisfaction_map values
('Bad',1),('Low-Medium',2),('Medium',3),('Good',4),('Excellent',5);
```

### 2.6 Analytics Views

```sql
create view public.v_day_numeric as
select
  d.*,
  sm.score as satisfaction_score,
  case d.sport_intensity
    when 'No' then 0 when 'Low' then 1 when 'Medium' then 2 when 'High' then 3 end as sport_intensity_score,
  case d.hydration
    when 'Low' then 0 when 'Medium' then 1 when 'Good' then 2 end as hydration_score,
  (coalesce(scan_body,0) + coalesce(scan_mind,0) + coalesce(energy_sleep,0) + coalesce(energy_food,0))::numeric / 4.0 as day_energy_composite
from public.days d
left join public.satisfaction_map sm on sm.label = d.satisfaction;

create view public.v_cycle_summary as
select
  user_id, cycle_no,
  count(*) as days_count,
  avg(satisfaction_score)::numeric(5,2) as avg_satisfaction,
  avg(day_energy_composite)::numeric(5,2) as avg_energy,
  avg(hours_slept)::numeric(5,2) as avg_sleep,
  avg(sport_intensity_score)::numeric(5,2) as avg_sport,
  avg(hydration_score)::numeric(5,2) as avg_hydration,
  percentile_cont(0.5) within group (order by bedtime_hour_decimal) as p50_bedtime,
  percentile_cont(0.5) within group (order by waking_hour_decimal) as p50_waking
from public.v_day_numeric
group by user_id, cycle_no
order by cycle_no desc;
```

### 2.7 Persisted Metrics

```sql
create table public.cycle_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  cycle_no int not null,
  computed_at timestamptz default now(),
  metrics jsonb not null
);
create unique index on public.cycle_metrics (user_id, cycle_no);
```

### 2.8 Row-Level Security (RLS)

```sql
alter table public.profiles enable row level security;
alter table public.days enable row level security;
alter table public.notion_days_raw enable row level security;
alter table public.sync_state enable row level security;
alter table public.cycle_metrics enable row level security;

create policy "own profile" on public.profiles
  for select using (auth.uid() = user_id);

create policy "own days" on public.days
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own notion raw" on public.notion_days_raw
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own sync state" on public.sync_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "own metrics" on public.cycle_metrics
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
```

---

## 3) Notion → Postgres Mapping

| Notion property | Postgres column | Notes |
|---|---|---|
| Day (date) | day_date | date start |
| Scan Body /10 | scan_body | clamp 0..10 |
| Scan Mind/10 | scan_mind | clamp 0..10 |
| Waking hour | waking_time | parse HH:MM, 10:15 PM, 22h15 |
| Hours slept | hours_slept | number |
| Energy (Sleep)/10 | energy_sleep | 0..10 |
| Sleep score justification | sleep_justification | concat text |
| Meal (Text desc) | meal_text | text |
| Energy (Food)/10 | energy_food | 0..10 |
| Food score justification | food_justification | text |
| Sport Intensity | sport_intensity | enum map No/Low/Medium/High |
| Sports | sports | text |
| Work toward personal goals | work_toward_goals | checkbox |
| Work done | work_done | text |
| Hydration | hydration | enum map Low/Medium/Good |
| Contemplation | contemplation | enum map + default None |
| Heure de couché | bedtime | time parse |
| Satisfaction | satisfaction | enum map |
| Week | week | 1/2/3 |
| Cycle N° | cycle_no | integer |
| Satisfaction justification | satisfaction_justification | text |

Parsing helpers: robust coercion for numbers (clamp 0..10), times (regex for formats), select→enum mapping with fallbacks. Empty strings → null. Optionally log parsing errors to a sync_errors table.

---

## 4) Server / Client Architecture

```
/app
  /(dashboard)
    /dashboard/page.tsx            # default: current cycle
    /dashboard/[cycle]/page.tsx    # specific cycle
    /day/[id]/page.tsx             # detail/edit view
  /api
    /sync/route.ts                 # POST → trigger Edge Function notion_sync
    /recompute/route.ts            # POST → trigger compute_cycle_metrics
/components
  charts/
    EnergyTrendChart.tsx
    SatisfactionHeatmap.tsx
    SleepVsSatisfaction.tsx
    FactorCorrelationBar.tsx
    RadarLifestyle.tsx
    BedtimeWakingScatter.tsx
  insights/
    InsightCard.tsx
    ThemePills.tsx
  filters/
    CycleWeekSelector.tsx
    DateRangePicker.tsx
  ui/...
/lib
  supabase/server.ts
  supabase/client.ts
  queries.ts
  types.ts
  format.ts
  analytics.ts
```

- Server Components query v_day_numeric, v_cycle_summary, and cycle_metrics (SSR).
- TanStack Query hydrates charts client-side for interactivity.
- Auth via Supabase; RLS enforces per-user isolation.

---

## 5) Edge Functions

### 5.1 notion_sync
- Pull incremental updates from Notion (filter by last_synced_at).
- Append raw payload to notion_days_raw.
- Parse and upsert into days by notion_page_id.
- Update sync_state.last_synced_at.
- On successful sync, enqueue computations for touched cycles.

Pseudocode:

```ts
// Deno / TypeScript (supabase/functions/notion_sync/index.ts)
import { serve } from "https://deno.land/std/http/server.ts";
import { Client as Notion } from "https://esm.sh/@notionhq/client@2";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  const { user_id } = await req.json();
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const notion = new Notion({ auth: Deno.env.get("NOTION_API_KEY")! });

  // 1) get checkpoint
  // 2) query Notion DB with last_edited_time >= checkpoint
  // 3) insert raw + upsert normalized days
  // 4) update checkpoint

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
});
```

### 5.2 compute_cycle_metrics
- For touched cycles, compute:
  - Pearson correlations: satisfaction_score vs hours_slept, sleep_debt, sport_intensity_score, hydration_score, bedtime_hour_decimal, waking_hour_decimal, day_energy_composite.
  - Lag analysis (t+1): yesterday sleep → today satisfaction.
  - Outliers: z-score on regression residuals.
- Upsert JSON to cycle_metrics.

Pseudocode:

```ts
// supabase/functions/compute_cycle_metrics/index.ts
import { serve } from "https://deno.land/std/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  const { user_id, cycle_no } = await req.json();
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  // fetch rows from v_day_numeric for the cycle
  // compute simple Pearson correlations & lag
  // upsert into cycle_metrics

  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json" } });
});
```

---

## 6) Dashboard UI (key blocks)

- KPI Cards: Avg Satisfaction / Energy / Sleep / Hydration / Sport (per cycle) with delta vs previous cycle.
- Energy Trend (line): day_energy_composite over the cycle.
- Satisfaction Heatmap (calendar-like).
- Sleep vs Satisfaction (scatter + regression).
- Bedtime vs Waking (scatter, highlight late/early clusters).
- Factor Correlations (bar) from cycle_metrics.metrics.pearson.
- Lifestyle Radar (normalized scores).
- Insight Cards: strongest factors, outliers, contemplation effect, high inputs but low satisfaction.
- Controls: Cycle selector, Sync now, Recompute Insights.

---

## 7) Operational Notes

- Rate limits: Notion is OK for periodic pulls; batch queries and page through results.
- Time zones: Normalize to UTC in sync; render in user’s TZ.
- Resilience: Keep raw table for replays; add a sync_errors table if needed.
- Backfill: First run imports all history (since 1970). Update checkpoint afterward.
- Multi-user: store each user’s notion_database_id in profiles if you expand later.
