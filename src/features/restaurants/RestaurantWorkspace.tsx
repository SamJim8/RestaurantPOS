import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { TablesGrid } from "../tables/components/TablesGrid/TablesGrid";
import { DemoResetButton } from "../../shared/components/DemoResetButton";
import { supabase } from "../../shared/lib/supabase";
import { RestaurantSetup } from "./RestaurantSetup";
import type { Restaurant } from "./restaurant.types";

type RestaurantWorkspaceProps = {
  session: Session;
};

export const RestaurantWorkspace = ({ session }: RestaurantWorkspaceProps) => {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isNavOpen, setIsNavOpen] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    let active = true;
    setLoading(true);
    setError("");

    void supabase
      .from("restaurants")
      .select("id, owner_id, name, created_at")
      .eq("owner_id", session.user.id)
      .maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) setError("No se pudo cargar el restaurante. Revisa la conexión e inténtalo otra vez.");
        setRestaurant(data as Restaurant | null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session.user.id, refreshKey]);

  if (loading) return <main className="access-page"><p className="loading-label">Cargando restaurante…</p></main>;

  if (error && !restaurant) {
    return (
      <main className="access-page">
        <section className="access-card">
          <p className="access-card__eyebrow">Conexión</p>
          <h1>No pudimos cargar tu restaurante</h1>
          <p className="access-card__description" role="alert">{error}</p>
          <button className="access-submit" type="button" onClick={() => setRefreshKey((value) => value + 1)}>
            Reintentar
          </button>
          <button className="nav-signout" type="button" onClick={() => void supabase?.auth.signOut()}>
            Cerrar sesión
          </button>
        </section>
      </main>
    );
  }

  if (!restaurant) return <RestaurantSetup user={session.user} onCreated={setRestaurant} />;

  const restoreDemo = () => {
    setRestaurant(null);
    setRefreshKey((value) => value + 1);
  };

  return (
    <div className="app">
      <button
        className="nav-toggle"
        type="button"
        onClick={() => setIsNavOpen((previous) => !previous)}
        aria-expanded={isNavOpen}
        aria-controls="main-navigation"
        aria-label={isNavOpen ? "Cerrar navegación" : "Abrir navegación"}
      >
        <span className="nav-toggle__line" />
        <span className="nav-toggle__line" />
        <span className="nav-toggle__line" />
      </button>

      {isNavOpen && (
        <button className="nav-backdrop" type="button" aria-label="Cerrar navegación" onClick={() => setIsNavOpen(false)} />
      )}

      <div className="app__layout">
        <nav
          id="main-navigation"
          className={`app__nav ${isNavOpen ? "app__nav--open" : ""}`}
          aria-label="Navegación principal"
        >
          <div className="nav-brand">Restaurant <span>POS</span></div>
          <button className="nav-link nav-link--active" type="button">Mesas</button>
          <p className="nav-section-label">Próximamente</p>
          <button className="nav-link" type="button" disabled>Historial de pedidos</button>
          <button className="nav-link" type="button" disabled>Resumen de ventas</button>
          <button className="nav-link" type="button" disabled>Configuración del menú</button>
          <div className="nav-account">
            <span className="nav-account__restaurant">{restaurant.name}</span>
            <span className="nav-account__email">{session.user.email}</span>
            <DemoResetButton compact onRestored={restoreDemo} />
            <button className="nav-signout" type="button" onClick={() => void supabase?.auth.signOut()}>
              Cerrar sesión
            </button>
          </div>
        </nav>

        <main className="app__main">
          <header className="app__header">
            <div>
              <p className="app__eyebrow">Panel del restaurante</p>
              <h1>{restaurant.name}</h1>
              <p>Gestiona las mesas y pedidos de tu restaurante.</p>
            </div>
          </header>
          <TablesGrid restaurantId={restaurant.id} />
        </main>
      </div>
    </div>
  );
};
