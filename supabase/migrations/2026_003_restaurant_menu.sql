create table public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 60),
  created_at timestamptz not null default now(),
  unique (restaurant_id, name),
  unique (restaurant_id, id)
);

create table public.menu_products (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  category_id uuid not null,
  name text not null check (char_length(trim(name)) between 1 and 100),
  price numeric(10, 2) not null check (price > 0),
  is_available boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (restaurant_id, name),
  foreign key (restaurant_id, category_id)
    references public.menu_categories (restaurant_id, id) on delete restrict
);

alter table public.menu_categories enable row level security;
alter table public.menu_products enable row level security;
grant select, insert, update on public.menu_categories, public.menu_products to authenticated;

create policy "Owners can view their menu categories"
  on public.menu_categories for select to authenticated
  using (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_categories.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ));

create policy "Owners can create their menu categories"
  on public.menu_categories for insert to authenticated
  with check (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_categories.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ));

create policy "Owners can update their menu categories"
  on public.menu_categories for update to authenticated
  using (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_categories.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_categories.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ));

create policy "Owners can view their menu products"
  on public.menu_products for select to authenticated
  using (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_products.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ));

create policy "Owners can create their menu products"
  on public.menu_products for insert to authenticated
  with check (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_products.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ));

create policy "Owners can update their menu products"
  on public.menu_products for update to authenticated
  using (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_products.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = menu_products.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ));
