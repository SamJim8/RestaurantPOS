export interface MenuCategory {
  id: string;
  restaurant_id: string;
  name: string;
}

export interface MenuProduct {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  price: number;
  is_available: boolean;
}
