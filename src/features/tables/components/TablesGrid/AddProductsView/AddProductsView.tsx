import type { MenuCategory, MenuProduct } from "../../../../menu/menu.types";
import type { OrderItem } from "../../../types/order.types";
import "./add-products-view.css";

interface AddProductsCatalog {
  categories: MenuCategory[];
  products: MenuProduct[];
  selectedCategory: string;
}

interface AddProductsOrder {
  items: OrderItem[];
}

interface AddProductsActions {
  onCategoryChange: (categoryId: string) => void;
  onAddProduct: (productId: string) => void;
  onChangeQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onUpdateNotes: (productId: string, notes: string) => void;
}

interface AddProductsViewProps {
  catalog: AddProductsCatalog;
  order: AddProductsOrder;
  actions: AddProductsActions;
}

export const AddProductsView = ({
  catalog: { categories, products, selectedCategory },
  order: { items },
  actions: { onCategoryChange, onAddProduct, onChangeQty, onRemoveItem, onUpdateNotes }
}: AddProductsViewProps) => {
  const availableProducts = products.filter(
    (product) => product.category_id === selectedCategory && product.is_available
  );

  return (
    <div className="add-products-grid">
      <aside className="col">
        <h4>Categorías</h4>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={cat.id === selectedCategory ? "is-active" : ""}
            onClick={() => onCategoryChange(cat.id)}
          >
            {cat.name}
          </button>
        ))}
      </aside>

      <section className="col">
        <h4>Productos</h4>
        {availableProducts.map((product) => (
          <button key={product.id} type="button" onClick={() => onAddProduct(product.id)}>
            {product.name} - ${product.price.toFixed(2)}
          </button>
        ))}
        {availableProducts.length === 0 && <p>No hay productos disponibles en esta categoría.</p>}
      </section>

      <section className="col">
        <h4>Resumen</h4>
        {items.length === 0 && <p>Sin productos.</p>}

        {items.map((item) => (
          <div key={item.productId} className="item-row">
            <p>{item.name}</p>
            <p>
              ${item.unitPrice.toFixed(2)} x {item.quantity}
            </p>
            <p>Subtotal: ${(item.unitPrice * item.quantity).toFixed(2)}</p>

            <div className="qty-actions">
              <button
                type="button"
                onClick={() => onChangeQty(item.productId, -1)}
              >
                -
              </button>
              <button
                type="button"
                onClick={() => onChangeQty(item.productId, +1)}
              >
                +
              </button>
              <button type="button" onClick={() => onRemoveItem(item.productId)}>
                Eliminar
              </button>
            </div>

            <input
              type="text"
              placeholder="Nota opcional"
              maxLength={500}
              value={item.notes ?? ""}
              onChange={(e) => onUpdateNotes(item.productId, e.target.value)}
            />
          </div>
        ))}
      </section>
    </div>
  );
};
