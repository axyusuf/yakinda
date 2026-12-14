-- Yakında — ilk şema.
-- Tüm erişim sunucu tarafında service role ile yapılır. Tablolarda RLS AÇIK ve hiçbir politika YOK:
-- anon/authenticated anahtarlarla hiçbir satır okunamaz/yazılamaz (en sıkı varsayılan).

create extension if not exists pgcrypto;

create table if not exists public.users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  password_hash text not null,
  plan text not null default 'esnaf' check (plan in ('free','esnaf','pro','ajans')),
  trial_ends_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.sessions (
  id text primary key, -- sha256(token)
  user_id uuid not null references public.users(id) on delete cascade,
  kind text not null check (kind in ('web','mobile')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists sessions_user_idx on public.sessions(user_id);

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  cid text not null,
  place_id text,
  name text not null,
  category text,
  address text,
  city text not null,
  lat double precision not null,
  lng double precision not null,
  listing jsonb not null,
  tone text not null default 'samimi' check (tone in ('samimi','resmi','enerjik')),
  signature text not null default '',
  grid_size int not null default 7 check (grid_size in (3,5,7,9)),
  radius_km double precision not null default 2 check (radius_km between 0.5 and 5),
  checklist jsonb not null default '{}'::jsonb,
  reviews_task_id text,
  reviews_synced_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists locations_user_idx on public.locations(user_id);

create table if not exists public.keywords (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  text text not null,
  created_at timestamptz not null default now()
);
create index if not exists keywords_location_idx on public.keywords(location_id);

create table if not exists public.scans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  location_id uuid references public.locations(id) on delete cascade,
  keyword text not null,
  grid_size int not null,
  radius_km double precision not null,
  zoom int not null,
  center_lat double precision not null,
  center_lng double precision not null,
  target_cid text not null,
  target jsonb not null,
  status text not null check (status in ('queued','running','pending','done','failed')),
  mode text not null check (mode in ('live','standard')),
  is_public boolean not null default false,
  lead_email text,
  ip_hash text,
  avg_rank double precision,
  top3_pct int,
  found_pct int,
  competitors jsonb not null default '[]'::jsonb,
  cost_usd double precision not null default 0,
  error text,
  created_at timestamptz not null default now(),
  finished_at timestamptz
);
create index if not exists scans_location_idx on public.scans(location_id, created_at desc);
create index if not exists scans_status_idx on public.scans(status);
create index if not exists scans_user_idx on public.scans(user_id);

create table if not exists public.scan_points (
  id uuid primary key default gen_random_uuid(),
  scan_id uuid not null references public.scans(id) on delete cascade,
  idx int not null,
  "row" int not null,
  col int not null,
  lat double precision not null,
  lng double precision not null,
  rank int,
  top jsonb not null default '[]'::jsonb,
  task_id text,
  status text not null check (status in ('pending','done')),
  created_at timestamptz not null default now()
);
create index if not exists scan_points_scan_idx on public.scan_points(scan_id, idx);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  source_id text not null,
  author text not null,
  rating int not null check (rating between 1 and 5),
  text text not null default '',
  published_at timestamptz,
  owner_answer text,
  status text not null check (status in ('new','draft','approved','published','skipped')),
  draft_text text,
  draft_model text,
  created_at timestamptz not null default now(),
  unique (location_id, source_id)
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  location_id uuid not null references public.locations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  month text not null,
  scheduled_for date not null,
  kind text not null check (kind in ('teklif','guncelleme','etkinlik')),
  title text not null,
  body text not null,
  cta text not null default '',
  status text not null check (status in ('draft','scheduled','published')),
  model text,
  created_at timestamptz not null default now()
);
create index if not exists posts_location_month_idx on public.posts(location_id, month);

create table if not exists public.usage (
  id uuid primary key default gen_random_uuid(),
  month text not null,
  day text not null,
  user_id uuid references public.users(id) on delete set null,
  kind text not null,
  calls int not null default 0,
  cost_usd double precision not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists usage_month_idx on public.usage(month);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  day text not null,
  key text not null,
  created_at timestamptz not null default now()
);
create index if not exists events_lookup_idx on public.events(kind, day, key);

create table if not exists public.outbox (
  id uuid primary key default gen_random_uuid(),
  "to" text not null,
  subject text not null,
  html text not null,
  created_at timestamptz not null default now()
);

-- RLS: hepsi açık, politika yok → istemci anahtarlarıyla erişim tamamen kapalı.
do $$
declare t text;
begin
  foreach t in array array['users','sessions','locations','keywords','scans','scan_points','reviews','posts','usage','events','outbox']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;
