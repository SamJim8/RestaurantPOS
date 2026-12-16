import { useEffect, useState, type FormEvent } from "react";
import { OrderHistoryDetails } from "./OrderHistoryDetails";
import { loadOrderHistory } from "./order-history.data";
import type { OrderHistoryEntry, OrderHistoryFilters } from "./order-history.types";
import "./order-history.css";

export const OrderHistory = ({ restaurantId }: { restaurantId: string }) => {
  const dateTimeFormat = new Intl.DateTimeFormat("es-EC", { dateStyle: "medium", timeStyle: "short" });
  const currencyFormat = new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" });
  const formatDateTime = (value: string) => dateTimeFormat.format(new Date(value));
  const formatCurrency = (value: number) => currencyFormat.format(value);

  const [orders, setOrders] = useState<OrderHistoryEntry[]>([]);
  const [formValues, setFormValues] = useState({ dateFrom: "", dateTo: "", tableNumber: "" });
  const [filters, setFilters] = useState<OrderHistoryFilters>({});
  const [selectedOrder, setSelectedOrder] = useState<OrderHistoryEntry | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isActive = true;

    void loadOrderHistory(restaurantId, filters)
      .then((history) => {
        if (isActive) setOrders(history);
      })
      .catch(() => {
        if (isActive) setError("No se pudo cargar el historial. Revisa la conexión e inténtalo de nuevo.");
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [restaurantId, filters]);

  const handleFilterSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const tableNumber = formValues.tableNumber ? Number(formValues.tableNumber) : undefined;

    if (tableNumber !== undefined && (!Number.isInteger(tableNumber) || tableNumber < 1)) {
      setError("Ingresa un número de mesa entero mayor que cero.");
      return;
    }
    if (formValues.dateFrom && formValues.dateTo && formValues.dateFrom > formValues.dateTo) {
      setError("La fecha inicial debe ser anterior o igual a la fecha final.");
      return;
    }

    setIsLoading(true);
    setError("");
    setFilters({
      dateFrom: formValues.dateFrom || undefined,
      dateTo: formValues.dateTo || undefined,
      tableNumber
    });
  };

  const clearFilters = () => {
    setIsLoading(true);
    setFormValues({ dateFrom: "", dateTo: "", tableNumber: "" });
    setFilters({});
    setError("");
  };

  return (
    <section className="order-history" aria-labelledby="order-history-title">
      <div className="order-history__heading">
        <div>
          <p className="app__eyebrow">Pedidos cerrados</p>
          <h2 id="order-history-title">Historial de pedidos</h2>
          <p>Consulta el detalle de pedidos por fecha y mesa.</p>
        </div>
        <span className="order-history__count" aria-live="polite">
          {isLoading ? "Cargando…" : `${orders.length} ${orders.length === 1 ? "pedido" : "pedidos"}`}
        </span>
      </div>

      <form className="order-history__filters" onSubmit={handleFilterSubmit}>
        <label>
          Desde
          <input
            type="date"
            value={formValues.dateFrom}
            onChange={(event) => setFormValues((current) => ({ ...current, dateFrom: event.target.value }))}
          />
        </label>
        <label>
          Hasta
          <input
            type="date"
            value={formValues.dateTo}
            onChange={(event) => setFormValues((current) => ({ ...current, dateTo: event.target.value }))}
          />
        </label>
        <label>
          Mesa
          <input
            type="number"
            min={1}
            step={1}
            inputMode="numeric"
            placeholder="Todas"
            value={formValues.tableNumber}
            onChange={(event) => setFormValues((current) => ({ ...current, tableNumber: event.target.value }))}
          />
        </label>
        <div className="order-history__filter-actions">
          <button className="access-submit" type="submit" disabled={isLoading}>Filtrar</button>
          <button type="button" onClick={clearFilters} disabled={isLoading}>Limpiar</button>
        </div>
      </form>

      {error && <p className="order-history__feedback order-history__feedback--error" role="alert">{error}</p>}
      {isLoading && <p className="order-history__feedback" role="status">Cargando historial…</p>}
      {!isLoading && !error && orders.length === 0 && (
        <p className="order-history__empty">No hay pedidos cerrados que coincidan con los filtros.</p>
      )}

      {!isLoading && !error && orders.length > 0 && (
        <div className="order-history__list">
          {orders.map((order) => (
            <button
              className="order-history-card"
              type="button"
              key={order.id}
              onClick={() => setSelectedOrder(order)}
              aria-label={`Ver pedido de la mesa ${order.tableNumber}, ${formatDateTime(order.createdAt)}`}
            >
              <span className="order-history-card__main">
                <strong>Pedido · Mesa {order.tableNumber}</strong>
                <time dateTime={order.createdAt}>Creado {formatDateTime(order.createdAt)}</time>
              </span>
              <span className="order-history-card__meta">
                <span className="order-history-card__status">Cerrado</span>
                <span>{order.peopleCount} personas · {order.items.length} líneas</span>
              </span>
              <strong className="order-history-card__total">{formatCurrency(order.total)}</strong>
            </button>
          ))}
        </div>
      )}

      {selectedOrder && (
        <OrderHistoryDetails order={selectedOrder} onClose={() => setSelectedOrder(null)} />
      )}
    </section>
  );
};
