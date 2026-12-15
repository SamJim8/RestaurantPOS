create table if not exists public.restaurants (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.restaurants enable row level security;
grant select, insert, update on table public.restaurants to authenticated;

create policy "Owners can view their restaurant"
  on public.restaurants for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "Owners can create their restaurant"
  on public.restaurants for insert to authenticated
  with check (owner_id = (select auth.uid()));

create policy "Owners can update their restaurant"
  on public.restaurants for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create table if not exists public.demo_account_owners (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.demo_account_owners enable row level security;
revoke all on table public.demo_account_owners from anon, authenticated;

create or replace function public.is_demo_account()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.demo_account_owners as demo
    where demo.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_demo_account() from public, anon;
grant execute on function public.is_demo_account() to authenticated;

create or replace function public.restore_demo_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1
    from public.demo_account_owners as demo
    where demo.user_id = (select auth.uid())
  ) then
    raise exception 'This account is not configured as a demo account.'
      using errcode = '42501';
  end if;

  -- Contains only the restaurant record. Future project data must be
  -- included explicitly in this function before it is added to the app.
  delete from public.restaurants
  where owner_id = (select auth.uid());
end;
$$;

revoke all on function public.restore_demo_account() from public, anon;
grant execute on function public.restore_demo_account() to authenticated;
