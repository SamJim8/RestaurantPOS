import type { ID, ISODateString } from "../../../shared/types/common.types";

export interface OrderItem {
  productId: ID;
  name: string;
  unitPrice: number;
  quantity: number;
  notes?: string;
}

export interface Order {
  id: ID;
  tableId: ID;
  tableNumber: number;
  createdAt: ISODateString;
  peopleCount: number;
  items: OrderItem[];
}
