import { useState } from "react";
import { Modal } from "../../../../../shared/components/Modal/Modal";
import type { MenuCategory, MenuProduct } from "../../../../menu/menu.types";
import type { Order, OrderDraft, OrderItem, OrderStatusUpdate } from "../../../types/order.types";
import type { RestaurantTable } from "../../../types/table.types";
import { ActiveOrderView } from "../ActiveOrderView/ActiveOrderView";
import { AddProductsFooter } from "../AddProductsFooter/AddProductsFooter";
import { AddProductsView } from "../AddProductsView/AddProductsView";
import { TakeOrderView } from "../TakeOrderView/TakeOrderView";

type ModalView = "TAKE_ORDER" | "ADD_PRODUCTS" | "ACTIVE_ORDER";

interface OrderModalProps {
  table: RestaurantTable;
  activeOrder?: Order;
  catalog: {
    categories: MenuCategory[];
    products: MenuProduct[];
  };
  actions: {
    isUpdatingOrder: boolean;
    orderActionError: string;
    onClose: () => void;
    onConfirmOrder: (draft: OrderDraft) => Promise<string | null>;
    onUpdateOrderStatus: (order: Order, status: OrderStatusUpdate) => Promise<boolean>;
  };
}

export const OrderModal = ({ table, activeOrder, catalog, actions }: OrderModalProps) => {
  const [view, setView] = useState<ModalView>(activeOrder ? "ACTIVE_ORDER" : "TAKE_ORDER");
  const [peopleCount, setPeopleCount] = useState(1);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState(catalog.categories[0]?.id ?? "");
  const [createdAt, setCreatedAt] = useState(() => new Date().toISOString());

  const availableCategoryId = catalog.categories.some((category) => category.id === selectedCategory)
    ? selectedCategory
    : catalog.categories[0]?.id ?? "";
  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const addProduct = (productId: string) => {
    const product = catalog.products.find((item) => item.id === productId && item.is_available);
    if (!product) return;
    setItems((previous) => {
      const existingItem = previous.find((item) => item.productId === product.id);
      if (existingItem) {
        return previous.map((item) => item.productId === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item);
      }
      return [...previous, {
        productId: product.id,
        name: product.name,
        unitPrice: product.price,
        quantity: 1,
        notes: ""
      }];
    });
  };

  const changeQuantity = (productId: string, delta: number) => {
    setItems((previous) => previous
      .map((item) => item.productId === productId
        ? { ...item, quantity: item.quantity + delta }
        : item)
      .filter((item) => item.quantity > 0));
  };

  const removeItem = (productId: string) => {
    setItems((previous) => previous.filter((item) => item.productId !== productId));
  };

  const updateNotes = (productId: string, notes: string) => {
    setItems((previous) => previous.map((item) => item.productId === productId
      ? { ...item, notes }
      : item));
  };

  const cancelDraft = () => {
    setItems([]);
    setPeopleCount(1);
    setCreatedAt(new Date().toISOString());
    setView("TAKE_ORDER");
  };

  const confirmOrder = () => actions.onConfirmOrder({
    tableId: table.id,
    tableNumber: table.number,
    createdAt,
    peopleCount,
    items
  });

  const closeOrder = async () => {
    if (activeOrder && await actions.onUpdateOrderStatus(activeOrder, "CLOSED")) {
      actions.onClose();
    }
  };

  return (
    <Modal
      isOpen
      title={view === "ACTIVE_ORDER" ? `Pedido activo - Mesa ${table.number}` : `Tomar pedido - Mesa ${table.number}`}
      onClose={actions.onClose}
    >
      {view === "TAKE_ORDER" && (
        <TakeOrderView
          tableNumber={table.number}
          draftCreatedAt={createdAt}
          peopleCount={peopleCount}
          itemsCount={items.length}
          onPeopleCountChange={setPeopleCount}
          onGoToAddProducts={() => setView("ADD_PRODUCTS")}
        />
      )}

      {view === "ADD_PRODUCTS" && (
        <>
          <AddProductsView
            catalog={{ ...catalog, selectedCategory: availableCategoryId }}
            order={{ items }}
            actions={{
              onCategoryChange: setSelectedCategory,
              onAddProduct: addProduct,
              onChangeQty: changeQuantity,
              onRemoveItem: removeItem,
              onUpdateNotes: updateNotes
            }}
          />
          <AddProductsFooter
            order={{ total, tableNumber: table.number, createdAt, peopleCount, items }}
            actions={{
              onCancelOrderDraft: cancelDraft,
              onConfirmOrder: confirmOrder,
              onOrderComplete: actions.onClose
            }}
          />
        </>
      )}

      {view === "ACTIVE_ORDER" && activeOrder && (
        <ActiveOrderView
          table={table}
          order={{
            details: activeOrder,
            total: activeOrder.items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)
          }}
          actions={{
            isSaving: actions.isUpdatingOrder,
            error: actions.orderActionError,
            onMarkAsDispatched: () => void actions.onUpdateOrderStatus(activeOrder, "DISPATCHED"),
            onMarkAsFree: closeOrder
          }}
        />
      )}

      {view === "ACTIVE_ORDER" && !activeOrder && <p>No se encontró el pedido activo de esta mesa.</p>}
    </Modal>
  );
};
