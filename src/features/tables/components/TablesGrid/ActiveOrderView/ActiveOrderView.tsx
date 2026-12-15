import type { Order } from "../../../types/order.types";
import type { RestaurantTable } from "../../../types/table.types";
import "./active-order-view.css";

interface ActiveOrderViewProps {
  table: RestaurantTable;
  order: {
    details: Order;
    total: number;
  };
  actions: {
    isSaving: boolean;
    error: string;
    onMarkAsDispatched: () => void;
    onMarkAsFree: () => void;
  };
}

export const ActiveOrderView = ({ table, order, actions }: ActiveOrderViewProps) => {
  return (
    <div className="active-order">
      <p><strong>Mesa:</strong> {table.number}</p>
      <p><strong>Fecha:</strong> {new Date(order.details.createdAt).toLocaleString()}</p>
      <p><strong>Personas:</strong> {order.details.peopleCount}</p>

      <div className="active-order-list">
        {order.details.items.map((item) => (
          <div key={item.productId} className="active-order-item">
            <p><strong>{item.name}</strong></p>
            <p>Cantidad: {item.quantity}</p>
            <p>Precio unitario: ${item.unitPrice.toFixed(2)}</p>
            <p>Subtotal: ${(item.unitPrice * item.quantity).toFixed(2)}</p>
            {item.notes ? <p>Nota: {item.notes}</p> : null}
          </div>
        ))}
      </div>

      <div className="active-order-footer">
        <strong>Total: ${order.total.toFixed(2)}</strong>
        {order.details.status === "IN_PREPARATION" ? (
          <button type="button" className="active-order-action active-order-action--dispatch"
            disabled={actions.isSaving} onClick={actions.onMarkAsDispatched}>
            {actions.isSaving ? "Guardando…" : "Marcar como despachado"}
          </button>
        ) : (
          <button type="button" className="active-order-action active-order-action--free"
            disabled={actions.isSaving} onClick={actions.onMarkAsFree}>
            {actions.isSaving ? "Guardando…" : "Cerrar pedido y liberar mesa"}
          </button>
        )}
      </div>
      {actions.error && <p className="active-order-error" role="alert">{actions.error}</p>}
    </div>
  );
};
