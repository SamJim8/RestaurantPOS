create or replace function public.seed_demo_restaurant(p_owner_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  demo_restaurant_id uuid;
  demo_table_count constant integer := 6;
begin
  if p_owner_id is null then
    raise exception 'A demo account owner is required.' using errcode = '22023';
  end if;

  select restaurant.id
  into demo_restaurant_id
  from public.restaurants as restaurant
  where restaurant.owner_id = p_owner_id;

  if demo_restaurant_id is not null then
    delete from public.restaurant_order_items as order_item
    using public.restaurant_orders as restaurant_order
    where order_item.order_id = restaurant_order.id
      and restaurant_order.restaurant_id = demo_restaurant_id;

    delete from public.restaurant_orders
    where restaurant_id = demo_restaurant_id;

    delete from public.restaurant_tables
    where restaurant_id = demo_restaurant_id;

    delete from public.menu_products
    where restaurant_id = demo_restaurant_id;

    delete from public.menu_categories
    where restaurant_id = demo_restaurant_id;

    delete from public.restaurants
    where id = demo_restaurant_id;
  end if;

  insert into public.restaurants (owner_id, name)
  values (p_owner_id, 'Restaurante Demo')
  returning id into demo_restaurant_id;

  insert into public.restaurant_tables (restaurant_id, table_number)
  select demo_restaurant_id, numbers.table_number
  from generate_series(1, demo_table_count) as numbers(table_number);

  insert into public.menu_categories (restaurant_id, name)
  values
    (demo_restaurant_id, 'Bebidas'),
    (demo_restaurant_id, 'Desayunos'),
    (demo_restaurant_id, 'Platos fuertes'),
    (demo_restaurant_id, 'Postres');

  insert into public.menu_products (restaurant_id, category_id, name, price)
  select demo_restaurant_id, category.id, seeded_product.name, seeded_product.price
  from (values
    ('Bebidas', 'Café pasado', 1.50::numeric),
    ('Bebidas', 'Jugo de naranjilla', 2.25::numeric),
    ('Desayunos', 'Bolón de verde', 3.50::numeric),
    ('Desayunos', 'Tigrillo', 4.50::numeric),
    ('Platos fuertes', 'Encebollado', 5.50::numeric),
    ('Platos fuertes', 'Seco de pollo', 6.50::numeric),
    ('Postres', 'Flan casero', 2.50::numeric)
  ) as seeded_product(category_name, name, price)
  join public.menu_categories as category
    on category.restaurant_id = demo_restaurant_id
    and category.name = seeded_product.category_name;
end;
$$;

revoke all on function public.seed_demo_restaurant(uuid) from public, anon, authenticated;

create or replace function public.restore_demo_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.demo_account_owners as demo
    where demo.user_id = (select auth.uid())
  ) then
    raise exception 'This account is not configured as a demo account.'
      using errcode = '42501';
  end if;

  perform public.seed_demo_restaurant((select auth.uid()));
end;
$$;

revoke all on function public.restore_demo_account() from public, anon;
grant execute on function public.restore_demo_account() to authenticated;

do $$
declare
  demo_user_id uuid;
begin
  select auth_user.id
  into demo_user_id
  from auth.users as auth_user
  where lower(auth_user.email) = 'demo@pos.com'
  limit 1;

  if demo_user_id is not null then
    insert into public.demo_account_owners (user_id)
    values (demo_user_id)
    on conflict (user_id) do nothing;

    if not exists (
      select 1 from public.restaurants as restaurant
      where restaurant.owner_id = demo_user_id
    ) then
      perform public.seed_demo_restaurant(demo_user_id);
    end if;
  end if;
end;
$$;
