
import {
  Navigate,
  Route,
  Routes,
  useOutletContext
} from "react-router-dom";

import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import CrudPage from "./pages/CrudPage";
import OperationsPage from "./pages/OperationsPage";
import Login from "./pages/Login";
import Reports from "./pages/Reports";
import { modules } from "./data/modules";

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

function RutaProtegida({ permiso, children }) {
  const contexto = useOutletContext();
  const permisos = contexto?.permisos || [];

  if (!permisos.includes(permiso)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route
        path="/login"
        element={<Login />}
      />

      <Route element={<Layout />}>
        <Route
          index
          element={
            <RutaProtegida permiso="dashboard.read">
              <Dashboard />
            </RutaProtegida>
          }
        />

        {modules.map((modulo) => (
          <Route
            key={modulo.path}
            path={modulo.path}
            element={
              <RutaProtegida
                permiso={permisosModulos[modulo.endpoint]}
              >
                <CrudPage module={modulo} />
              </RutaProtegida>
            }
          />
        ))}

        <Route
          path="compras"
          element={
            <RutaProtegida permiso="purchases.create">
              <OperationsPage type="compras" />
            </RutaProtegida>
          }
        />

        <Route
          path="ventas"
          element={
            <RutaProtegida permiso="sales.create">
              <OperationsPage type="ventas" />
            </RutaProtegida>
          }
        />

        <Route
          path="ajustes"
          element={
            <RutaProtegida permiso="adjustments.create">
              <OperationsPage type="ajustes" />
            </RutaProtegida>
          }
        />

        <Route
          path="reportes"
          element={
            <RutaProtegida permiso="reports.read">
              <Reports />
            </RutaProtegida>
          }
        />

        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />
      </Route>
    </Routes>
  );
}
