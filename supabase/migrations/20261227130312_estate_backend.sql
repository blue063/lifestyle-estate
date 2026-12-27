-- All access is through the estate Edge Function. No client or PostgREST grants.
create extension if not exists supabase_vault with schema vault;
create schema estate;
revoke all on schema estate from public, anon, authenticated;

create table estate.admins (
  email text primary key check (email = lower(trim(email))),
  user_id uuid unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table estate.settings (
  id boolean primary key default true check(id),
  revision integer not null default 1,
  site jsonb not null default '{}',
  assistant jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
insert into estate.settings default values;

create table estate.requests (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('LE-' || upper(left(replace(gen_random_uuid()::text,'-',''),12))),
  created_at timestamptz not null default now(),
  guest text not null check (length(guest) between 1 and 100),
  email text not null check (length(email) between 3 and 254),
  villa text not null check (villa in ('rung', 'rapee')),
  arrival date not null,
  departure date not null check (departure > arrival and departure - arrival <= 365),
  guests smallint not null check (guests between 1 and 50),
  total_thb integer not null check(total_thb > 0),
  status text not null default 'new' check(status in ('new','contacted','confirmed','declined','cancelled')),
  updated_at timestamptz not null default now()
);
create index requests_recent on estate.requests (created_at desc, id);
create index requests_availability on estate.requests(villa, departure, arrival) where status='confirmed';

-- One inventory row per confirmed night. A unique key resolves concurrent confirmations.
create table estate.nights (
  villa text not null check (villa in ('rung','rapee')),
  stay_date date not null,
  request_id uuid not null references estate.requests(id) on delete cascade,
  primary key(villa, stay_date)
);
create index nights_request on estate.nights(request_id);

-- Aggregates only. Chat text, email, referral URLs and visitor IDs never enter metrics.
create table estate.metrics (
  day date not null default (now() at time zone 'Asia/Bangkok')::date,
  event text not null check (event in ('page','villa','search','open_chat','reply','request','chat_error')),
  villa text not null default '' check (villa in ('','rung','rapee')),
  lang text not null check(lang in ('en','th','ru','zh')),
  hits integer not null default 1,
  primary key(day, event, villa, lang)
);
create table estate.quotas (
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key(bucket, window_start)
);
create index quotas_expiry on estate.quotas(window_start);
create table estate.audit (
  created_at timestamptz not null default now(),
  actor uuid not null,
  action text not null,
  ref text
);
create index audit_recent on estate.audit(created_at desc);
alter table estate.admins enable row level security;
alter table estate.settings enable row level security;
alter table estate.requests enable row level security;
alter table estate.nights enable row level security;
alter table estate.metrics enable row level security;
alter table estate.quotas enable row level security;
alter table estate.audit enable row level security;
revoke all on all tables in schema estate from public, anon, authenticated;
