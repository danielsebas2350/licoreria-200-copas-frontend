import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";

import {
  Package,
  ShoppingCart,
  TrendingUp,
  AlertTriangle,
  ArrowUpRight,
  Warehouse,
  ClipboardList,
  RefreshCw,
  Activity,
  CalendarDays
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from "recharts";

import { obtenerDashboard } from "../services/api";

export default function Dashboard() {
  const { permisos = [] } = useOutletContext() || {};

  const tienePermiso = (permiso) =>
    permisos.includes(permiso);

  const puedeRegistrarProductos = tienePermiso("products.create");
  const puedeRegistrarVentas = tienePermiso("sales.create");
  const puedeRegistrarCompras = tienePermiso("purchases.create");
  const puedeAjustarInventario = tienePermiso("adjustments.create");

  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [compras, setCompras] = useState([]);
  const [inventarios, setInventarios] = useState([]);
  const [proveedores, setProveedores] = useState([]);

  const [permisosDashboard, setPermisosDashboard] = useState({});
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  async function cargarDatos() {
    try {
      setCargando(true);
      setError("");

      const datos = await obtenerDashboard();

      setProductos(datos.productos || []);
      setVentas(datos.ventas || []);
      setCompras(datos.compras || []);
      setInventarios(datos.inventarios || []);
      setProveedores(datos.proveedores || []);

      setPermisosDashboard(datos.permisos || {});
    } catch (e) {
      setError(
        e.response?.data?.message ||
        "No se pudo consultar la información del Dashboard."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargarDatos();
  }, []);

  const puedeVerProductos =
    permisosDashboard.puedeVerProductos === true;

  const puedeVerVentas =
    permisosDashboard.puedeVerVentas === true;

  const puedeVerCompras =
    permisosDashboard.puedeVerCompras === true;

  const puedeVerInventario =
    permisosDashboard.puedeVerInventario === true;

  const puedeVerReportes =
    permisosDashboard.puedeVerReportes === true;

  const dinero = (valor) =>
    `Bs ${Number(valor || 0).toFixed(2)}`;

  const formatoFecha = (valor) => {
    if (!valor) return "Sin fecha";

    const fecha = new Date(valor);

    return Number.isNaN(fecha.getTime())
      ? "Fecha no disponible"
      : fecha.toLocaleString("es-BO");
  };

  const fechaClave = (fecha) => {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, "0");
    const dia = String(fecha.getDate()).padStart(2, "0");

    return `${anio}-${mes}-${dia}`;
  };

  const ventasValidas = puedeVerVentas
    ? ventas.filter(
        (venta) =>
          String(venta.estado).toUpperCase() !== "ANULADA"
      )
    : [];

  const comprasValidas = puedeVerCompras
    ? compras.filter(
        (compra) =>
          String(compra.estado).toUpperCase() !== "ANULADA"
      )
    : [];

  const productosActivos = puedeVerProductos
    ? productos.filter(
        (producto) =>
          producto.activo !== false &&
          producto.activo !== 0 &&
          producto.activo !== "0"
      )
    : [];

  const totalVentas = ventasValidas.reduce(
    (total, venta) =>
      total + Number(venta.total || 0),
    0
  );

  const totalCompras = comprasValidas.reduce(
    (total, compra) =>
      total + Number(compra.total || 0),
    0
  );

  // Alertas de inventario
  const alertasStock = puedeVerInventario
    ? inventarios.map((item) => {
        const producto = productos.find(
          (p) => String(p.id) === String(item.idProducto)
        );

        const stock = Number(item.stockActual || 0);
        const minimo = Number(producto?.stockMinimo || 0);

        return {
          id: item.id,
          producto:
            producto?.nombre || `Producto #${item.idProducto}`,
          codigo: producto?.codigo || "-",
          stock,
          minimo,
          agotado: stock <= 0,
          bajo: stock > 0 && stock <= minimo
        };
      })
    : [];

  // Productos sin registro de inventario
  if (puedeVerInventario && puedeVerProductos) {
    productosActivos.forEach((producto) => {
      const existe = inventarios.some(
        (item) =>
          String(item.idProducto) === String(producto.id)
      );

      if (!existe) {
        alertasStock.push({
          id: `sin-${producto.id}`,
          producto: producto.nombre,
          codigo: producto.codigo || "-",
          stock: 0,
          minimo: Number(producto.stockMinimo || 0),
          agotado: true,
          bajo: false
        });
      }
    });
  }

  const productosAgotados = alertasStock.filter(
    (item) => item.agotado
  );

  const productosStockBajo = alertasStock.filter(
    (item) => item.bajo
  );

  const alertas = alertasStock.filter(
    (item) => item.agotado || item.bajo
  );

  // Gráfico de ventas de los últimos siete días
  const hoy = new Date();

  const ultimosSieteDias = Array.from(
    { length: 7 },
    (_, index) => {
      const fecha = new Date(hoy);
      fecha.setDate(hoy.getDate() - (6 - index));

      return {
        clave: fechaClave(fecha),
        dia: fecha.toLocaleDateString("es-BO", {
          weekday: "short",
          day: "2-digit"
        }),
        total: 0
      };
    }
  );

  ventasValidas.forEach((venta) => {
    if (!venta.fecha) return;

    const fechaVenta = new Date(venta.fecha);

    if (Number.isNaN(fechaVenta.getTime())) return;

    const clave = fechaClave(fechaVenta);

    const dia = ultimosSieteDias.find(
      (item) => item.clave === clave
    );

    if (dia) {
      dia.total += Number(venta.total || 0);
    }
  });

  // Actividad reciente según datos autorizados
  const operacionesRecientes = [
    ...(puedeVerVentas
      ? ventasValidas.map((venta) => ({
          id: `venta-${venta.id}`,
          numero: venta.id,
          tipo: "Venta",
          fecha: venta.fecha,
          total: Number(venta.total || 0),
          estado: venta.estado
        }))
      : []),

    ...(puedeVerCompras
      ? comprasValidas.map((compra) => {
          const proveedor = proveedores.find(
            (p) =>
              String(p.id) === String(compra.idProveedor)
          );

          return {
            id: `compra-${compra.id}`,
            numero: compra.id,
            tipo: "Compra",
            proveedor:
              proveedor?.nombre || "Proveedor no disponible",
            fecha: compra.fecha,
            total: Number(compra.total || 0),
            estado: compra.estado
          };
        })
      : [])
  ]
    .sort(
      (a, b) =>
        new Date(b.fecha || 0) - new Date(a.fecha || 0)
    )
    .slice(0, 6);

  // Tarjetas según los permisos del backend
  const tarjetas = [
    ...(puedeVerProductos
      ? [
          {
            titulo: "Productos registrados",
            valor: productosActivos.length,
            detalle: "Productos activos en el catálogo",
            icono: Package,
            color: "purple"
          }
        ]
      : []),

    ...(puedeVerVentas
      ? [
          {
            titulo: "Ventas vigentes",
            valor: ventasValidas.length,
            detalle: `${dinero(totalVentas)} acumulados`,
            icono: ShoppingCart,
            color: "blue"
          }
        ]
      : []),

    ...(puedeVerCompras
      ? [
          {
            titulo: "Compras vigentes",
            valor: comprasValidas.length,
            detalle: `${dinero(totalCompras)} acumulados`,
            icono: TrendingUp,
            color: "green"
          }
        ]
      : []),

    ...(puedeVerInventario
      ? [
          {
            titulo: "Alertas de inventario",
            valor: alertas.length,
            detalle: `${productosAgotados.length} agotados · ${productosStockBajo.length} con stock bajo`,
            icono: AlertTriangle,
            color: "orange"
          }
        ]
      : [])
  ];

  if (cargando) {
    return (
      <div className="page-heading">
        <div>
          <span className="eyebrow">RESUMEN GENERAL</span>
          <h1>Panel principal</h1>
          <p>Consultando información del sistema...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">RESUMEN GENERAL</span>
          <h1>Panel principal</h1>
          <p>
            Información general de la Licorería 200 Copas.
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={cargarDatos}
          disabled={cargando}
        >
          <RefreshCw size={15} />
          Actualizar
        </button>
      </div>

      {error && (
        <div className="notice">
          {error}
        </div>
      )}

      {/* INDICADORES GENERALES */}
      <div className="stats-grid">
        {tarjetas.map((tarjeta) => {
          const Icono = tarjeta.icono;

          return (
            <div className="stat-card" key={tarjeta.titulo}>
              <div className={`stat-icon ${tarjeta.color}`}>
                <Icono size={21} />
              </div>

              <div className="stat-label">
                {tarjeta.titulo}
              </div>

              <div className="stat-value">
                {tarjeta.valor}
              </div>

              <div className="stat-detail">
                {tarjeta.detalle}
              </div>
            </div>
          );
        })}
      </div>

      {/* GRÁFICO Y ACCESOS RÁPIDOS */}
      <div className="dashboard-grid">
        {puedeVerVentas && (
          <section className="panel chart-panel">
            <div className="panel-heading">
              <div>
                <h2>
                  <TrendingUp size={18} />
                  Ventas de los últimos siete días
                </h2>

                <p>
                  Importe de las ventas no anuladas.
                </p>
              </div>

              <span className="tag">
                <CalendarDays size={13} />
                Últimos 7 días
              </span>
            </div>

            <div className="chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ultimosSieteDias}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#edf0f4"
                  />

                  <XAxis
                    dataKey="dia"
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    formatter={(valor) => dinero(valor)}
                    labelFormatter={(label) => `Día: ${label}`}
                  />

                  <Bar
                    dataKey="total"
                    name="Ventas"
                    fill="#15966b"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>
                <Activity size={18} />
                Accesos rápidos
              </h2>

              <p>
                Accede a las operaciones permitidas.
              </p>
            </div>
          </div>

          <div className="quick-list">
            {puedeRegistrarProductos && (
              <a href="/productos">
                <Package />
                Registrar producto
                <ArrowUpRight />
              </a>
            )}

            {puedeRegistrarCompras && (
              <a href="/compras">
                <ClipboardList />
                Registrar compra
                <ArrowUpRight />
              </a>
            )}

            {puedeRegistrarVentas && (
              <a href="/ventas">
                <ShoppingCart />
                Registrar venta
                <ArrowUpRight />
              </a>
            )}

            {puedeVerInventario && (
              <a href="/inventario">
                <Warehouse />
                Consultar inventario
                <ArrowUpRight />
              </a>
            )}

            {puedeAjustarInventario && (
              <a href="/ajustes">
                <RefreshCw />
                Ajustar inventario
                <ArrowUpRight />
              </a>
            )}

            {!puedeRegistrarProductos &&
              !puedeRegistrarCompras &&
              !puedeRegistrarVentas &&
              !puedeVerInventario &&
              !puedeAjustarInventario && (
                <p className="empty">
                  No hay accesos rápidos disponibles.
                </p>
              )}
          </div>
        </section>
      </div>

      {/* ALERTAS DE INVENTARIO */}
      {puedeVerInventario && (
        <section className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h2>
                <AlertTriangle size={18} />
                Alertas de inventario
              </h2>

              <p>
                Productos agotados o con existencias iguales o inferiores al mínimo.
              </p>
            </div>

            <a href="/inventario" className="text-link">
              Ver inventario
            </a>
          </div>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Producto</th>
                  <th>Stock actual</th>
                  <th>Stock mínimo</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {alertas.slice(0, 6).map((item) => (
                  <tr key={item.id}>
                    <td>{item.codigo}</td>

                    <td className="strong-cell">
                      {item.producto}
                    </td>

                    <td>
                      {item.stock.toFixed(3)}
                    </td>

                    <td>
                      {item.minimo.toFixed(3)}
                    </td>

                    <td>
                      {item.agotado ? (
                        <span className="status-badge danger">
                          Agotado
                        </span>
                      ) : (
                        <span className="status-badge danger">
                          Stock bajo
                        </span>
                      )}
                    </td>
                  </tr>
                ))}

                {!alertas.length && (
                  <tr>
                    <td colSpan="5" className="empty">
                      No existen alertas de inventario.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ACTIVIDAD RECIENTE */}
      {(puedeVerVentas || puedeVerCompras) && (
        <section className="panel table-panel">
          <div className="panel-heading">
            <div>
              <h2>
                <Activity size={18} />
                Actividad reciente
              </h2>

              <p>
                {puedeVerVentas && puedeVerCompras
                  ? "Últimas ventas y compras registradas."
                  : puedeVerVentas
                    ? "Últimas ventas registradas."
                    : "Últimas compras registradas."}
              </p>
            </div>
          </div>

          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Operación</th>
                  <th>Fecha</th>

                  {puedeVerCompras && (
                    <th>Proveedor</th>
                  )}

                  <th>Importe</th>
                  <th>Estado</th>
                </tr>
              </thead>

              <tbody>
                {operacionesRecientes.map((item) => (
                  <tr key={item.id}>
                    <td className="strong-cell">
                      {item.tipo} #{item.numero}
                    </td>

                    <td>
                      {formatoFecha(item.fecha)}
                    </td>

                    {puedeVerCompras && (
                      <td>
                        {item.tipo === "Compra"
                          ? item.proveedor
                          : "—"}
                      </td>
                    )}

                    <td>
                      {dinero(item.total)}
                    </td>

                    <td>
                      <span className="status-pill">
                        {item.estado || "Registrada"}
                      </span>
                    </td>
                  </tr>
                ))}

                {!operacionesRecientes.length && (
                  <tr>
                    <td
                      colSpan={puedeVerCompras ? 5 : 4}
                      className="empty"
                    >
                      Todavía no existen operaciones registradas.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}