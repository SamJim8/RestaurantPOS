import { supabase } from "../../shared/lib/supabase";
import type { MenuCategory, MenuProduct } from "./menu.types";

export const loadMenu = async (restaurantId: string) => {
  if (!supabase) throw new Error("Supabase no está configurado.");
  const [categoriesResult, productsResult] = await Promise.all([
    supabase.from("menu_categories").select("id, restaurant_id, name").eq("restaurant_id", restaurantId).order("name"),
    supabase.from("menu_products").select("id, restaurant_id, category_id, name, price, is_available").eq("restaurant_id", restaurantId).order("name")
  ]);
  if (categoriesResult.error) throw categoriesResult.error;
  if (productsResult.error) throw productsResult.error;
  return {
    categories: (categoriesResult.data ?? []) as MenuCategory[],
    products: (productsResult.data ?? []).map((product) => ({ ...product, price: Number(product.price) })) as MenuProduct[]
  };
};
