
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  LogOut,
  Wine,
  BarChart3,
  ShoppingBasket,
  ShoppingCart,
  SlidersHorizontal
} from "lucide-react";

import { modules } from "../data/modules";
import { obtenerPerfil } from "../services/api";
import Icon from "./Icon";

const permisosModulos = {
  products: "products.read",
  categories: "categories.read",
  suppliers: "suppliers.read",
  users: "users.read",
  roles: "roles.read",
  permissions: "permissions.read",
  "user-roles": "roles.read",
  "role-permissions": "permissions.read",
  inventory: "inventory.read",
  "inventory-movements": "movements.read"
};

export default function Layout() {
  const navigate = useNavigate();

  const [usuario, setUsuario] = useState(null);
  const [validando, setValidando] = useState(true);

  useEffect(() => {
    let activo = true;

    obtenerPerfil()
      .then((perfil) => {
        if (activo) {
          const guardado = JSON.parse(
            localStorage.getItem("usuario") || "{}"
          );

          setUsuario({
            ...guardado,
            ...perfil
          });
        }
      })
      .catch(() => {
        localStorage.removeItem("token");
        localStorage.removeItem("usuario");
        navigate("/login", { replace: true });
      })
      .finally(() => {
        if (activo) setValidando(false);
      });

    return () => {
      activo = false;
    };
  }, [navigate]);

  const cerrarSesion = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    navigate("/login", { replace: true });
  };

  if (validando) {
    return (
      <div className="login-screen">
        <div className="login-card">
          Verificando sesión...
        </div>
      </div>
    );
  }

  if (!usuario) return null;

  const permisos = usuario.permisos || [];

  const tienePermiso = (permiso) =>
    permisos.includes(permiso);

  const modulosVisibles = modules.filter((modulo) => {
    const permiso = permisosModulos[modulo.endpoint];
    return permiso && tienePermiso(permiso);
  });

  const iniciales = (
    `${usuario.nombre?.[0] || "U"}${usuario.apellido?.[0] || ""}`
  ).toUpperCase();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <Wine size={23} />
          </div>
          <div>
            <b>200 COPAS</b>
            <small>LICORERÍA</small>
          </div>
        </div>

        <div className="menu-caption">
          MENÚ PRINCIPAL
        </div>

        <nav>
          {tienePermiso("dashboard.read") && (
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <LayoutDashboard size={18} />
              Panel principal
            </NavLink>
          )}

          {modulosVisibles.map((modulo) => (
            <NavLink
              key={modulo.path}
              to={`/${modulo.path}`}
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <Icon name={modulo.icon} />
              {modulo.title}
            </NavLink>
          ))}

          {tienePermiso("purchases.create") && (
            <NavLink
              to="/compras"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <ShoppingBasket size={18} />
              Compras
            </NavLink>
          )}

          {tienePermiso("sales.create") && (
            <NavLink
              to="/ventas"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <ShoppingCart size={18} />
              Ventas
            </NavLink>
          )}

          {tienePermiso("adjustments.create") && (
            <NavLink
              to="/ajustes"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <SlidersHorizontal size={18} />
              Ajustes
            </NavLink>
          )}

          {tienePermiso("reports.read") && (
            <NavLink
              to="/reportes"
              className={({ isActive }) =>
                isActive ? "nav-link active" : "nav-link"
              }
            >
              <BarChart3 size={18} />
              Reportes
            </NavLink>
          )}
        </nav>

        <div className="sidebar-bottom">
          <div className="user-mini">
            <div className="avatar">{iniciales}</div>
            <div>
              <b>
                {usuario.nombre} {usuario.apellido}
              </b>
              <small>{usuario.correo}</small>
            </div>
          </div>

          <button className="logout" onClick={cerrarSesion}>
            <LogOut size={17} />
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="topbar-kicker">
              GESTIÓN COMERCIAL
            </span>
            <b>Licorería 200 Copas</b>
          </div>

          <div className="topbar-user">
            <span className="status-dot"></span>
            Sesión activa
            <div className="avatar small">{iniciales}</div>
          </div>
        </header>

        <div className="page-container">
          <Outlet context={{ permisos, usuario }} />
        </div>

        <footer>
          © 2026 Licorería 200 Copas · Administración de inventario
        </footer>
      </main>
    </div>
  );
}
