import { useState, type FormEvent } from "react";
import { supabase } from "../../shared/lib/supabase";

type AuthMode = "SIGN_IN" | "SIGN_UP";

export const AuthScreen = () => {
  const [mode, setMode] = useState<AuthMode>("SIGN_IN");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;

    setSubmitting(true);
    setError("");
    setMessage("");

    try {
      if (mode === "SIGN_UP") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password
        });
        if (signUpError) throw signUpError;

        if (!data.session) {
          setMessage("Revisa tu correo para confirmar la cuenta y luego inicia sesión.");
        } else {
          setMessage("Cuenta creada. Ahora registra los datos de tu restaurante.");
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (signInError) throw signInError;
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
