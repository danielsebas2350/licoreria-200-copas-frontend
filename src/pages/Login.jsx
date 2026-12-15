import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wine, LockKeyhole, Mail } from "lucide-react";
import { iniciarSesion } from "../services/api";

const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;

export default function Login() {
  const [correo, setCorreo] = useState("admin@200copas.com");
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  const [captchaToken, setCaptchaToken] = useState("");
  const [captchaListo, setCaptchaListo] = useState(false);

  const navigate = useNavigate();
  const captchaRef = useRef(null);
  const widgetIdRef = useRef(null);

  useEffect(() => {
    if (!SITE_KEY) {
      setError("No está configurada la Sitekey de Cloudflare.");
      return;
    }

    let cancelado = false;

    function renderizarCaptcha() {
      if (
        cancelado ||
        !window.turnstile ||
        !captchaRef.current ||
        widgetIdRef.current !== null
      ) {
        return;
      }

      widgetIdRef.current = window.turnstile.render(
        captchaRef.current,
        {
          sitekey: SITE_KEY,
          callback: (token) => {
            setCaptchaToken(token);
            setCaptchaListo(true);
            setError("");
          },
          "expired-callback": () => {
            setCaptchaToken("");
            setCaptchaListo(false);
          },
          "error-callback": () => {
            setCaptchaToken("");
            setCaptchaListo(false);
            setError("No se pudo cargar la verificación CAPTCHA.");
          },
        }
      );
    }

    if (window.turnstile) {
      renderizarCaptcha();
    } else {
      let script = document.querySelector(
        'script[src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"]'
      );

      if (!script) {
        script = document.createElement("script");
        script.src =
          "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
        script.async = true;
        script.defer = true;
        document.head.appendChild(script);
      }

      script.addEventListener("load", renderizarCaptcha);
      script.addEventListener("error", () => {
        if (!cancelado) {
          setError("No se pudo cargar Cloudflare Turnstile.");
        }
      });

      if (window.turnstile) {
        renderizarCaptcha();
      }
    }

    return () => {
      cancelado = true;

      if (
        widgetIdRef.current !== null &&
        window.turnstile
      ) {
        window.turnstile.remove(widgetIdRef.current);
        widgetIdRef.current = null;
      }
    };
  }, []);

  async function entrar(e) {
    e.preventDefault();
    setError("");

    if (!correo || !clave) {
      setError("Completa el correo y la contraseña.");
      return;
    }

    if (!captchaToken) {
      setError("Completa la verificación CAPTCHA.");
      return;
    }

    try {
      setCargando(true);
      await iniciarSesion(correo, clave, captchaToken);
      navigate("/", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.message ||
          "No se pudo iniciar sesión. Verifica tus credenciales y el backend."
      );

      setCaptchaToken("");
      setCaptchaListo(false);

      if (
        widgetIdRef.current !== null &&
        window.turnstile
      ) {
        window.turnstile.reset(widgetIdRef.current);
      }
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="login-screen">
      <form className="login-card" onSubmit={entrar}>
        <div className="login-logo">
          <Wine size={30} />
        </div>

        <h1>200 COPAS</h1>
        <p>Ingresa al panel de administración</p>

        <label>Correo electrónico</label>

        <div className="input-icon">
          <Mail size={17} />
          <input
            type="email"
            value={correo}
            onChange={(e) => setCorreo(e.target.value)}
            placeholder="correo@ejemplo.com"
            required
          />
        </div>

        <label>Contraseña</label>

        <div className="input-icon">
          <LockKeyhole size={17} />
          <input
            type="password"
            value={clave}
            onChange={(e) => setClave(e.target.value)}
            placeholder="Ingresa tu contraseña"
            required
          />
        </div>

        <div
          ref={captchaRef}
          style={{
            display: "flex",
            justifyContent: "center",
            marginTop: "18px",
            marginBottom: "12px",
          }}
        />

        {error && <div className="error-text">{error}</div>}

        <button
          className="btn-primary full"
          disabled={cargando || !captchaListo || !captchaToken}
        >
          {cargando ? "Conectando..." : "Iniciar sesión"}
        </button>

        <small className="demo-note">
          Acceso validado por el servidor.
        </small>
      </form>
    </div>
  );
}