-- Schema from ARCHITECTURE.md / CONFIGURATION_CHECKLIST.md

-- Enums
create type satisfaction_enum as enum ('Bad','Low-Medium','Medium','Good','Excellent');
create type sport_intensity_enum as enum ('No','Low','Medium','High');
create type hydration_enum as enum ('Low','Medium','Good');
create type contemplation_enum as enum ('None','Mindfulness','Writing','Vibe catching','Social','Creative','Spiritual','Nature');

-- Profiles
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  notion_database_id text,
  created_at timestamptz default now()
);

-- Raw Notion staging + sync state
create table if not exists public.notion_days_raw (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  notion_page_id text not null,
  notion_last_edited timestamptz not null,
  raw jsonb not null,
  received_at timestamptz default now()
);
create index if not exists notion_days_raw_main_idx on public.notion_days_raw (user_id, notion_page_id, notion_last_edited);

create table if not exists public.sync_state (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  last_synced_at timestamptz not null default '1970-01-01'
);

-- Normalized days
create table if not exists public.days (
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

create index if not exists days_user_date_idx on public.days (user_id, day_date);
create unique index if not exists days_user_date_unique on public.days (user_id, day_date);

-- Derived columns & satisfaction map
alter table public.days
  add column if not exists waking_hour_decimal numeric generated always as (extract(hour from waking_time) + extract(minute from waking_time)/60.0) stored,
  add column if not exists bedtime_hour_decimal numeric generated always as (extract(hour from bedtime) + extract(minute from bedtime)/60.0) stored,
  add column if not exists sleep_debt numeric generated always as (greatest(0, 8.0 - coalesce(hours_slept,0))) stored;

create table if not exists public.satisfaction_map (label satisfaction_enum primary key, score int);
insert into public.satisfaction_map (label, score) values
  ('Bad',1),('Low-Medium',2),('Medium',3),('Good',4),('Excellent',5)
on conflict (label) do nothing;

-- Views
create or replace view public.v_day_numeric as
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

create or replace view public.v_cycle_summary as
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

-- Persisted metrics
create table if not exists public.cycle_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(user_id) on delete cascade,
  cycle_no int not null,
  computed_at timestamptz default now(),
  metrics jsonb not null
);
create unique index if not exists cycle_metrics_user_cycle on public.cycle_metrics (user_id, cycle_no);

-- RLS
alter table public.profiles enable row level security;
alter table public.days enable row level security;
alter table public.notion_days_raw enable row level security;
alter table public.sync_state enable row level security;
alter table public.cycle_metrics enable row level security;

create policy if not exists "own profile" on public.profiles
  for select using (auth.uid() = user_id);

create policy if not exists "own days" on public.days
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy if not exists "own notion raw" on public.notion_days_raw
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy if not exists "own sync state" on public.sync_state
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy if not exists "own metrics" on public.cycle_metrics
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);



