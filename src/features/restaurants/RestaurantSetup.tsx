import { useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../../shared/lib/supabase";
import { DemoResetButton } from "../../shared/components/DemoResetButton";
import type { Restaurant } from "./restaurant.types";

type RestaurantSetupProps = {
  user: User;
  onCreated: (restaurant: Restaurant) => void;
};

export const RestaurantSetup = ({ user, onCreated }: RestaurantSetupProps) => {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const createRestaurant = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    setLoading(true);
    setError("");
    setMessage("");

    const { data, error: insertError } = await supabase
      .from("restaurants")
      .insert({ owner_id: user.id, name: name.trim() })
      .select("id, owner_id, name, created_at")
      .single();

    if (insertError) {
      setError(insertError.code === "23505"
        ? "Esta cuenta ya tiene un restaurante. Cierra sesión y vuelve a entrar."
        : insertError.message);
    } else if (data) {
      onCreated(data as Restaurant);
    }
    setLoading(false);
  };

  return (
    <main className="access-page">
      <section className="access-card" aria-labelledby="restaurant-title">
        <div className="access-card__brand">Restaurant POS</div>
        <p className="access-card__eyebrow">Primer paso</p>
        <h1 id="restaurant-title">Registra tu restaurante</h1>
        <p className="access-card__description">
          Este restaurante quedará asociado a {user.email}.
        </p>
        <form className="access-form" onSubmit={createRestaurant}>
          <label>
            Nombre del restaurante
            <input
              autoFocus
              required
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Ej. Restaurante Central"
            />
          </label>
          {error && <p className="form-message form-message--error" role="alert">{error}</p>}
          {message && <p className="form-message form-message--success" role="status">{message}</p>}
          <button className="access-submit" type="submit" disabled={loading || !name.trim()}>
            {loading ? "Guardando…" : "Continuar"}
          </button>
        </form>
        <DemoResetButton onRestored={() => setMessage("Demo restaurada. Registra nuevamente el restaurante de ejemplo.")} />
      </section>
    </main>
  );
};
