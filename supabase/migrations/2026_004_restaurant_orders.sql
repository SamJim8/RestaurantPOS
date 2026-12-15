alter table public.restaurant_tables
  add constraint restaurant_tables_restaurant_id_id_key unique (restaurant_id, id);

create table public.restaurant_orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants (id) on delete cascade,
  table_id uuid not null,
  table_number integer not null check (table_number > 0),
  people_count integer not null check (people_count > 0),
  status text not null default 'IN_PREPARATION'
    check (status in ('IN_PREPARATION', 'DISPATCHED', 'CLOSED')),
  created_at timestamptz not null default now(),
  closed_at timestamptz,
  unique (restaurant_id, id),
  foreign key (restaurant_id, table_id)
    references public.restaurant_tables (restaurant_id, id) on delete restrict,
  check ((status = 'CLOSED') = (closed_at is not null))
);

create unique index restaurant_orders_one_open_per_table
  on public.restaurant_orders (table_id)
  where closed_at is null;

create table public.restaurant_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.restaurant_orders (id) on delete cascade,
  line_number integer not null check (line_number > 0),
  product_id uuid references public.menu_products (id) on delete set null,
  product_name text not null check (char_length(trim(product_name)) between 1 and 100),
  unit_price numeric(10, 2) not null check (unit_price > 0),
  quantity integer not null check (quantity > 0),
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  unique (order_id, line_number)
);

alter table public.restaurant_orders enable row level security;
alter table public.restaurant_order_items enable row level security;
grant select on public.restaurant_orders, public.restaurant_order_items to authenticated;

create policy "Owners can view their restaurant orders"
  on public.restaurant_orders for select to authenticated
  using (exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = restaurant_orders.restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ));

create policy "Owners can view their restaurant order items"
  on public.restaurant_order_items for select to authenticated
  using (exists (
    select 1 from public.restaurant_orders restaurant_order
    join public.restaurants restaurant on restaurant.id = restaurant_order.restaurant_id
    where restaurant_order.id = restaurant_order_items.order_id
      and restaurant.owner_id = (select auth.uid())
  ));

create or replace function public.create_restaurant_order(
  p_restaurant_id uuid,
  p_table_id uuid,
  p_table_number integer,
  p_people_count integer,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  created_order_id uuid;
  selected_table public.restaurant_tables;
  selected_product public.menu_products;
  requested_item jsonb;
  requested_quantity integer;
  requested_notes text;
  requested_product_name text;
  requested_unit_price numeric(10, 2);
  requested_line_number integer := 0;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.restaurants restaurant
    where restaurant.id = p_restaurant_id
      and restaurant.owner_id = (select auth.uid())
  ) then
    raise exception 'Restaurant access denied.' using errcode = '42501';
  end if;

  if p_people_count is null or p_people_count < 1 then
    raise exception 'People count must be positive.' using errcode = '22023';
  end if;

  if p_table_number is null or p_table_number < 1 then
    raise exception 'Table number is invalid.' using errcode = '22023';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be an array.' using errcode = '22023';
  end if;

  if jsonb_array_length(p_items) < 1 then
    raise exception 'An order must contain at least one item.' using errcode = '22023';
  end if;

  select * into selected_table
  from public.restaurant_tables restaurant_table
  where restaurant_table.id = p_table_id
    and restaurant_table.restaurant_id = p_restaurant_id
    and restaurant_table.is_active
  for update;

  if not found then
    raise exception 'The table is unavailable.' using errcode = '22023';
  end if;

  if selected_table.table_number <> p_table_number then
    raise exception 'The table number changed. Refresh and try again.' using errcode = '22023';
  end if;

  insert into public.restaurant_orders (
    restaurant_id, table_id, table_number, people_count
  ) values (
    p_restaurant_id, selected_table.id, selected_table.table_number, p_people_count
  ) returning id into created_order_id;

  for requested_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(requested_item) <> 'object' then
      raise exception 'Order item is invalid.' using errcode = '22023';
    end if;

    requested_quantity := coalesce((requested_item ->> 'quantity')::integer, 0);
    requested_notes := nullif(trim(requested_item ->> 'notes'), '');
    requested_product_name := requested_item ->> 'product_name';
    requested_unit_price := coalesce((requested_item ->> 'unit_price')::numeric, 0);
    if requested_quantity < 1 then
      raise exception 'Item quantity must be positive.' using errcode = '22023';
    end if;
    if requested_notes is not null and char_length(requested_notes) > 500 then
      raise exception 'Item notes cannot exceed 500 characters.' using errcode = '22023';
    end if;

    select * into selected_product
    from public.menu_products product
    where product.id = (requested_item ->> 'product_id')::uuid
      and product.restaurant_id = p_restaurant_id
      and product.is_available;

    if not found then
      raise exception 'A product is unavailable or does not belong to this restaurant.'
        using errcode = '22023';
    end if;

    if requested_product_name is null or selected_product.name <> requested_product_name
      or selected_product.price <> requested_unit_price then
      raise exception 'Product details changed. Refresh the menu and try again.'
        using errcode = '22023';
    end if;

    requested_line_number := requested_line_number + 1;

    insert into public.restaurant_order_items (
      order_id, line_number, product_id, product_name, unit_price, quantity, notes
    ) values (
      created_order_id,
      requested_line_number,
      selected_product.id,
      selected_product.name,
      selected_product.price,
      requested_quantity,
      requested_notes
    );
  end loop;

  return created_order_id;
end;
$$;

revoke all on function public.create_restaurant_order(uuid, uuid, integer, integer, jsonb) from public, anon;
grant execute on function public.create_restaurant_order(uuid, uuid, integer, integer, jsonb) to authenticated;

create or replace function public.update_restaurant_order_status(
  p_order_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status text;
  order_restaurant_id uuid;
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required.' using errcode = '42501';
  end if;

  select restaurant_order.status, restaurant_order.restaurant_id
  into current_status, order_restaurant_id
  from public.restaurant_orders restaurant_order
  join public.restaurants restaurant on restaurant.id = restaurant_order.restaurant_id
  where restaurant_order.id = p_order_id
    and restaurant.owner_id = (select auth.uid())
  for update of restaurant_order;

  if not found then
    raise exception 'Order not found.' using errcode = '42501';
  end if;

  if not ((current_status = 'IN_PREPARATION' and p_status = 'DISPATCHED')
    or (current_status = 'DISPATCHED' and p_status = 'CLOSED')) then
    raise exception 'Invalid order status transition.' using errcode = '22023';
  end if;

  update public.restaurant_orders
  set status = p_status,
      closed_at = case when p_status = 'CLOSED' then now() else null end
  where id = p_order_id and restaurant_id = order_restaurant_id;
end;
$$;

revoke all on function public.update_restaurant_order_status(uuid, text) from public, anon;
grant execute on function public.update_restaurant_order_status(uuid, text) to authenticated;

create or replace function public.prevent_table_deactivation_with_open_order()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.is_active and not new.is_active and exists (
    select 1 from public.restaurant_orders restaurant_order
    where restaurant_order.restaurant_id = old.restaurant_id
      and restaurant_order.table_id = old.id
      and restaurant_order.closed_at is null
  ) then
    raise exception 'A table with an open order cannot be deactivated.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger prevent_table_deactivation_with_open_order
  before update of is_active on public.restaurant_tables
  for each row execute function public.prevent_table_deactivation_with_open_order();
