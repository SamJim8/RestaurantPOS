import { useState } from "react";
import type { OrderItem } from "../../../types/order.types";
import { OrderReceiptModal } from "../OrderReceiptModal/OrderReceiptModal";
import "./add-products-footer.css";

interface AddProductsFooterProps {
  order: {
    total: number;
    tableNumber: number;
    createdAt: string;
    peopleCount: number;
    items: OrderItem[];
  };
  actions: {
    onCancelOrderDraft: () => void;
    onConfirmOrder: () => Promise<string | null>;
    onOrderComplete: () => void;
  };
}

export const AddProductsFooter = ({ order, actions }: AddProductsFooterProps) => {
  const [isReceiptOpen, setIsReceiptOpen] = useState(false);

  return (
    <>
      <div className="add-products-footer">
        <button type="button" onClick={actions.onCancelOrderDraft}>
          Cancelar pedido
        </button>
        <strong>Total: ${order.total.toFixed(2)}</strong>
        <button type="button" onClick={() => setIsReceiptOpen(true)} disabled={order.items.length === 0}>
          Confirmar pedido
        </button>
      </div>

      <OrderReceiptModal
        isOpen={isReceiptOpen}
        receipt={{
          tableNumber: order.tableNumber,
          createdAt: order.createdAt,
          peopleCount: order.peopleCount,
          items: order.items,
          total: order.total
        }}
        onClose={() => setIsReceiptOpen(false)}
        onConfirmOrder={actions.onConfirmOrder}
        onOrderComplete={actions.onOrderComplete}
      />
    </>
  );
};
