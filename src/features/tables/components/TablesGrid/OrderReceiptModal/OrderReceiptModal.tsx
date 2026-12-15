import { useState } from "react";
import { jsPDF } from "jspdf";
import { Modal } from "../../../../../shared/components/Modal/Modal";
import type { OrderItem } from "../../../types/order.types";
import "./order-receipt-modal.css";

interface OrderReceipt {
  tableNumber: number;
  createdAt: string;
  peopleCount: number;
  items: OrderItem[];
  total: number;
}

interface OrderReceiptModalProps {
  isOpen: boolean;
  receipt: OrderReceipt;
  onClose: () => void;
  onConfirmOrder: () => Promise<string | null>;
  onOrderComplete: () => void;
}

const formatCurrency = (value: number) => `$${value.toFixed(2)}`;

export const OrderReceiptModal = ({ isOpen, receipt, onClose, onConfirmOrder, onOrderComplete }: OrderReceiptModalProps) => {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [hasSavedOrder, setHasSavedOrder] = useState(false);

  const buildReceipt = () => {
    const document = new jsPDF({ unit: "pt", format: "a4" });
    let y = 52;

    document.setFont("helvetica", "bold");
    document.setFontSize(16);
    document.text("Restaurant POS", 40, y);
    y += 24;
    document.setFontSize(12);
    document.text("Comprobante de pedido", 40, y);
    y += 20;
    document.setFont("helvetica", "normal");
    document.setFontSize(10);
    document.text("Documento no fiscal. No es una factura ni confirma un pago.", 40, y);
    y += 24;
    document.text(`Fecha: ${new Date(receipt.createdAt).toLocaleString()}`, 40, y);
    y += 16;
    document.text(`Mesa: ${receipt.tableNumber}`, 40, y);
    y += 16;
    document.text(`Personas: ${receipt.peopleCount}`, 40, y);
    y += 24;
    document.setFont("helvetica", "bold");
    document.text("Detalle", 40, y);
    y += 18;
    document.setFont("helvetica", "normal");

    receipt.items.forEach((item) => {
      if (y > 760) {
        document.addPage();
        y = 52;
      }
      document.text(
        `${item.name} | ${item.quantity} x ${formatCurrency(item.unitPrice)} = ${formatCurrency(item.quantity * item.unitPrice)}`,
        40,
        y
      );
      y += 16;
      if (item.notes?.trim()) {
        document.text(`Nota: ${item.notes}`, 52, y);
        y += 16;
      }
    });

    y += 14;
    document.setFont("helvetica", "bold");
    document.text(`Total del pedido: ${formatCurrency(receipt.total)}`, 40, y);
    return document;
  };

  const handleConfirm = async () => {
    setIsSaving(true);
    setError("");
    let orderWasSaved = hasSavedOrder;
    try {
      const document = buildReceipt();
      if (!orderWasSaved) {
        const saveError = await onConfirmOrder();
        if (saveError) {
          setError(saveError);
          return;
        }
        orderWasSaved = true;
        setHasSavedOrder(true);
      }
      document.save(`pedido-mesa-${receipt.tableNumber}.pdf`);
      onOrderComplete();
    } catch {
      setError(orderWasSaved
        ? "El pedido se guardó, pero no se pudo generar el comprobante. Vuelve a intentarlo."
        : "No se pudo confirmar el pedido. Inténtalo de nuevo.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    if (isSaving) return;
    if (hasSavedOrder) onOrderComplete();
    setError("");
    onClose();
  };

  return (
    <Modal isOpen={isOpen} title="Comprobante de pedido" onClose={handleClose}>
      <div className="order-receipt">
        <p className="order-receipt__caption">
          Se guardará el pedido y se generará un comprobante de venta
        </p>
        <div className="order-receipt__preview">
          <div className="order-receipt__row"><span>Mesa</span><span>{receipt.tableNumber}</span></div>
          <div className="order-receipt__row"><span>Personas</span><span>{receipt.peopleCount}</span></div>
          <div className="order-receipt__row"><span>Total del pedido</span><span>{formatCurrency(receipt.total)}</span></div>
          <p className="order-receipt__caption">{receipt.items.length} producto(s) en el pedido</p>
        </div>
        {error && <p className="order-receipt__error" role="alert">{error}</p>}
        <div className="order-receipt__footer">
          <button type="button" onClick={handleClose} disabled={isSaving}>Cancelar</button>
          <button type="button" onClick={() => void handleConfirm()} disabled={isSaving}>
            {isSaving ? "Guardando…" : "Confirmar pedido y generar comprobante"}
          </button>
        </div>
      </div>
    </Modal>
  );
};
