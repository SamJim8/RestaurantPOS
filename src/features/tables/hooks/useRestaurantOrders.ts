import { useEffect, useState } from "react";
import {
  createRestaurantOrder,
  loadActiveOrders,
  updateRestaurantOrderStatus
} from "../data/orders.data";
import type { Order, OrderDraft, OrderStatusUpdate } from "../types/order.types";

interface UseRestaurantOrdersProps {
  restaurantId: string;
}

export const useRestaurantOrders = ({ restaurantId }: UseRestaurantOrdersProps) => {
  const [ordersByTableId, setOrdersByTableId] = useState<Record<string, Order | undefined>>({});
  const [isLoadingOrders, setIsLoadingOrders] = useState(true);
  const [ordersError, setOrdersError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isUpdatingOrder, setIsUpdatingOrder] = useState(false);
  const [orderActionError, setOrderActionError] = useState("");

  useEffect(() => {
    let isActive = true;
    void Promise.resolve().then(() => loadActiveOrders(restaurantId)).then((orders) => {
      if (!isActive) return;
      setOrdersByTableId(orders);
      setOrdersError("");
    }).catch(() => {
      if (isActive) setOrdersError("No se pudieron cargar los pedidos activos. Revisa la migración y vuelve a intentarlo.");
    }).finally(() => {
      if (isActive) setIsLoadingOrders(false);
    });
    return () => { isActive = false; };
  }, [restaurantId, refreshKey]);

  const retryLoadingOrders = () => {
    setIsLoadingOrders(true);
    setOrdersError("");
    setRefreshKey((key) => key + 1);
  };

  const createOrder = async (draft: OrderDraft): Promise<string | null> => {
    try {
      const orderId = await createRestaurantOrder({ restaurantId, ...draft });
      const order: Order = {
        ...draft,
        id: orderId,
        status: "IN_PREPARATION",
        items: draft.items.map((item) => ({ ...item }))
      };
      setOrdersByTableId((previous) => ({ ...previous, [draft.tableId]: order }));
      setOrderActionError("");
      return null;
    } catch (error) {
      return error instanceof Error ? error.message : "No se pudo guardar el pedido. Verifica la conexión.";
    }
  };

  const updateOrderStatus = async (order: Order, status: OrderStatusUpdate) => {
    setIsUpdatingOrder(true);
    setOrderActionError("");
    try {
      await updateRestaurantOrderStatus(order.id, status);
      if (status === "CLOSED") {
        setOrdersByTableId((previous) => {
          const next = { ...previous };
          delete next[order.tableId];
          return next;
        });
      } else {
        setOrdersByTableId((previous) => ({
          ...previous,
          [order.tableId]: { ...order, status }
        }));
      }
      return true;
    } catch {
      setOrderActionError(status === "CLOSED"
        ? "No se pudo cerrar el pedido. La mesa permanece ocupada."
        : "No se pudo actualizar el estado del pedido. Inténtalo de nuevo.");
      return false;
    } finally {
      setIsUpdatingOrder(false);
    }
  };

  return {
    ordersByTableId,
    isLoadingOrders,
    ordersError,
    isUpdatingOrder,
    orderActionError,
    retryLoadingOrders,
    createOrder,
    updateOrderStatus
  };
};
