export interface OrderHistoryItem {
  id: string;
  name: string;
  unitPrice: number;
  quantity: number;
  notes: string | null;
}

export interface OrderHistoryEntry {
  id: string;
  tableNumber: number;
  peopleCount: number;
  status: "CLOSED";
  createdAt: string;
  closedAt: string;
  items: OrderHistoryItem[];
  total: number;
}

export interface OrderHistoryFilters {
  dateFrom?: string;
  dateTo?: string;
  tableNumber?: number;
}
