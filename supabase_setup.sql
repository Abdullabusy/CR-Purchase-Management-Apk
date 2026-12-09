-- Run this once in your Supabase project's SQL Editor
-- (Project: twhoudlrhimsklsjiijl)

create table if not exists public.app_state (
  id text primary key,
  payload jsonb not null,
  app_version text,
  updated_at timestamptz not null default now()
);

-- Row Level Security: this app has its own in-app login (not Supabase Auth),
-- so the anon/publishable key needs direct read+write to this one table.
-- This means ANYONE with your publishable key can read/write this table --
-- acceptable only because it holds no secrets beyond what's already in the
-- app's own login system. Do not reuse this table or this permissive policy
-- for anything more sensitive.
alter table public.app_state enable row level security;

create policy "anon can read app_state"
  on public.app_state for select
  using (true);

create policy "anon can insert app_state"
  on public.app_state for insert
  with check (true);

create policy "anon can update app_state"
  on public.app_state for update
  using (true);

-- Turn on Realtime broadcasts for this table
alter publication supabase_realtime add table public.app_state;

-- Seed the single shared row (the app will also do this itself on first run)
insert into public.app_state (id, payload)
values ('shared_state', '{}'::jsonb)
on conflict (id) do nothing;
