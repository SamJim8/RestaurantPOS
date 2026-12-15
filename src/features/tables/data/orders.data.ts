import { supabase } from "../../../shared/lib/supabase";
import type {
  ActiveOrderStatus,
  Order,
  OrderItem,
  OrderStatusUpdate
} from "../types/order.types";
import type {
  CreateRestaurantOrderInput,
  RestaurantOrderItemInput,
  RestaurantOrderItemRow,
  RestaurantOrderRow
} from "./orders.types";

const isActiveOrderStatus = (status: string): status is ActiveOrderStatus =>
  status === "IN_PREPARATION" || status === "DISPATCHED";

export const loadActiveOrders = async (restaurantId: string): Promise<Record<string, Order>> => {
  if (!supabase) throw new Error("Supabase no está configurado.");
  const { data: orderData, error: orderError } = await supabase
    .from("restaurant_orders")
    .select("id, table_id, table_number, people_count, created_at, status")
    .eq("restaurant_id", restaurantId)
    .is("closed_at", null);
  if (orderError) throw orderError;

  const orderRows = (orderData ?? []) as RestaurantOrderRow[];
  if (orderRows.length === 0) return {};

  const { data: itemData, error: itemError } = await supabase
    .from("restaurant_order_items")
    .select("id, order_id, product_id, product_name, unit_price, quantity, notes")
    .in("order_id", orderRows.map((order) => order.id))
    .order("line_number");
  if (itemError) throw itemError;

  const orderItems = (itemData ?? []) as RestaurantOrderItemRow[];
  const itemsByOrderId = new Map<string, OrderItem[]>();
  orderItems.forEach((row) => {
    const items = itemsByOrderId.get(row.order_id) ?? [];
    items.push({
      productId: row.product_id ?? row.id,
      name: row.product_name,
      unitPrice: Number(row.unit_price),
      quantity: row.quantity,
      notes: row.notes ?? ""
    });
    itemsByOrderId.set(row.order_id, items);
  });

  return Object.fromEntries(orderRows.map((row) => {
    if (!isActiveOrderStatus(row.status)) throw new Error("El pedido tiene un estado desconocido.");
    const order: Order = {
      id: row.id,
      tableId: row.table_id,
      tableNumber: row.table_number,
      createdAt: row.created_at,
      peopleCount: row.people_count,
      status: row.status,
      items: itemsByOrderId.get(row.id) ?? []
    };
    return [row.table_id, order];
  }));
};

export const createRestaurantOrder = async (input: CreateRestaurantOrderInput): Promise<string> => {
  if (!supabase) throw new Error("Supabase no está configurado.");
  const orderItems: RestaurantOrderItemInput[] = input.items.map((item) => ({
    product_id: item.productId,
    product_name: item.name,
    unit_price: item.unitPrice,
    quantity: item.quantity,
    notes: item.notes?.trim() || null
  }));
  const { data, error } = await supabase.rpc("create_restaurant_order", {
    p_restaurant_id: input.restaurantId,
    p_table_id: input.tableId,
    p_table_number: input.tableNumber,
    p_people_count: input.peopleCount,
    p_items: orderItems
  });
  if (error) {
    if (error.code === "23505") throw new Error("La mesa ya tiene un pedido activo.");
    if (error.message.includes("Product details changed")) {
      throw new Error("El menú cambió. Actualiza la página y vuelve a crear el pedido.");
    }
    if (error.message.includes("The table number changed")) {
      throw new Error("El número de mesa cambió. Actualiza la página e inténtalo de nuevo.");
    }
    if (error.message.includes("The table is unavailable")) {
      throw new Error("La mesa ya no está disponible. Actualiza el tablero.");
    }
    throw new Error("No se pudo guardar el pedido. Verifica la conexión e inténtalo de nuevo.");
  }
  if (typeof data !== "string") throw new Error("No se recibió la confirmación del pedido.");
  return data;
};

export const updateRestaurantOrderStatus = async (orderId: string, status: OrderStatusUpdate) => {
  if (!supabase) throw new Error("Supabase no está configurado.");
  const { error } = await supabase.rpc("update_restaurant_order_status", {
    p_order_id: orderId,
    p_status: status
  });
  if (error) throw new Error(error.message);
};
