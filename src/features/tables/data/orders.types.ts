import type { OrderItem } from "../types/order.types";

export interface RestaurantOrderRow {
  id: string;
  table_id: string;
  table_number: number;
  people_count: number;
  created_at: string;
  status: string;
}

export interface RestaurantOrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number | string;
  quantity: number;
  notes: string | null;
}

export interface RestaurantOrderItemInput {
  product_id: string;
  product_name: string;
  unit_price: number;
  quantity: number;
  notes: string | null;
}

export interface CreateRestaurantOrderInput {
  restaurantId: string;
  tableId: string;
  tableNumber: number;
  peopleCount: number;
  items: OrderItem[];
}
