import { supabase } from "../../../shared/lib/supabase";
import type { OrderHistoryEntry, OrderHistoryFilters, OrderHistoryItem } from "./order-history.types";

interface ClosedOrderRow {
  id: string;
  table_number: number;
  people_count: number;
  status: string;
  created_at: string;
  closed_at: string | null;
}

interface ClosedOrderItemRow {
  id: string;
  order_id: string;
  product_name: string;
  unit_price: number | string;
  quantity: number;
  notes: string | null;
}

const getLocalDateStart = (dateValue: string, dayOffset = 0) => {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Date(year, month - 1, day + dayOffset).toISOString();
};

const isClosedStatus = (status: string): status is "CLOSED" => status === "CLOSED";

const mapOrderItems = (rows: ClosedOrderItemRow[]) => {
  const itemsByOrderId = new Map<string, OrderHistoryItem[]>();

  rows.forEach((row) => {
    const unitPrice = Number(row.unit_price);
    if (!Number.isFinite(unitPrice) || unitPrice <= 0 || row.quantity < 1) {
      throw new Error("El historial contiene un detalle de pedido inválido.");
    }

    const items = itemsByOrderId.get(row.order_id) ?? [];
    items.push({
      id: row.id,
      name: row.product_name,
      unitPrice,
      quantity: row.quantity,
      notes: row.notes
    });
    itemsByOrderId.set(row.order_id, items);
  });

  return itemsByOrderId;
};

export const loadOrderHistory = async (
  restaurantId: string,
  filters: OrderHistoryFilters
): Promise<OrderHistoryEntry[]> => {
  if (!supabase) throw new Error("Supabase no está configurado.");

  let orderQuery = supabase
    .from("restaurant_orders")
    .select("id, table_number, people_count, status, created_at, closed_at")
    .eq("restaurant_id", restaurantId)
    .not("closed_at", "is", null)
    .order("created_at", { ascending: false });

  if (filters.dateFrom) {
    orderQuery = orderQuery.gte("created_at", getLocalDateStart(filters.dateFrom));
  }
  if (filters.dateTo) {
    orderQuery = orderQuery.lt("created_at", getLocalDateStart(filters.dateTo, 1));
  }
  if (filters.tableNumber !== undefined) {
    orderQuery = orderQuery.eq("table_number", filters.tableNumber);
  }

  const { data: orderData, error: orderError } = await orderQuery;
  if (orderError) throw orderError;

  const orderRows = (orderData ?? []) as ClosedOrderRow[];
  if (orderRows.length === 0) return [];

  const { data: itemData, error: itemError } = await supabase
    .from("restaurant_order_items")
    .select("id, order_id, product_name, unit_price, quantity, notes")
    .in("order_id", orderRows.map((order) => order.id))
    .order("line_number");
  if (itemError) throw itemError;

  const itemsByOrderId = mapOrderItems((itemData ?? []) as ClosedOrderItemRow[]);

  return orderRows.map((row) => {
    if (!isClosedStatus(row.status) || !row.closed_at) {
      throw new Error("El historial contiene un pedido con estado inválido.");
    }

    const items = itemsByOrderId.get(row.id) ?? [];
    const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    return {
      id: row.id,
      tableNumber: row.table_number,
      peopleCount: row.people_count,
      status: row.status,
      createdAt: row.created_at,
      closedAt: row.closed_at,
      items,
      total
    };
  });
};
