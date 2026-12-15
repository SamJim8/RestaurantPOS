import { useCallback, useEffect, useState, type FormEvent } from "react";
import { supabase } from "../../shared/lib/supabase";
import { loadMenu } from "./menu.data";
import type { MenuCategory, MenuProduct } from "./menu.types";
import "./menu-management.css";

type MenuManagementProps = {
  restaurantId: string;
  onMenuChanged: () => void;
};

export const MenuManagement = ({ restaurantId, onMenuChanged }: MenuManagementProps) => {
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [categoryName, setCategoryName] = useState("");
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState("");
  const [productCategoryId, setProductCategoryId] = useState("");
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [categoryDrafts, setCategoryDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const refreshMenu = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const menu = await loadMenu(restaurantId);
      setCategories(menu.categories);
      setProducts(menu.products);
      setProductCategoryId((current) => menu.categories.some((category) => category.id === current)
        ? current : menu.categories[0]?.id ?? "");
    } catch {
      setError("No se pudo cargar el menú. Verifica la migración y vuelve a intentarlo.");
    } finally {
      setLoading(false);
    }
  }, [restaurantId]);

  useEffect(() => { void refreshMenu(); }, [refreshMenu]);

  const saveCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !categoryName.trim()) return;
    setSaving(true);
    setError("");
    const { error: saveError } = await supabase.from("menu_categories")
      .insert({ restaurant_id: restaurantId, name: categoryName.trim() });
    if (saveError) setError(saveError.code === "23505" ? "Ya existe una categoría con ese nombre." : "No se pudo guardar la categoría.");
    else { setCategoryName(""); await refreshMenu(); onMenuChanged(); }
    setSaving(false);
  };

  const updateCategory = async (category: MenuCategory) => {
    if (!supabase) return;
    const name = (categoryDrafts[category.id] ?? category.name).trim();
    if (!name) { setError("El nombre de la categoría es obligatorio."); return; }
    setSaving(true);
    setError("");
    const { error: saveError } = await supabase.from("menu_categories").update({ name })
      .eq("id", category.id).eq("restaurant_id", restaurantId);
    if (saveError) setError(saveError.code === "23505" ? "Ya existe una categoría con ese nombre." : "No se pudo guardar la categoría.");
    else { setCategoryDrafts((previous) => ({ ...previous, [category.id]: name })); await refreshMenu(); onMenuChanged(); }
    setSaving(false);
  };

  const saveProduct = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const price = Number(productPrice);
    if (!supabase || !productName.trim() || !productCategoryId || !Number.isFinite(price) || price <= 0) return;
    setSaving(true);
    setError("");
    const values = { name: productName.trim(), category_id: productCategoryId, price };
    const result = editingProductId
      ? await supabase.from("menu_products").update(values).eq("id", editingProductId).eq("restaurant_id", restaurantId)
      : await supabase.from("menu_products").insert({ ...values, restaurant_id: restaurantId });
    if (result.error) setError(result.error.code === "23505" ? "Ya existe un producto con ese nombre." : "No se pudo guardar el producto.");
    else {
      setProductName(""); setProductPrice(""); setEditingProductId(null);
      await refreshMenu(); onMenuChanged();
    }
    setSaving(false);
  };

  const editProduct = (product: MenuProduct) => {
    setEditingProductId(product.id);
    setProductName(product.name);
    setProductPrice(String(product.price));
    setProductCategoryId(product.category_id);
  };

  const toggleAvailability = async (product: MenuProduct) => {
    if (!supabase) return;
    setSaving(true);
    setError("");
    const { error: saveError } = await supabase.from("menu_products")
      .update({ is_available: !product.is_available }).eq("id", product.id).eq("restaurant_id", restaurantId);
    if (saveError) setError("No se pudo actualizar la disponibilidad del producto.");
    else { await refreshMenu(); onMenuChanged(); }
    setSaving(false);
  };

  if (loading) return <p className="menu-feedback">Cargando menú…</p>;

  return (
    <section className="menu-management">
      <div className="menu-management__heading">
        <div><p className="app__eyebrow">Configuración</p><h2>Menú del restaurante</h2>
          <p>Administra categorías, productos, precios y disponibilidad.</p></div>
        <button type="button" onClick={() => void refreshMenu()}>Actualizar</button>
      </div>
      {error && <p className="menu-feedback menu-feedback--error" role="alert">{error}</p>}
      <div className="menu-management__columns">
        <section className="menu-panel" aria-labelledby="categories-heading">
          <h3 id="categories-heading">Categorías</h3>
          <form className="menu-form" onSubmit={(event) => void saveCategory(event)}>
            <label htmlFor="new-category">Nueva categoría</label>
            <div><input id="new-category" required maxLength={60} value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="Ej. Bebidas" />
              <button disabled={saving || !categoryName.trim()}>Agregar</button></div>
          </form>
          {categories.length === 0 ? <p className="menu-empty">Aún no hay categorías.</p> : categories.map((category) => (
            <form className="menu-list-row" key={category.id} onSubmit={(event) => { event.preventDefault(); void updateCategory(category); }}>
              <input aria-label="Nombre de categoría" maxLength={60} required value={categoryDrafts[category.id] ?? category.name}
                onChange={(event) => setCategoryDrafts((previous) => ({ ...previous, [category.id]: event.target.value }))} />
              <button type="submit" disabled={saving || (categoryDrafts[category.id] ?? category.name) === category.name}>Guardar</button>
            </form>
          ))}
        </section>

        <section className="menu-panel" aria-labelledby="products-heading">
          <h3 id="products-heading">Productos</h3>
          <form className="menu-form menu-form--product" onSubmit={(event) => void saveProduct(event)}>
            <label htmlFor="product-name">{editingProductId ? "Editar producto" : "Nuevo producto"}</label>
            <input id="product-name" required maxLength={100} value={productName} onChange={(event) => setProductName(event.target.value)} placeholder="Nombre del producto" />
            <div className="menu-product-fields">
              <select aria-label="Categoría del producto" required value={productCategoryId} onChange={(event) => setProductCategoryId(event.target.value)} disabled={!categories.length}>
                <option value="">Selecciona categoría</option>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
              <input aria-label="Precio" type="number" min="0.01" step="0.01" required value={productPrice} onChange={(event) => setProductPrice(event.target.value)} placeholder="Precio" />
            </div>
            <div className="menu-form__actions"><button disabled={saving || !categories.length || !productName.trim() || Number(productPrice) <= 0}>{editingProductId ? "Guardar cambios" : "Agregar producto"}</button>
              {editingProductId && <button type="button" onClick={() => { setEditingProductId(null); setProductName(""); setProductPrice(""); }}>Cancelar</button>}</div>
          </form>
          {products.length === 0 ? <p className="menu-empty">Aún no hay productos. Crea una categoría y agrega el primero.</p> : products.map((product) => (
            <div className={`menu-list-row menu-list-row--product ${product.is_available ? "" : "menu-list-row--inactive"}`} key={product.id}>
              <div><strong>{product.name}</strong><span>{categories.find((category) => category.id === product.category_id)?.name ?? "Categoría"} · ${product.price.toFixed(2)} · {product.is_available ? "Disponible" : "No disponible"}</span></div>
              <button type="button" disabled={saving} onClick={() => editProduct(product)}>Editar</button>
              <button type="button" disabled={saving} onClick={() => void toggleAvailability(product)}>{product.is_available ? "Desactivar" : "Activar"}</button>
            </div>
          ))}
        </section>
      </div>
    </section>
  );
};
