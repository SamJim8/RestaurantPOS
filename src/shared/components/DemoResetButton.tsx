import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

type DemoResetButtonProps = {
  onRestored: () => void;
  compact?: boolean;
};

export const DemoResetButton = ({ onRestored, compact = false }: DemoResetButtonProps) => {
  const [isDemo, setIsDemo] = useState(false);
  const [checking, setChecking] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");


  useEffect(() => {
    let active = true;
    const check = async () => {
      if (!supabase) return;
      const { data, error: rpcError } = await supabase.rpc("is_demo_account");
      if (active && !rpcError) setIsDemo(Boolean(data));
      if (active) setChecking(false);
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const restore = async () => {
    if (!supabase || !window.confirm("¿Restaurar la cuenta demo? Se reemplazarán sus cambios por un restaurante de ejemplo con 6 mesas, categorías y productos.")) {
      return;
    }
    setWorking(true);
    setError("");
    try {
      const { error: restoreError } = await supabase.rpc("restore_demo_account");
      if (restoreError) throw restoreError;
      onRestored();
    } catch {
      setError("No se pudo restaurar la demo. Intenta de nuevo más tarde.");
    } finally {
      setWorking(false);
    }
  };

  if (checking || !isDemo) return null;

  return (
    <div className={compact ? "demo-tools demo-tools--compact" : "demo-tools"}>
      <button className="demo-reset" type="button" disabled={working} onClick={() => void restore()}>
        {working ? "Restaurando…" : "Restaurar demo"}
      </button>
      {error && <span className="demo-tools__error" role="alert">{error}</span>}
    </div>
  );
};
