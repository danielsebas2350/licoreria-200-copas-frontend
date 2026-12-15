
import { useEffect, useState } from "react";
import {
  FileText,
  Package,
  ShoppingCart,
  TrendingUp,
  Warehouse,
  ClipboardList,
  BarChart3,
  AlertTriangle
} from "lucide-react";

import { listar } from "../services/api";

export default function Reports() {
  const [productos, setProductos] = useState([]);
  const [ventas, setVentas] = useState([]);
  const [compras, setCompras] = useState([]);
  const [inventarios, setInventarios] = useState([]);
  const [detallesVentas, setDetallesVentas] = useState([]);
  const [detallesCompras, setDetallesCompras] = useState([]);
  const [proveedores, setProveedores] = useState([]);
  const [almacenes, setAlmacenes] = useState([]);

  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    async function cargarReportes() {
      try {
        setCargando(true);
        setError("");

        const resultados = await Promise.all([
          listar("products"),
          listar("sales"),
          listar("purchases"),
          listar("inventory"),
          listar("sale-details"),
          listar("purchase-details"),
          listar("suppliers"),
          listar("warehouses")
        ]);

        setProductos(resultados[0]);
        setVentas(resultados[1]);
        setCompras(resultados[2]);
        setInventarios(resultados[3]);
        setDetallesVentas(resultados[4]);
        setDetallesCompras(resultados[5]);
        setProveedores(resultados[6]);
        setAlmacenes(resultados[7]);
      } catch (e) {
        setError(
          e.response?.data?.message ||
          "No se pudieron generar los reportes."
        );
      } finally {
        setCargando(false);
      }
    }

    cargarReportes();
  }, []);

  // Operaciones vigentes
  const ventasValidas = ventas.filter(
    x => String(x.estado).toUpperCase() !== "ANULADA"
  );

  const comprasValidas = compras.filter(
    x => String(x.estado).toUpperCase() !== "ANULADA"
  );

  // Funciones auxiliares
  const dinero = valor =>
    `Bs ${Number(valor || 0).toFixed(2)}`;

  const cantidad = valor =>
    Number(valor || 0).toFixed(3);

  const fecha = valor => {
    if (!valor) return "Sin fecha";

    const date = new Date(valor);

    return Number.isNaN(date.getTime())
      ? "Fecha no disponible"
      : date.toLocaleString("es-BO");
  };

  const obtenerProducto = id =>
    productos.find(
      p => String(p.id) === String(id)
    );

  const nombreProducto = id =>
    obtenerProducto(id)?.nombre || `Producto #${id}`;

  const nombreProveedor = id =>
    proveedores.find(
      p => String(p.id) === String(id)
    )?.nombre || `Proveedor #${id}`;

  const nombreAlmacen = id =>
    almacenes.find(
      a => String(a.id) === String(id)
    )?.nombre || `Almacén #${id}`;

  // Detalles de ventas vigentes
  const detallesVentasValidas = detallesVentas.filter(d =>
    ventasValidas.some(
      v => String(v.id) === String(d.idVenta)
    )
  );

  // Detalles de compras vigentes
  const detallesComprasValidas = detallesCompras.filter(d =>
    comprasValidas.some(
      c => String(c.id) === String(d.idCompra)
    )
  );

  // Productos más vendidos
  const ventasPorProducto = {};

  detallesVentasValidas.forEach(d => {
    const id = String(d.idProducto);

    if (!ventasPorProducto[id]) {
      ventasPorProducto[id] = {
        idProducto: id,
        nombre: nombreProducto(id),
        cantidad: 0,
        subtotal: 0
      };
    }

    ventasPorProducto[id].cantidad += Number(d.cantidad || 0);
    ventasPorProducto[id].subtotal += Number(d.subtotal || 0);
  });

  const productosMasVendidos = Object.values(
    ventasPorProducto
  ).sort((a, b) => b.cantidad - a.cantidad);

  // Inventario relacionado con productos y almacenes
  const inventarioReporte = inventarios.map(item => {
    const producto = obtenerProducto(item.idProducto);

    const stock = Number(item.stockActual || 0);
    const minimo = Number(producto?.stockMinimo || 0);

    return {
      id: item.id,
      nombre: producto?.nombre || `Producto #${item.idProducto}`,
      codigo: producto?.codigo || "-",
      almacen: nombreAlmacen(item.idAlmacen),
      stock,
      minimo,
      bajo: stock <= minimo
    };
  });

  // Productos sin registro de inventario
  productos.forEach(producto => {
    const existe = inventarios.some(
      i => String(i.idProducto) === String(producto.id)
    );

    if (!existe) {
      inventarioReporte.push({
        id: `sin-${producto.id}`,
        nombre: producto.nombre,
        codigo: producto.codigo,
        almacen: "Sin asignar",
        stock: 0,
        minimo: Number(producto.stockMinimo || 0),
        bajo: true
      });
    }
  });

  const productosStockBajo = inventarioReporte.filter(
    item => item.bajo
  );

  const totalVentas = ventasValidas.reduce(
    (s, x) => s + Number(x.total || 0),
    0
  );

  const totalCompras = comprasValidas.reduce(
    (s, x) => s + Number(x.total || 0),
    0
  );

  if (cargando) {
    return (
      <div className="page-heading">
        <div>
          <span className="eyebrow">ANÁLISIS</span>
          <h1>Reportes</h1>
          <p>Cargando información del sistema...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">ANÁLISIS</span>
          <h1>Reportes</h1>
          <p>
            Resumen de la actividad registrada en el sistema.
          </p>
        </div>
      </div>

      {error && (
        <div className="notice">
          {error}
        </div>
      )}

      {/* INDICADORES GENERALES */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">
            <Package />
          </div>
          <div className="stat-label">Productos</div>
          <div className="stat-value">{productos.length}</div>
          <div className="stat-detail">
            Registros del catálogo
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <ShoppingCart />
          </div>
          <div className="stat-label">Ventas vigentes</div>
          <div className="stat-value">
            {ventasValidas.length}
          </div>
          <div className="stat-detail">
            {dinero(totalVentas)} acumulados
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <TrendingUp />
          </div>
          <div className="stat-label">Compras vigentes</div>
          <div className="stat-value">
            {comprasValidas.length}
          </div>
          <div className="stat-detail">
            {dinero(totalCompras)} acumulados
          </div>
        </div>
      </div>

      {/* REPORTE DE PRODUCTOS */}
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>
              <FileText size={19} /> Reporte de productos
            </h2>
            <p>Listado del catálogo actual</p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th>ID categoría</th>
                <th>Precio venta</th>
                <th>Stock mínimo</th>
              </tr>
            </thead>

            <tbody>
              {productos.map(p => (
                <tr key={p.id}>
                  <td>{p.codigo}</td>
                  <td>{p.nombre}</td>
                  <td>{p.idCategoria}</td>
                  <td>{dinero(p.precioVenta)}</td>
                  <td>{cantidad(p.stockMinimo)}</td>
                </tr>
              ))}

              {!productos.length && (
                <tr>
                  <td colSpan="5" className="empty">
                    No existen productos registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* REPORTE DE VENTAS */}
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>
              <ShoppingCart size={19} /> Reporte de ventas
            </h2>
            <p>
              Detalle de productos vendidos en operaciones vigentes
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID venta</th>
                <th>Fecha</th>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Precio unitario</th>
                <th>Subtotal</th>
              </tr>
            </thead>

            <tbody>
              {ventasValidas.flatMap(venta => {
                const detalles = detallesVentasValidas.filter(
                  d => String(d.idVenta) === String(venta.id)
                );

                return detalles.map(d => (
                  <tr key={d.id}>
                    <td>{venta.id}</td>
                    <td>{fecha(venta.fecha)}</td>
                    <td>{nombreProducto(d.idProducto)}</td>
                    <td>{cantidad(d.cantidad)}</td>
                    <td>{dinero(d.precioUnitario)}</td>
                    <td>{dinero(d.subtotal)}</td>
                  </tr>
                ));
              })}

              {!detallesVentasValidas.length && (
                <tr>
                  <td colSpan="6" className="empty">
                    No existen detalles de ventas vigentes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* REPORTE DE COMPRAS */}
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>
              <ClipboardList size={19} /> Reporte de compras
            </h2>
            <p>
              Productos adquiridos y costos registrados
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID compra</th>
                <th>Fecha</th>
                <th>Proveedor</th>
                <th>Producto</th>
                <th>Cantidad</th>
                <th>Costo unitario</th>
                <th>Subtotal</th>
              </tr>
            </thead>

            <tbody>
              {comprasValidas.flatMap(compra => {
                const detalles = detallesComprasValidas.filter(
                  d => String(d.idCompra) === String(compra.id)
                );

                return detalles.map(d => (
                  <tr key={d.id}>
                    <td>{compra.id}</td>
                    <td>{fecha(compra.fecha)}</td>
                    <td>{nombreProveedor(compra.idProveedor)}</td>
                    <td>{nombreProducto(d.idProducto)}</td>
                    <td>{cantidad(d.cantidad)}</td>
                    <td>{dinero(d.costoUnitario)}</td>
                    <td>{dinero(d.subtotal)}</td>
                  </tr>
                ));
              })}

              {!detallesComprasValidas.length && (
                <tr>
                  <td colSpan="7" className="empty">
                    No existen detalles de compras vigentes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* REPORTE DE INVENTARIO */}
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>
              <Warehouse size={19} /> Reporte de inventario
            </h2>
            <p>
              Existencias actuales y niveles mínimos por almacén
            </p>
          </div>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">
              <Package />
            </div>
            <div className="stat-label">
              Registros de inventario
            </div>
            <div className="stat-value">
              {inventarios.length}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <Warehouse />
            </div>
            <div className="stat-label">Almacenes</div>
            <div className="stat-value">
              {almacenes.length}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple">
              <AlertTriangle />
            </div>
            <div className="stat-label">Stock bajo o igual al mínimo</div>
            <div className="stat-value">
              {productosStockBajo.length}
            </div>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Producto</th>
                <th>Almacén</th>
                <th>Stock actual</th>
                <th>Stock mínimo</th>
                <th>Estado</th>
              </tr>
            </thead>

            <tbody>
              {inventarioReporte.map(item => (
                <tr key={item.id}>
                  <td>{item.codigo}</td>
                  <td>{item.nombre}</td>
                  <td>{item.almacen}</td>
                  <td>{cantidad(item.stock)}</td>
                  <td>{cantidad(item.minimo)}</td>
                  <td>
                    {item.bajo ? (
                      <span className="status-badge danger">
                        Stock bajo
                      </span>
                    ) : (
                      <span className="status-badge success">
                        Normal
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {!inventarioReporte.length && (
                <tr>
                  <td colSpan="6" className="empty">
                    No existen registros de inventario.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PRODUCTOS MÁS VENDIDOS */}
      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>
              <BarChart3 size={19} /> Productos más vendidos
            </h2>
            <p>
              Clasificación según cantidades de ventas vigentes
            </p>
          </div>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Posición</th>
                <th>Producto</th>
                <th>Cantidad vendida</th>
                <th>Importe vendido</th>
              </tr>
            </thead>

            <tbody>
              {productosMasVendidos.map((item, index) => (
                <tr key={item.idProducto}>
                  <td>{index + 1}</td>
                  <td>{item.nombre}</td>
                  <td>{cantidad(item.cantidad)}</td>
                  <td>{dinero(item.subtotal)}</td>
                </tr>
              ))}

              {!productosMasVendidos.length && (
                <tr>
                  <td colSpan="4" className="empty">
                    Todavía no existen ventas vigentes.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
