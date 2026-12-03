-- OFFSET schema. Apply in Supabase SQL editor (or via the Supabase connector).

-- Cache of web-search results (parts, cases, videos, shops, specs) per vehicle + query.
create table if not exists public.search_cache (
  key text primary key,
  kind text not null,                -- parts | cases | videos | shops | specs | advisor
  vehicle text,                      -- "2024|Toyota|GR86|Premium"
  payload jsonb not null,
  sources jsonb not null default '[]',
  model text,
  created_at timestamptz not null default now()
);
create index if not exists search_cache_kind_vehicle on public.search_cache (kind, vehicle);

-- Saved build plans (anonymous device id until auth is added).
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  device_id text not null,
  name text not null,
  car jsonb,
  goals jsonb,
  config jsonb,                      -- 3D preview configuration
  items jsonb not null default '[]', -- selected parts (catalog + web)
  status text not null default 'Idea' check (status in ('Idea','Comparing','Purchased','Installed')),
  share_slug text unique,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
create index if not exists plans_device on public.plans (device_id);

-- Community case library (user-submitted builds), moderated.
create table if not exists public.cases (
  id uuid primary key default gen_random_uuid(),
  vehicle text not null,
  title text not null,
  categories text[] not null default '{}',
  styles text[] not null default '{}',
  url text,
  image text,
  video_id text,
  summary text,
  parts jsonb not null default '[]',
  cost_usd numeric,
  cost_type text,
  source text not null default 'web',  -- web | owner | shop | verified
  created_at timestamptz not null default now()
);
create index if not exists cases_vehicle on public.cases (vehicle);

alter table public.search_cache enable row level security;
alter table public.plans enable row level security;
alter table public.cases enable row level security;

-- Prototype policies: the app server talks to Supabase with the publishable key.
create policy "cache read" on public.search_cache for select to anon, authenticated using (true);
create policy "cache insert" on public.search_cache for insert to anon, authenticated with check (char_length(key) < 400);
create policy "cache update" on public.search_cache for update to anon, authenticated using (true) with check (char_length(key) < 400);
create policy "cases read" on public.cases for select to anon, authenticated using (true);
create policy "plans read" on public.plans for select to anon, authenticated using (true);
create policy "plans insert" on public.plans for insert to anon, authenticated with check (char_length(device_id) between 8 and 64);
create policy "plans update" on public.plans for update to anon, authenticated using (true) with check (char_length(device_id) between 8 and 64);
-- Before launch: add Supabase Auth, scope plans to auth.uid(), and move cache writes to a service-role key.
