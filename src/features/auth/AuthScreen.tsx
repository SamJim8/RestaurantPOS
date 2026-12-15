import { useState, type FormEvent } from "react";
import { supabase } from "../../shared/lib/supabase";

type AuthMode = "SIGN_IN" | "SIGN_UP";

const DEMO_CREDENTIALS = {
  email: "demo@pos.com",
  password: "RestaurantPOS2026"
};

export const AuthScreen = () => {
  const [mode, setMode] = useState<AuthMode>("SIGN_IN");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const signIn = async (loginEmail: string, loginPassword: string) => {
    if (!supabase) return;
    setSubmitting(true);
    setError("");
    setMessage("");
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: loginEmail.trim(),
        password: loginPassword
      });
      if (signInError) throw signInError;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo iniciar sesión.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    if (mode === "SIGN_IN") {
      await signIn(email, password);
      return;
    }

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      const { data, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).toString()
        }
      });
      if (signUpError) throw signUpError;

      if (!data.session) {
        setMessage("Revisa tu correo para confirmar la cuenta y luego inicia sesión.");
      } else {
        setMessage("Cuenta creada. Ahora registra los datos de tu restaurante.");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo completar la operación.");
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setMessage("");
  };

  const signInToDemo = () => {
    setEmail(DEMO_CREDENTIALS.email);
    setPassword(DEMO_CREDENTIALS.password);
    void signIn(DEMO_CREDENTIALS.email, DEMO_CREDENTIALS.password);
  };

  return (
    <main className="access-page access-page--auth">
      <section className="access-card access-card--auth" aria-labelledby="access-title">
        <div className="access-story">
          <div className="access-story__topline">
            <img
              className="access-story__icon"
              src="./waiter-line.svg"
              alt=""
              aria-hidden="true"
            />
            <span>Restaurant POS</span>
          </div>
          <div className="access-story__body">
            <p className="access-story__eyebrow">OPERACIÓN DE SALÓN</p>
            <h1>Tu restaurante, en un solo lugar</h1>
            <p>Un espacio sencillo para organizar el trabajo diario de tu restaurante.</p>
          </div>
          <div className="access-story__footer">
            <span>MESAS</span><i /> <span>COMANDAS</span><i /> <span>SERVICIO</span>
          </div>
          <span className="access-story__ornament" aria-hidden="true">R</span>
        </div>

        <div className="access-panel">
          <h2 id="access-title">{mode === "SIGN_IN" ? "Iniciar sesión" : "Crear cuenta"}</h2>
          <p className="access-panel__description">
            {mode === "SIGN_IN"
              ? "Ingresa a tu cuenta para administrar tu restaurante."
              : "Registra tu cuenta para comenzar."}
          </p>

          {mode === "SIGN_IN" && (
            <aside className="demo-access" aria-label="Acceso a la cuenta de demostración">
              <div className="demo-access__copy">
                <p className="demo-access__eyebrow">PRUEBA EL POS</p>
                <h3>Cuenta de demostración</h3>
                <p>Entra y explora el sistema. Los datos se pueden restaurar desde el menú.</p>
              </div>
              <dl className="demo-access__credentials">
                <div><dt>Correo</dt><dd><code>{DEMO_CREDENTIALS.email}</code></dd></div>
                <div><dt>Contraseña</dt><dd><code>{DEMO_CREDENTIALS.password}</code></dd></div>
              </dl>
              <button className="demo-access__button" type="button" onClick={signInToDemo} disabled={submitting}>
                {submitting ? "Ingresando…" : "Entrar con la cuenta demo"}
              </button>
            </aside>
          )}

          {mode === "SIGN_IN" && <p className="access-divider">O usa tu propia cuenta</p>}

          <form className="access-form" onSubmit={handleSubmit}>
            <label>
              Correo electrónico
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="nombre@correo.com"
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                autoComplete={mode === "SIGN_IN" ? "current-password" : "new-password"}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === "SIGN_IN" ? "••••••••" : "Al menos 8 caracteres"}
              />
            </label>

            {error && <p className="form-message form-message--error" role="alert">{error}</p>}
            {message && <p className="form-message form-message--success" role="status">{message}</p>}

            <button className="access-submit" type="submit" disabled={submitting}>
              {submitting ? "Un momento…" : mode === "SIGN_IN" ? "Iniciar sesión" : "Crear mi cuenta"}
            </button>
          </form>

          <div className="access-switch">
            <span>{mode === "SIGN_IN" ? "¿No tienes una cuenta?" : "¿Ya tienes una cuenta?"}</span>
            <button
              type="button"
              onClick={() => switchMode(mode === "SIGN_IN" ? "SIGN_UP" : "SIGN_IN")}
            >
              {mode === "SIGN_IN" ? "Crear cuenta" : "Iniciar sesión"}
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
