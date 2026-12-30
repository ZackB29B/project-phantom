-- RIVERS TEST: schéma de test séparé, sans modification de zm_users.
-- À exécuter dans Supabase > SQL Editor. Ce script peut être relancé sans effacer les comptes.

create table if not exists public.rivers_test_users (
  username text not null,
  username_key text not null,
  salt text not null,
  password_hash text not null,
  data jsonb not null default '{}'::jsonb,
  last_seen_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.rivers_test_users add column if not exists username text;
alter table public.rivers_test_users add column if not exists username_key text;
alter table public.rivers_test_users add column if not exists salt text;
alter table public.rivers_test_users add column if not exists password_hash text;
alter table public.rivers_test_users add column if not exists data jsonb not null default '{}'::jsonb;
alter table public.rivers_test_users add column if not exists last_seen_at timestamptz;
alter table public.rivers_test_users add column if not exists created_at timestamptz not null default now();

update public.rivers_test_users
set username_key = lower(username)
where (username_key is null or btrim(username_key) = '') and username is not null;

create unique index if not exists rivers_test_users_username_key_uidx
  on public.rivers_test_users (username_key);

alter table public.rivers_test_users enable row level security;
revoke all on table public.rivers_test_users from anon, authenticated;
grant select, insert, update, delete on table public.rivers_test_users to service_role;
