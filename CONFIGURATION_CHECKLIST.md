
# CONFIGURATION_CHECKLIST.md — Configuration, SQL & Alignment with Notion Database

This file contains the **final configuration**, **SQL commands**, and **schema adjustments** fully aligned with your current Notion Life Tracking database.

---

## 🧠 Overview

Your Notion database contains the following key columns:

| Category | Notion Columns | Notes |
|-----------|----------------|-------|
| **Date** | `Day`, `Day name` | “Day” is a text date like *September 29, 2025*. Needs parsing to ISO date. |
| **Physical/Mental State** | `Scan Body /10`, `Scan Mind/10` | Numeric (0–10). |
| **Sleep** | `Waking hour`, `Hours slept`, `Heure de couché`, `Energy (Sleep)/10`, `Sleep score justification` | `Waking hour` and `Heure de couché` are **decimal hours** (e.g., 23.5 → 23:30). |
| **Food** | `Meal (Text desc)`, `Energy (Food)/10`, `Food score justification` | Text + score. |
| **Sport & Physical Activity** | `Sport Intensity`, `Sports`, `Hydration` | Hydration uses *Bad/Medium/Good*. |
| **Work & Focus** | `Work toward personal goals`, `Work done` | Four-level scale (No, Low, Medium, High) + text categories. |
| **Contemplation** | `Contemplation` | Multi-tag field (e.g., “Gratitude, Social”, “No”, “Yes”). |
| **Evening Evaluation** | `Satisfaction`, `Satisfaction justification` | Satisfaction enum matches perfectly (`Bad`, `Low-Medium`, `Medium`, `Good`, `Excellent`). |
| **Cycle Data** | `Week`, `Cycle N°_` | Stored as `Week 1/2/3`, `Cycle 1/2/...`. Extract numeric parts. |

---

## ⚙️ Supabase / Postgres Schema (aligned version)

Below is the **final schema** reflecting these fields and necessary modifications.

```sql
-- Enable required extension
create extension if not exists pgcrypto;

-- ENUMS
do $$ begin
  if not exists (select 1 from pg_type where typname = 'satisfaction_enum') then
    create type satisfaction_enum as enum ('Bad','Low-Medium','Medium','Good','Excellent');
  end if;
  if not exists (select 1 from pg_type where typname = 'sport_intensity_enum') then
    create type sport_intensity_enum as enum ('No','Low','Medium','High');
  end if;
  if not exists (select 1 from pg_type where typname = 'hydration_enum') then
    create type hydration_enum as enum ('Bad','Low','Medium','Good'); -- added “Bad”
  end if;
  if not exists (select 1 from pg_type where typname = 'work_progress_enum') then
    create type work_progress_enum as enum ('No','Low','Medium','High');
  end if;
end $$;

-- PROFILES
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  notion_database_id text,
  created_at timestamptz default now()
);

-- RAW & SYNC STATE
create table if not exists public.notion_days_raw (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  notion_page_id text not null,
  notion_last_edited timestamptz not null,
  raw jsonb not null,
  received_at timestamptz default now()
);
create index if not exists notion_days_raw_idx on public.notion_days_raw (user_id, notion_page_id, notion_last_edited);

create table if not exists public.sync_state (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  last_synced_at timestamptz not null default '1970-01-01'
);

-- MAIN DAYS TABLE
create table if not exists public.days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,

  day_date date not null,
  day_name text,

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

  work_progress work_progress_enum default 'No',
  work_done text,

  contemplation_raw text,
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

-- DERIVED COLUMNS
alter table public.days
  add column if not exists waking_hour_decimal numeric generated always as (extract(hour from waking_time) + extract(minute from waking_time)/60.0) stored,
  add column if not exists bedtime_hour_decimal numeric generated always as (extract(hour from bedtime) + extract(minute from bedtime)/60.0) stored,
  add column if not exists sleep_debt numeric generated always as (greatest(0, 8.0 - coalesce(hours_slept,0))) stored;

-- SCORE MAP
create table if not exists public.satisfaction_map (label satisfaction_enum primary key, score int);
insert into public.satisfaction_map (label, score)
values ('Bad',1),('Low-Medium',2),('Medium',3),('Good',4),('Excellent',5)
on conflict (label) do nothing;

-- ANALYTICS VIEWS
drop view if exists public.v_day_numeric cascade;
create view public.v_day_numeric as
select
  d.*,
  sm.score as satisfaction_score,
  case d.sport_intensity
    when 'No' then 0 when 'Low' then 1 when 'Medium' then 2 when 'High' then 3 end as sport_intensity_score,
  case d.hydration
    when 'Bad' then 0 when 'Low' then 1 when 'Medium' then 2 when 'Good' then 3 end as hydration_score,
  (coalesce(d.scan_body,0) + coalesce(d.scan_mind,0) + coalesce(d.energy_sleep,0) + coalesce(d.energy_food,0))::numeric / 4.0 as day_energy_composite,
  (case when nullif(trim(d.contemplation_raw), '') is not null and lower(d.contemplation_raw) <> 'no' then 1 else 0 end) as contemplation_present
from public.days d
left join public.satisfaction_map sm on sm.label = d.satisfaction;

drop view if exists public.v_cycle_summary cascade;
create view public.v_cycle_summary as
select
  user_id, cycle_no,
  count(*) as days_count,
  avg(satisfaction_score)::numeric(5,2) as avg_satisfaction,
  avg(day_energy_composite)::numeric(5,2) as avg_energy,
  avg(hours_slept)::numeric(5,2) as avg_sleep,
  avg(sport_intensity_score)::numeric(5,2) as avg_sport,
  avg(hydration_score)::numeric(5,2) as avg_hydration,
  avg(contemplation_present)::numeric(5,2) as contemplation_ratio,
  percentile_cont(0.5) within group (order by bedtime_hour_decimal) as p50_bedtime,
  percentile_cont(0.5) within group (order by waking_hour_decimal) as p50_waking
from public.v_day_numeric
group by user_id, cycle_no
order by cycle_no desc;
```

---

## 🧩 Mapping Rules for the Notion → Supabase Sync

| Notion Field | Supabase Column | Transform |
|---------------|-----------------|------------|
| Day | day_date | Parse string “September 29, 2025” → date |
| Scan Body /10 | scan_body | number (0–10) |
| Scan Mind/10 | scan_mind | number (0–10) |
| Waking hour | waking_time | decimal hour → `make_time(floor(x), (x-floor(x))*60, 0)` |
| Heure de couché | bedtime | same decimal → `time` |
| Hours slept | hours_slept | number |
| Energy (Sleep)/10 | energy_sleep | number (0–10) |
| Sleep score justification | sleep_justification | text |
| Meal (Text desc) | meal_text | text |
| Energy (Food)/10 | energy_food | number (0–10) |
| Food score justification | food_justification | text |
| Sport Intensity | sport_intensity | map `Yes` → `Medium` |
| Sports | sports | text |
| Hydration | hydration | map `Bad` → `Low` (or keep `Bad` in enum) |
| Work toward personal goals | work_progress | parse string (“Low (< 4)”, “Medium (4 < ... < 8)”, “High (> 8)”) |
| Work done | work_done | text |
| Contemplation | contemplation_raw | store raw text; derive `contemplation_present` in view |
| Satisfaction | satisfaction | direct map |
| Satisfaction justification | satisfaction_justification | text |
| Week | week | extract number from “Week 2” |
| Cycle N°_ | cycle_no | extract number from “Cycle 4” |

---

## 🔧 Environment Variables

### Supabase Edge Functions
```
SUPABASE_URL=...
SUPABASE_SERVICE_ROLE_KEY=...
NOTION_API_KEY=...
NOTION_DATABASE_ID=...     # optional if per-profile
```

### Next.js / Vercel
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...

SUPABASE_SERVICE_ROLE_KEY=...
NOTION_API_KEY=...
NOTION_DATABASE_ID=...
```

---

## 🕒 Cron Schedules

| Function | Frequency | Description |
|-----------|------------|-------------|
| `notion_sync` | */15 * * * * | Pull new/edited rows from Notion |
| `compute_cycle_metrics` | 0 2 * * * | Recompute correlations nightly |

---

## 🧱 Backfill & Verification

1. Insert your profile (if not present):  
   ```sql
   insert into public.profiles (user_id, notion_database_id)
   values ('<YOUR_USER_ID>', '<YOUR_NOTION_DB_ID>')
   on conflict (user_id) do update set notion_database_id = excluded.notion_database_id;
   ```

2. Run the `notion_sync` function once (it will import all history).  
3. Verify with:  
   ```sql
   select day_date, scan_body, satisfaction, hydration, work_progress
   from public.days order by day_date desc limit 10;
   ```

4. If successful, schedule automatic sync.

---

## ✅ Summary of Adjustments Made

| Area | Original | Updated for Alignment |
|-------|-----------|-----------------------|
| Hydration | `Low/Medium/Good` | Added `Bad` |
| Work toward goals | `boolean` | Enum (`No/Low/Medium/High`) |
| Contemplation | Enum | Raw text + derived presence boolean |
| Waking/Bedtime | HH:MM string | Decimal → converted to time |
| Week/Cycle | numeric | Extracted from “Week N” / “Cycle N” strings |

---

This configuration ensures **1:1 consistency** between your Notion Life Tracking data and Supabase analytics backend.
