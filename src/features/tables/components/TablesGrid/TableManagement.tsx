import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Modal } from "../../../../shared/components/Modal/Modal";
import { supabase } from "../../../../shared/lib/supabase";
import type { RestaurantTable } from "../../types/table.types";
import "./table-management.css";

type TableManagementProps = {
  restaurantId: string;
  tables: RestaurantTable[];
  onTablesLoaded: (tables: RestaurantTable[]) => void;
};

export const TableManagement = ({ restaurantId, tables, onTablesLoaded }: TableManagementProps) => {
  const currentTables = useRef(tables);
  useEffect(() => { currentTables.current = tables; }, [tables]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [initialCount, setInitialCount] = useState("");
  const [newNumber, setNewNumber] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const loadTables = useCallback(async () => {
    if (!supabase) return;
    const { data, error: queryError } = await supabase.from("restaurant_tables")
      .select("id, table_number, is_active").eq("restaurant_id", restaurantId).order("table_number");
    if (queryError) {
      setError("No se pudieron cargar las mesas. Verifica la migración y la conexión.");
    } else {
      onTablesLoaded((data ?? []).map((row) => {
        const previous = currentTables.current.find((table) => table.id === row.id);
        return { id: row.id, number: row.table_number, isActive: row.is_active,
          status: previous?.status ?? "FREE", currentOrderId: previous?.currentOrderId ?? null };
      }));
      setError("");
    }
    setLoading(false);
  }, [restaurantId, onTablesLoaded]);

  useEffect(() => { void Promise.resolve().then(loadTables); }, [loadTables]);

  const createInitial = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const count = Number(initialCount);
    if (!Number.isInteger(count) || count < 1 || count > 100 || !supabase) return;
    setSaving(true);
    const rows = Array.from({ length: count }, (_, index) => ({ restaurant_id: restaurantId, table_number: index + 1 }));
    const { error: insertError } = await supabase.from("restaurant_tables").insert(rows);
    if (insertError) setError("No se pudieron crear las mesas. Inténtalo de nuevo.");
    else { setInitialCount(""); await loadTables(); }
    setSaving(false);
  };

  const addTable = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const number = Number(newNumber);
    if (!Number.isInteger(number) || number < 1 || !supabase) return;
    setSaving(true);
    const { error: insertError } = await supabase.from("restaurant_tables").insert({ restaurant_id: restaurantId, table_number: number });
    if (insertError) setError(insertError.code === "23505" ? "Ese número de mesa ya existe." : "No se pudo agregar la mesa.");
    else { setNewNumber(""); await loadTables(); }
    setSaving(false);
  };

  const updateTable = async (table: RestaurantTable) => {
    if (!supabase) return;
    const number = Number(drafts[table.id] ?? table.number);
    if (!Number.isInteger(number) || number < 1) { setError("El número debe ser un entero mayor que cero."); return; }
    setSaving(true);
    const { error: updateError } = await supabase.from("restaurant_tables").update({ table_number: number })
      .eq("id", table.id).eq("restaurant_id", restaurantId);
    if (updateError) setError(updateError.code === "23505" ? "Ese número de mesa ya existe." : "No se pudo guardar el número.");
    else await loadTables();
    setSaving(false);
  };

  const toggleTable = async (table: RestaurantTable) => {
    if (!supabase) return;
    if (table.isActive && table.status !== "FREE") { setError("Libera la mesa antes de desactivarla."); return; }
    setSaving(true);
    const { error: updateError } = await supabase.from("restaurant_tables").update({ is_active: !table.isActive })
      .eq("id", table.id).eq("restaurant_id", restaurantId);
    if (updateError) setError("No se pudo actualizar la mesa."); else await loadTables();
    setSaving(false);
  };

  const nextNumber = tables.length + 1;
  return (
    <>
      {tables.length > 0 && <button type="button" onClick={() => setSettingsOpen(true)}>Configurar mesas</button>}
      {error && <p className="table-feedback table-feedback--error" role="alert">{error}</p>}
      {loading ? <p className="table-feedback">Cargando mesas…</p> : tables.length === 0 && (
        <form className="initial-tables-card" onSubmit={createInitial}>
          <p className="initial-tables-card__eyebrow">Configuración inicial</p><h3>¿Cuántas mesas tiene tu restaurante?</h3>
          <p>Podrás agregar, cambiar o desactivar mesas después.</p><label htmlFor="initial-table-count">Número de mesas</label>
          <div className="initial-tables-card__controls"><input id="initial-table-count" type="number" min={1} max={100} required value={initialCount} onChange={(event) => setInitialCount(event.target.value)} placeholder="Elige una cantidad (1–100)" />
            <button className="access-submit" disabled={saving || !initialCount}>Crear mesas</button></div>
        </form>
      )}
      <Modal isOpen={settingsOpen} title="Configurar mesas" onClose={() => setSettingsOpen(false)}>
        <div className="table-settings"><p>Agrega mesas y administra cuáles aparecen en el salón.</p>
          <form className="table-settings__add" onSubmit={addTable}><label htmlFor="new-table-number">Número de mesa</label>
            <div className="table-settings__number-field"><input id="new-table-number" type="number" min={1} required value={newNumber} onChange={(event) => setNewNumber(event.target.value)} />
              <span>Sugerido: {nextNumber}</span></div>
            <button disabled={saving || !newNumber}>Agregar</button></form>
          <div className="table-settings__list">{tables.map((table) => <div className={`table-settings__row ${table.isActive ? "" : "table-settings__row--inactive"}`} key={table.id}>
            <label htmlFor={`table-${table.id}`}>Mesa</label><input id={`table-${table.id}`} type="number" min={1} value={drafts[table.id] ?? String(table.number)} onChange={(event) => setDrafts((previous) => ({ ...previous, [table.id]: event.target.value }))} />
            <span className={`table-settings__status ${table.isActive ? "table-settings__status--active" : ""}`}>{table.isActive ? "Activa" : "Inactiva"}</span>
            <button type="button" disabled={saving || Number(drafts[table.id] ?? table.number) === table.number} onClick={() => void updateTable(table)}>Guardar</button>
            <button type="button" disabled={saving || (table.isActive && table.status !== "FREE")} onClick={() => void toggleTable(table)}>{table.isActive ? "Desactivar" : "Reactivar"}</button>
          </div>)}</div>{error && <p role="alert">{error}</p>}
        </div>
      </Modal>
    </>
  );
};
