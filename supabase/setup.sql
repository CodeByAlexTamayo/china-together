-- =================================================================
-- China, together: shared plan database (run once in Supabase → SQL Editor)
-- BEFORE RUNNING: replace the two e-mail addresses at the bottom.
-- Safe to run again: it only creates what is missing.
-- =================================================================

-- Who may use the plan (only these addresses can read or write)
create table if not exists public.members (
  email    text primary key check (email = lower(email)),
  initials text not null unique check (initials in ('AT', 'NL'))
);

-- The plan itself: one row, the whole plan as JSON, with a version number
-- so two saves at the same moment can't silently overwrite each other.
create table if not exists public.plans (
  id         text primary key,
  data       jsonb not null,
  version    integer not null default 1,
  updated_by text,
  updated_at timestamptz not null default now()
);

-- "Is the signed-in person on the trip list?"
create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where email = lower(auth.jwt() ->> 'email'));
$$;

alter table public.members enable row level security;
alter table public.plans   enable row level security;

drop policy if exists "members read members" on public.members;
create policy "members read members" on public.members for select to authenticated using (public.is_member());

drop policy if exists "members read plans"   on public.plans;
drop policy if exists "members create plans" on public.plans;
drop policy if exists "members update plans" on public.plans;
create policy "members read plans"   on public.plans for select to authenticated using (public.is_member());
create policy "members create plans" on public.plans for insert to authenticated with check (public.is_member());
create policy "members update plans" on public.plans for update to authenticated using (public.is_member()) with check (public.is_member());
-- (no delete policy: nobody can delete the plan from the website)

-- Not signed in = no access at all
revoke all on public.members, public.plans from anon;

-- Live updates
do $$ begin
  alter publication supabase_realtime add table public.plans;
exception when duplicate_object then null; end $$;

-- ↓↓↓ PUT YOUR TWO REAL E-MAIL ADDRESSES HERE (lowercase) ↓↓↓
insert into public.members (email, initials) values
  ('alex@example.com', 'AT'),
  ('nico@example.com', 'NL')
on conflict (initials) do update set email = excluded.email;
