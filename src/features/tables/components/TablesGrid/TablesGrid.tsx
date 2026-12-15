import { useState } from "react";
import type { MenuCategory, MenuProduct } from "../../../menu/menu.types";
import type { RestaurantTable } from "../../types/table.types";
import { useRestaurantOrders } from "../../hooks/useRestaurantOrders";
import { OrderModal } from "./OrderModal/OrderModal";
import { TablesBoard } from "./TablesBoard/TablesBoard";
import { TableManagement } from "./TableManagement";

interface TablesGridProps {
  restaurantId: string;
  categories: MenuCategory[];
  products: MenuProduct[];
}

export const TablesGrid = ({ restaurantId, categories, products }: TablesGridProps) => {
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const orders = useRestaurantOrders({ restaurantId });

  const operationalTables = tables.map((table) => {
    const order = orders.ordersByTableId[table.id];
    return {
      ...table,
      status: order?.status ?? ("FREE" as const),
      currentOrderId: order?.id ?? null
    };
  });
  const selectedTable = operationalTables.find((table) => table.id === selectedTableId);
  const activeOrder = selectedTableId ? orders.ordersByTableId[selectedTableId] : undefined;

  const handleTableClick = (tableId: string) => {
    if (orders.isLoadingOrders || orders.ordersError) return;
    setSelectedTableId(tableId);
  };

  return (
    <section>
      <div className="tables-heading">
        <h2>Mesas</h2>
        <TableManagement
          restaurantId={restaurantId}
          tables={operationalTables}
          onTablesLoaded={setTables}
        />
      </div>

      {orders.isLoadingOrders && <p role="status">Cargando pedidos activos…</p>}
      {orders.ordersError && (
        <p className="table-feedback table-feedback--error" role="alert">
          {orders.ordersError} <button type="button" onClick={orders.retryLoadingOrders}>Reintentar</button>
        </p>
      )}
      {operationalTables.some((table) => table.isActive) && (
        <TablesBoard
          tables={operationalTables.filter((table) => table.isActive)}
          onTableClick={handleTableClick}
        />
      )}

      {selectedTable && (
        <OrderModal
          key={selectedTable.id}
          table={selectedTable}
          activeOrder={activeOrder}
          catalog={{ categories, products }}
          actions={{
            isUpdatingOrder: orders.isUpdatingOrder,
            orderActionError: orders.orderActionError,
            onClose: () => setSelectedTableId(null),
            onConfirmOrder: orders.createOrder,
            onUpdateOrderStatus: orders.updateOrderStatus
          }}
        />
      )}
    </section>
  );
};
