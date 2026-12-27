-- Private archive. An opaque, separately generated topic carries refresh hints only.
create table estate.conversations (
  id uuid primary key default gen_random_uuid(),
  number integer generated always as identity unique,
  visitor_hash text unique not null check (length(visitor_hash) = 64),
  signal uuid not null unique default gen_random_uuid(),
  lang text not null check (lang in ('en','th','zh','ru')),
  villa text not null check (villa in ('','rung','rapee')),
  mode text not null default 'ai' check (mode in ('ai','waiting','staff','closed')),
  assigned uuid,
  revision integer not null default 0,
  last_guest bigint not null default 0,
  read_through bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index conversations_recent on estate.conversations(updated_at desc, number desc);
create table estate.chat_entries (
  id bigint generated always as identity primary key,
  room uuid not null references estate.conversations(id) on delete cascade,
  role text not null check (role in ('user','staff','model','system')),
  body text not null check (length(body) between 1 and 60000),
  topic text not null default '',
  details jsonb not null default '{}',
  actor uuid,
  ai_context boolean not null default false,
  request_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  unique (room, role, request_id)
);
create index chat_entries_room on estate.chat_entries(room,id desc);
create index chat_guest_unread on estate.chat_entries(room,id) where role='user';
create table estate.chat_staff (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique check(email=lower(trim(email))),
  created_at timestamptz not null default now()
);
alter table estate.chat_staff enable row level security;
revoke all on estate.chat_staff from public, anon, authenticated;
create view estate.chat_operators as
  select user_id,email,true as is_admin from estate.admins
  union all select user_id,email,false from estate.chat_staff;
revoke all on estate.chat_operators from public, anon, authenticated;
create table estate.chat_devices (
  endpoint text primary key check (length(endpoint) between 20 and 2048),
  owner_id uuid not null references auth.users(id) on delete cascade,
  session_id uuid not null,
  updated_at timestamptz not null default now()
);
alter table estate.conversations enable row level security;
alter table estate.chat_entries enable row level security;
alter table estate.chat_devices enable row level security;
revoke all on estate.conversations, estate.chat_entries, estate.chat_devices from public, anon, authenticated;
revoke all on sequence estate.chat_entries_id_seq, estate.conversations_number_seq from public, anon, authenticated;

-- This predicate exposes neither the admin list nor any chat data.
create function estate.live_member() returns boolean language sql stable security definer
set search_path = '' as $$
 select exists(
  select 1 from estate.chat_operators a join auth.sessions s on s.user_id=a.user_id
  where a.user_id=auth.uid() and a.email=lower(auth.jwt()->>'email')
    and s.id::text=auth.jwt()->>'session_id'
 );
$$;
revoke all on function estate.live_member() from public, anon;
grant execute on function estate.live_member() to authenticated;
create policy estate_receive_staff_events on realtime.messages for select to authenticated
 using (extension='broadcast' and (select realtime.topic())='estate-desk' and (select estate.live_member()));

-- Never broadcast a message, customer token, thread ID or other customer details.
create function estate.live_signal() returns trigger language plpgsql security definer
set search_path='' as $$
begin
 perform realtime.send('{}'::jsonb,case when new.last_guest<>old.last_guest then 'guest' else 'refresh' end,'estate-desk',true);
 if new.revision<>old.revision then
  perform realtime.send('{}'::jsonb,'refresh','estate-visit-'||new.signal::text,false);
 end if;
 return new;
exception when others then
 -- The transcript remains authoritative if the realtime service is unavailable.
 raise warning 'chat refresh unavailable';
 return new;
end;
$$;
revoke all on function estate.live_signal() from public,anon,authenticated;
create trigger estate_live_signal after update on estate.conversations
 for each row execute function estate.live_signal();
