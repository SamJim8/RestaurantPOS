import { Modal } from "../../../shared/components/Modal/Modal";
import type { OrderHistoryEntry } from "./order-history.types";

export const OrderHistoryDetails = ({ order, onClose }: { order: OrderHistoryEntry; onClose: () => void }) => {
  const dateTimeFormat = new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" });
  const currencyFormat = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });
  const formatDateTime = (value: string) => dateTimeFormat.format(new Date(value));
  const formatCurrency = (value: number) => currencyFormat.format(value);

  return (
    <Modal isOpen title="Detalle del pedido" onClose={onClose}>
      <div className="order-history-detail">
        <dl className="order-history-detail__summary">
          <div><dt>Mesa</dt><dd>{order.tableNumber}</dd></div>
          <div><dt>Estado</dt><dd>Cerrado</dd></div>
          <div><dt>Personas</dt><dd>{order.peopleCount}</dd></div>
          <div><dt>Creado</dt><dd>{formatDateTime(order.createdAt)}</dd></div>
          <div><dt>Cerrado</dt><dd>{formatDateTime(order.closedAt)}</dd></div>
        </dl>
        <h3>Productos</h3>
        <ul className="order-history-detail__items">
          {order.items.map((item) => (
            <li key={item.id}>
              <div>
                <strong>{item.name}</strong>
                {item.notes && <p>Nota: {item.notes}</p>}
                <span>{item.quantity} × {formatCurrency(item.unitPrice)}</span>
              </div>
              <strong>{formatCurrency(item.quantity * item.unitPrice)}</strong>
            </li>
          ))}
        </ul>
        <p className="order-history-detail__total">
          <span>Total del pedido</span>
          <strong>{formatCurrency(order.total)}</strong>
        </p>
      </div>
    </Modal>
  );
};
