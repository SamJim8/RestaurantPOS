import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { TablesGrid } from "../tables/components/TablesGrid/TablesGrid";
import { DemoResetButton } from "../../shared/components/DemoResetButton";
import { supabase } from "../../shared/lib/supabase";
import { RestaurantSetup } from "./RestaurantSetup";
import type { Restaurant } from "./restaurant.types";
import { MenuManagement } from "../menu/MenuManagement";
import { loadMenu } from "../menu/menu.data";
import type { MenuCategory, MenuProduct } from "../menu/menu.types";
import { OrderHistory } from "../orders/history/OrderHistory";

type RestaurantWorkspaceProps = {
  session: Session;
};

export const RestaurantWorkspace = ({ session }: RestaurantWorkspaceProps) => {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isNavOpen, setIsNavOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<"tables" | "menu" | "history">("tables");
  const [menuRefreshKey, setMenuRefreshKey] = useState(0);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [products, setProducts] = useState<MenuProduct[]>([]);
  const [menuError, setMenuError] = useState("");

  useEffect(() => {
    if (!supabase) return;

    let active = true;

    void supabase
      .from("restaurants")
      .select("id, owner_id, name, created_at")
      .eq("owner_id", session.user.id)
      .maybeSingle()
      .then(({ data, error: queryError }) => {
        if (!active) return;
        if (queryError) setError("No se pudo cargar el restaurante. Revisa la conexión e inténtalo otra vez.");
        else setError("");
        setRestaurant(data as Restaurant | null);
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [session.user.id, refreshKey]);

  useEffect(() => {
    if (!restaurant) return;
    let active = true;
    void loadMenu(restaurant.id).then((menu) => {
      if (!active) return;
      setCategories(menu.categories);
      setProducts(menu.products);
      setMenuError("");
    }).catch(() => {
      if (active) setMenuError("No se pudo cargar el menú. Verifica que la migración de la Fase 3 esté aplicada.");
    });
    return () => { active = false; };
  }, [restaurant, menuRefreshKey]);

  const restoreDemo = () => {
    setLoading(true);
    setRestaurant(null);
    setRefreshKey((value) => value + 1);
  };

  if (loading) return <main className="access-page"><p className="loading-label">Cargando restaurante…</p></main>;

  if (error && !restaurant) {
    return (
      <main className="access-page">
        <section className="access-card">
          <p className="access-card__eyebrow">Conexión</p>
          <h1>No pudimos cargar tu restaurante</h1>
          <p className="access-card__description" role="alert">{error}</p>
          <button className="access-submit" type="button" onClick={() => { setLoading(true); setRefreshKey((value) => value + 1); }}>
            Reintentar
          </button>
          <button className="nav-signout" type="button" onClick={() => void supabase?.auth.signOut()}>
            Cerrar sesión
          </button>
        </section>
      </main>
    );
  }

  if (!restaurant) {
    return (
      <RestaurantSetup
        user={session.user}
        onCreated={setRestaurant}
        onDemoRestored={restoreDemo}
      />
    );
  }

  const sectionHeading = {
    tables: {
      eyebrow: "Panel del restaurante",
      title: restaurant.name,
      description: "Gestiona las mesas y pedidos de tu restaurante."
    },
    menu: {
      eyebrow: "Configuración",
      title: restaurant.name,
      description: "Administra las categorías y productos del restaurante."
    },
    history: {
      eyebrow: "Pedidos cerrados",
      title: "Historial de pedidos",
      description: "Consulta los pedidos anteriores de tu restaurante."
    }
  }[activeSection];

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
          <button className={`nav-link ${activeSection === "tables" ? "nav-link--active" : ""}`} type="button" onClick={() => { setActiveSection("tables"); setIsNavOpen(false); }}>Mesas</button>
          <button className={`nav-link ${activeSection === "menu" ? "nav-link--active" : ""}`} type="button" onClick={() => { setActiveSection("menu"); setIsNavOpen(false); }}>Configuración del menú</button>
          <button className={`nav-link ${activeSection === "history" ? "nav-link--active" : ""}`} type="button" onClick={() => { setActiveSection("history"); setIsNavOpen(false); }}>Historial de pedidos</button>
          <p className="nav-section-label">Próximamente</p>
          <button className="nav-link" type="button" disabled>Resumen y estadísticas de ventas</button>
          <button className="nav-link" type="button" disabled>Varias sedes</button>
          <button className="nav-link" type="button" disabled>Facturación electrónica del SRI</button>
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
              <p className="app__eyebrow">{sectionHeading.eyebrow}</p>
              <h1>{sectionHeading.title}</h1>
              <p>{sectionHeading.description}</p>
            </div>
          </header>
          {activeSection === "tables" && <>
            {menuError && <p className="table-feedback table-feedback--error" role="alert">{menuError}</p>}
            <TablesGrid restaurantId={restaurant.id} categories={categories} products={products} />
          </>}
          {activeSection === "menu" && <MenuManagement restaurantId={restaurant.id} onMenuChanged={() => setMenuRefreshKey((key) => key + 1)} />}
          {activeSection === "history" && <OrderHistory restaurantId={restaurant.id} />}
        </main>
      </div>
    </div>
  );
};
