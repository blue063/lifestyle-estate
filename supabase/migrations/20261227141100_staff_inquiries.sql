-- Deliberately separate explicit staff messages from AI conversations and booking inventory.
create table estate.inquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  email text not null check (length(email) between 3 and 254),
  message text not null check (length(message) between 1 and 1200),
  villa text not null default '' check (villa in ('', 'rung', 'rapee')),
  done boolean not null default false
);
alter table estate.inquiries enable row level security;
revoke all on estate.inquiries from public, anon, authenticated;
create index inquiries_recent on estate.inquiries(created_at desc, id);
