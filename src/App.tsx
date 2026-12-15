import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { AuthScreen } from "./features/auth/AuthScreen";
import { RestaurantWorkspace } from "./features/restaurants/RestaurantWorkspace";
import { isSupabaseConfigured, supabase } from "./shared/lib/supabase";
import "./styles/App.css";
import "./styles/access.css";

const ServiceUnavailable = () => {
  return (
    <main className="access-page">
      <section className="access-card" aria-labelledby="config-title">
        <div className="access-card__brand">Restaurant POS</div>
        <p className="access-card__eyebrow">Restaurant POS</p>
        <h1 id="config-title">Acceso no disponible</h1>
        <p className="access-card__description">Estamos preparando el acceso al sistema. Inténtalo de nuevo más tarde.</p>
      </section>
    </main>
  );
};

const App = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    void supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setSession(data.session);
      setAuthLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  if (!isSupabaseConfigured) return <ServiceUnavailable />;
  if (authLoading) return <main className="access-page"><p className="loading-label">Cargando sesión…</p></main>;
  if (!session) return <AuthScreen />;
  return <RestaurantWorkspace session={session} />;
};

export default App;
 
