create table if not exists public.restaurant_tables (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_number integer not null check (table_number > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (restaurant_id, table_number)
);

alter table public.restaurant_tables enable row level security;
grant select, insert, update on table public.restaurant_tables to authenticated;

create policy "Owners can view their restaurant tables"
  on public.restaurant_tables for select to authenticated
  using (
    exists (
      select 1 from public.restaurants as restaurant
      where restaurant.id = restaurant_tables.restaurant_id
        and restaurant.owner_id = (select auth.uid())
    )
  );

create policy "Owners can create their restaurant tables"
  on public.restaurant_tables for insert to authenticated
  with check (
    exists (
      select 1 from public.restaurants as restaurant
      where restaurant.id = restaurant_tables.restaurant_id
        and restaurant.owner_id = (select auth.uid())
    )
  );

create policy "Owners can update their restaurant tables"
  on public.restaurant_tables for update to authenticated
  using (
    exists (
      select 1 from public.restaurants as restaurant
      where restaurant.id = restaurant_tables.restaurant_id
        and restaurant.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.restaurants as restaurant
      where restaurant.id = restaurant_tables.restaurant_id
        and restaurant.owner_id = (select auth.uid())
    )
  );

create or replace function public.create_restaurant_with_tables(
  p_name text,
  p_table_count integer
)
returns setof public.restaurants
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_restaurant public.restaurants;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;

  if p_name is null or char_length(trim(p_name)) not between 1 and 100 then
    raise exception 'Restaurant name must contain between 1 and 100 characters.'
      using errcode = '22023';
  end if;

  if p_table_count is null or p_table_count not between 1 and 100 then
    raise exception 'Initial table count must be between 1 and 100.'
      using errcode = '22023';
  end if;

  insert into public.restaurants (owner_id, name)
  values ((select auth.uid()), trim(p_name))
  returning * into created_restaurant;

  insert into public.restaurant_tables (restaurant_id, table_number)
  select created_restaurant.id, numbers.table_number
  from generate_series(1, p_table_count) as numbers(table_number);

  return next created_restaurant;
end;
$$;

revoke all on function public.create_restaurant_with_tables(text, integer) from public, anon;
grant execute on function public.create_restaurant_with_tables(text, integer) to authenticated;
