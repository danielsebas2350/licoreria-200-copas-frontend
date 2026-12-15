import { useEffect, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  listar,
  ejecutarOperacion,
  anularOperacion
} from "../services/api";

const config = {
  compras: {
    title: "Compras",
    kind: "purchases",
    description:
      "Registra compras, actualiza los precios de los productos y genera movimientos de inventario."
  },
  ventas: {
    title: "Ventas",
    kind: "sales",
    description:
      "Registra ventas utilizando automáticamente el precio vigente de cada producto."
  },
  ajustes: {
    title: "Ajustes de inventario",
    kind: "adjustments",
    description:
      "Registra entradas o salidas justificadas y conserva el historial."
  }
};

const nuevoDetalle = (id = 1) => ({
  id,
  idProducto: "",
  cantidad: "1",
  importe: "",
  nuevoPrecioVenta: ""
});

const nuevoDetalleVenta = (id = 1) => ({
  id,
  idProducto: "",
  cantidad: "1"
});

export default function OperationsPage({ type }) {
  const cfg = config[type];

  const contexto = useOutletContext();
  const permisosUsuario = contexto?.permisos || [];

  const puedeRegistrar = permisosUsuario.includes(
    `${cfg.kind}.create`
  );

  const puedeAnular = permisosUsuario.includes(
    `${cfg.kind}.cancel`
  );

  const [rows, setRows] = useState([]);
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [suppliers, setSuppliers] = useState([]);

  const [purchaseDetails, setPurchaseDetails] = useState([]);
  const [saleDetails, setSaleDetails] = useState([]);
  const [adjustmentDetails, setAdjustmentDetails] = useState([]);
  const [inventory, setInventory] = useState([]);

  const [form, setForm] = useState({
    idAlmacen: "",
    idProveedor: "",
    idProducto: "",
    cantidad: "1",
    tipo: "ENTRADA",
    motivo: ""
  });

  const [detalles, setDetalles] = useState([nuevoDetalle()]);
  const [siguienteDetalle, setSiguienteDetalle] = useState(2);

  // Detalles independientes para el carrito de ventas.
  const [saleFormDetails, setSaleFormDetails] = useState([
    nuevoDetalleVenta()
  ]);
  const [nextSaleDetailId, setNextSaleDetailId] = useState(2);

  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function cargar() {
    try {
      const [
        r,
        p,
        w,
        s,
        compras,
        ventas,
        ajustes,
        existencias
      ] = await Promise.all([
        listar(cfg.kind),
        listar("products"),
        listar("warehouses"),

        type === "compras"
          ? listar("suppliers")
          : Promise.resolve([]),

        type === "compras"
          ? listar("purchase-details")
          : Promise.resolve([]),

        type === "ventas"
          ? listar("sale-details")
          : Promise.resolve([]),

        type === "ajustes"
          ? listar("adjustment-details")
          : Promise.resolve([]),

        type === "ajustes"
          ? listar("inventory")
          : Promise.resolve([])
      ]);

      setRows(r);
      setProducts(p.filter(x => x.activo !== false));
      setWarehouses(w.filter(x => x.activo !== false));
      setSuppliers(s.filter(x => x.activo !== false));

      setPurchaseDetails(compras);
      setSaleDetails(ventas);
      setAdjustmentDetails(ajustes);
      setInventory(existencias);

    } catch (e) {
      setMessage(
        e.response?.data?.message ||
        "No se pudieron cargar los datos de la operación."
      );
    }
  }

  useEffect(() => {
    cargar();
  }, [type]);

  function actualizarDetalle(id, campo, valor) {
    setDetalles(actuales =>
      actuales.map(detalle =>
        detalle.id === id
          ? { ...detalle, [campo]: valor }
          : detalle
      )
    );
  }

  function agregarDetalle() {
    setDetalles(actuales => [
      ...actuales,
      nuevoDetalle(siguienteDetalle)
    ]);

    setSiguienteDetalle(actual => actual + 1);
  }

  function eliminarDetalle(id) {
    setDetalles(actuales =>
      actuales.filter(detalle => detalle.id !== id)
    );
  }

  function actualizarDetalleVenta(id, campo, valor) {
    setSaleFormDetails(actuales =>
      actuales.map(detalle =>
        detalle.id === id
          ? { ...detalle, [campo]: valor }
          : detalle
      )
    );
  }

  function agregarDetalleVenta() {
    setSaleFormDetails(actuales => [
      ...actuales,
      nuevoDetalleVenta(nextSaleDetailId)
    ]);

    setNextSaleDetailId(actual => actual + 1);
  }

  function eliminarDetalleVenta(id) {
    setSaleFormDetails(actuales =>
      actuales.filter(detalle => detalle.id !== id)
    );
  }

  const totalCompra = detalles.reduce((total, detalle) => {
    const cantidad = Number(detalle.cantidad) || 0;
    const costo = Number(detalle.importe) || 0;

    return total + cantidad * costo;
  }, 0);

  const totalVenta = saleFormDetails.reduce((total, detalle) => {
    const producto = products.find(
      x => String(x.id) === String(detalle.idProducto)
    );

    const precio = Number(producto?.precioVenta) || 0;
    const cantidad = Number(detalle.cantidad) || 0;

    return total + precio * cantidad;
  }, 0);

  const productoSeleccionado = products.find(
    x => String(x.id) === String(form.idProducto)
  );

  const inventarioSeleccionado = inventory.find(
    x =>
      String(x.idProducto) === String(form.idProducto) &&
      String(x.idAlmacen) === String(form.idAlmacen)
  );

  const stockActual = Number(
    inventarioSeleccionado?.stockActual || 0
  );

  const cantidadAjuste = Number(form.cantidad) || 0;

  const stockResultante =
    form.tipo === "ENTRADA"
      ? stockActual + cantidadAjuste
      : stockActual - cantidadAjuste;

  const salidaInsuficiente =
    type === "ajustes" &&
    form.tipo === "SALIDA" &&
    cantidadAjuste > stockActual;

  const ajusteInvalido =
    type === "ajustes" &&
    (
      !form.idAlmacen ||
      !form.idProducto ||
      !form.motivo.trim() ||
      !Number.isFinite(Number(form.cantidad)) ||
      cantidadAjuste <= 0 ||
      salidaInsuficiente
    );

  const ventaInvalida =
    type === "ventas" &&
    (
      !form.idAlmacen ||
      saleFormDetails.length === 0 ||
      saleFormDetails.some(detalle => {
        const producto = products.find(
          x => String(x.id) === String(detalle.idProducto)
        );

        return (
          !detalle.idProducto ||
          !Number.isFinite(Number(detalle.cantidad)) ||
          Number(detalle.cantidad) <= 0 ||
          !producto ||
          Number(producto.precioVenta) <= 0
        );
      }) ||
      new Set(
        saleFormDetails.map(d => String(d.idProducto))
      ).size !== saleFormDetails.length
    );

  async function guardar(e) {
    e.preventDefault();

    if (!puedeRegistrar) {
      setMessage("No tienes permiso para registrar esta operación.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      let payload;

      if (type === "compras") {
        if (
          detalles.length === 0 ||
          detalles.some(detalle =>
            !detalle.idProducto ||
            Number(detalle.cantidad) <= 0 ||
            Number(detalle.importe) <= 0 ||
            Number(detalle.nuevoPrecioVenta) <= 0 ||
            !Number.isFinite(Number(detalle.cantidad)) ||
            !Number.isFinite(Number(detalle.importe)) ||
            !Number.isFinite(Number(detalle.nuevoPrecioVenta))
          )
        ) {
          throw new Error(
            "Completa el producto, la cantidad, el costo y el nuevo precio de venta de todos los detalles."
          );
        }

        payload = {
          idProveedor: String(form.idProveedor),
          idAlmacen: String(form.idAlmacen),
          detalles: detalles.map(detalle => ({
            idProducto: String(detalle.idProducto),
            cantidad: Number(detalle.cantidad),
            costoUnitario: Number(detalle.importe),
            nuevoPrecioVenta: Number(detalle.nuevoPrecioVenta)
          }))
        };

      } else if (type === "ventas") {
        if (!form.idAlmacen) {
          throw new Error("Selecciona un almacén.");
        }

        if (saleFormDetails.length === 0) {
          throw new Error("Agrega al menos un producto a la venta.");
        }

        if (saleFormDetails.some(detalle =>
          !detalle.idProducto ||
          !Number.isFinite(Number(detalle.cantidad)) ||
          Number(detalle.cantidad) <= 0
        )) {
          throw new Error(
            "Selecciona un producto e ingresa una cantidad válida en todos los detalles."
          );
        }

        const productosRepetidos =
          new Set(saleFormDetails.map(d => String(d.idProducto))).size !==
          saleFormDetails.length;

        if (productosRepetidos) {
          throw new Error(
            "No puedes agregar el mismo producto más de una vez. Modifica su cantidad en el detalle correspondiente."
          );
        }

        const productosSinPrecio = saleFormDetails.some(detalle => {
          const producto = products.find(
            x => String(x.id) === String(detalle.idProducto)
          );

          return !producto || Number(producto.precioVenta) <= 0;
        });

        if (productosSinPrecio) {
          throw new Error(
            "Todos los productos deben tener un precio de venta vigente."
          );
        }

        payload = {
          idAlmacen: String(form.idAlmacen),
          detalles: saleFormDetails.map(detalle => ({
            idProducto: String(detalle.idProducto),
            cantidad: Number(detalle.cantidad)
          }))
        };

      } else {
        const detalle = {
          idProducto: String(form.idProducto),
          cantidad: Number(form.cantidad)
        };

        if (salidaInsuficiente) {
          throw new Error(
            "No puedes registrar una salida superior al stock disponible."
          );
        }

        if (!form.motivo.trim()) {
          throw new Error(
            "Debes ingresar el motivo del ajuste."
          );
        }

        if (!Number.isFinite(Number(form.cantidad)) || Number(form.cantidad) <= 0) {
          throw new Error(
            "La cantidad debe ser mayor que cero."
          );
        }

        payload = {
          idAlmacen: String(form.idAlmacen),
          motivo: form.motivo.trim(),
          detalles: [{
            ...detalle,
            tipo: form.tipo
          }]
        };
      }

      await ejecutarOperacion(cfg.kind, payload);

      setMessage(
        `${
          type === "compras"
            ? "Compra"
            : type === "ventas"
              ? "Venta"
              : "Ajuste"
        } registrado correctamente. El inventario fue actualizado.`
      );

      setForm(actual => ({
        ...actual,
        idProducto: "",
        cantidad: "1",
        motivo: ""
      }));

      if (type === "compras") {
        setDetalles([nuevoDetalle()]);
        setSiguienteDetalle(2);
      }

      if (type === "ventas") {
        setSaleFormDetails([nuevoDetalleVenta()]);
        setNextSaleDetailId(2);
      }

      await cargar();

    } catch (e) {
      setMessage(
        e.response?.data?.message ||
        e.message ||
        "No se pudo registrar la operación."
      );
    } finally {
      setBusy(false);
    }
  }

  async function anular(id) {
    if (!puedeAnular) {
      setMessage("No tienes permiso para anular esta operación.");
      return;
    }

    if (
      !window.confirm(
        "¿Deseas anular esta operación? Se intentará revertir el movimiento de inventario y, en las compras, restaurar los precios cuando corresponda."
      )
    ) {
      return;
    }

    try {
      await anularOperacion(cfg.kind, id);

      setMessage(
        type === "compras"
          ? "Compra anulada. Se revirtieron las existencias y los precios cuando correspondía."
          : "Operación anulada y stock revertido."
      );

      await cargar();

    } catch (e) {
      setMessage(
        e.response?.data?.message ||
        "No se pudo anular la operación."
      );
    }
  }

  function obtenerDetallesCompra(idCompra) {
    return purchaseDetails.filter(
      d => String(d.idCompra) === String(idCompra)
    );
  }

  function obtenerDetallesVenta(idVenta) {
    return saleDetails.filter(
      d => String(d.idVenta) === String(idVenta)
    );
  }

  function obtenerDetallesAjuste(idAjuste) {
    return adjustmentDetails.filter(
      d => String(d.idAjuste) === String(idAjuste)
    );
  }

  function nombreProducto(idProducto) {
    const producto = products.find(
      p => String(p.id) === String(idProducto)
    );

    return producto?.nombre || `Producto #${idProducto}`;
  }

  function nombreAlmacen(idAlmacen) {
    const almacen = warehouses.find(
      w => String(w.id) === String(idAlmacen)
    );

    return almacen?.nombre || `Almacén #${idAlmacen}`;
  }

  function formatoCantidad(valor) {
    return Number(valor).toLocaleString("es-BO", {
      maximumFractionDigits: 3
    });
  }

  function formatoDinero(valor) {
    return Number(valor || 0).toFixed(2);
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">OPERACIONES</span>
          <h1>{cfg.title}</h1>
          <p>{cfg.description}</p>
        </div>
      </div>

      {message && (
        <div className="notice" role="status">
          {message}
        </div>
      )}

      {puedeRegistrar && (
        <section
          className="panel table-panel"
          style={{ padding: 24, marginBottom: 22 }}
        >
          <h2>Nueva operación</h2>

          <form onSubmit={guardar}>
            <div className="form-grid">

              {type === "compras" && (
                <label className="form-field">
                  Proveedor

                  <select
                    required
                    value={form.idProveedor}
                    onChange={e =>
                      setForm({
                        ...form,
                        idProveedor: e.target.value
                      })
                    }
                  >
                    <option value="">
                      Selecciona un proveedor
                    </option>

                    {suppliers.map(x => (
                      <option key={x.id} value={x.id}>
                        {x.nombre}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="form-field">
                Almacén

                <select
                  required
                  value={form.idAlmacen}
                  onChange={e =>
                    setForm({
                      ...form,
                      idAlmacen: e.target.value
                    })
                  }
                >
                  <option value="">
                    Selecciona un almacén
                  </option>

                  {warehouses.map(x => (
                    <option key={x.id} value={x.id}>
                      {x.nombre} (ID {x.id})
                    </option>
                  ))}
                </select>
              </label>

            </div>

            {type === "compras" ? (
              <div style={{ marginTop: 22 }}>
                <div className="panel-heading">
                  <div>
                    <h2>Detalles de la compra</h2>
                    <p>
                      Registra la cantidad, el costo de compra y el nuevo precio de venta.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={agregarDetalle}
                    disabled={busy}
                  >
                    + Agregar producto
                  </button>
                </div>

                <div style={{
                  display: "grid",
                  gap: 14
                }}>
                  {detalles.map((detalle, indice) => (
                    <div
                      key={detalle.id}
                      className="panel"
                      style={{
                        padding: 16,
                        background: "#fafcfd"
                      }}
                    >
                      <div className="panel-heading">
                        <h2>Producto {indice + 1}</h2>

                        {detalles.length > 1 && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() =>
                              eliminarDetalle(detalle.id)
                            }
                            disabled={busy}
                          >
                            Eliminar
                          </button>
                        )}
                      </div>

                      <div className="form-grid">
                        <label className="form-field">
                          Producto

                          <select
                            required
                            value={detalle.idProducto}
                            onChange={e =>
                              actualizarDetalle(
                                detalle.id,
                                "idProducto",
                                e.target.value
                              )
                            }
                          >
                            <option value="">
                              Selecciona un producto
                            </option>

                            {products.map(x => (
                              <option key={x.id} value={x.id}>
                                {x.nombre} · {x.codigo}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="form-field">
                          Cantidad

                          <input
                            required
                            type="number"
                            min="0.001"
                            step="0.001"
                            value={detalle.cantidad}
                            onChange={e =>
                              actualizarDetalle(
                                detalle.id,
                                "cantidad",
                                e.target.value
                              )
                            }
                          />
                        </label>

                        <label className="form-field">
                          Costo unitario (Bs)

                          <input
                            required
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={detalle.importe}
                            onChange={e =>
                              actualizarDetalle(
                                detalle.id,
                                "importe",
                                e.target.value
                              )
                            }
                          />
                        </label>

                        <label className="form-field">
                          Nuevo precio de venta (Bs)

                          <input
                            required
                            type="number"
                            min="0.01"
                            step="0.01"
                            value={detalle.nuevoPrecioVenta}
                            onChange={e =>
                              actualizarDetalle(
                                detalle.id,
                                "nuevoPrecioVenta",
                                e.target.value
                              )
                            }
                          />
                        </label>

                        <div className="form-field">
                          Subtotal de compra

                          <div style={{
                            padding: 11,
                            border: "1px solid #e1e6ec",
                            borderRadius: 7,
                            background: "#fff",
                            color: "#147653",
                            fontWeight: 800,
                            fontSize: 13
                          }}>
                            Bs {
                              (
                                Number(detalle.cantidad || 0) *
                                Number(detalle.importe || 0)
                              ).toFixed(2)
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: 18,
                  padding: 16,
                  background: "#edf5f1",
                  borderRadius: 8
                }}>
                  <div style={{ textAlign: "right" }}>
                    <span style={{
                      display: "block",
                      fontSize: 11,
                      color: "#647184"
                    }}>
                      Total de la compra
                    </span>

                    <strong style={{
                      fontSize: 22,
                      color: "#147653"
                    }}>
                      Bs {totalCompra.toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>

            ) : type === "ventas" ? (
              <div style={{ marginTop: 22 }}>
                <div className="panel-heading">
                  <div>
                    <h2>Productos de la venta</h2>
                    <p>
                      Agrega todos los productos que deseas incluir en esta venta.
                      El precio se obtiene automáticamente de cada producto.
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={agregarDetalleVenta}
                    disabled={busy}
                  >
                    + Agregar producto
                  </button>
                </div>

                <div style={{
                  display: "grid",
                  gap: 14
                }}>
                  {saleFormDetails.map((detalle, indice) => {
                    const producto = products.find(
                      x => String(x.id) === String(detalle.idProducto)
                    );

                    const precio = Number(producto?.precioVenta) || 0;
                    const cantidad = Number(detalle.cantidad) || 0;
                    const subtotal = precio * cantidad;

                    const productosDisponibles = products.filter(
                      x =>
                        !saleFormDetails.some(
                          otro =>
                            otro.id !== detalle.id &&
                            String(otro.idProducto) === String(x.id)
                        )
                    );

                    return (
                      <div
                        key={detalle.id}
                        className="panel"
                        style={{
                          padding: 16,
                          background: "#fafcfd"
                        }}
                      >
                        <div className="panel-heading">
                          <h2>Producto {indice + 1}</h2>

                          {saleFormDetails.length > 1 && (
                            <button
                              type="button"
                              className="btn-secondary"
                              onClick={() =>
                                eliminarDetalleVenta(detalle.id)
                              }
                              disabled={busy}
                            >
                              Eliminar
                            </button>
                          )}
                        </div>

                        <div className="form-grid">
                          <label className="form-field">
                            Producto

                            <select
                              required
                              value={detalle.idProducto}
                              onChange={e =>
                                actualizarDetalleVenta(
                                  detalle.id,
                                  "idProducto",
                                  e.target.value
                                )
                              }
                            >
                              <option value="">
                                Selecciona un producto
                              </option>

                              {productosDisponibles.map(x => (
                                <option key={x.id} value={x.id}>
                                  {x.nombre} · {x.codigo}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="form-field">
                            Cantidad

                            <input
                              required
                              type="number"
                              min="0.001"
                              step="0.001"
                              value={detalle.cantidad}
                              onChange={e =>
                                actualizarDetalleVenta(
                                  detalle.id,
                                  "cantidad",
                                  e.target.value
                                )
                              }
                            />
                          </label>

                          <div className="form-field">
                            Precio de venta vigente

                            <div style={{
                              padding: 11,
                              border: "1px solid #e1e6ec",
                              borderRadius: 7,
                              background: "#f5f8fa",
                              color: "#147653",
                              fontWeight: 800,
                              fontSize: 15
                            }}>
                              {producto
                                ? `Bs ${formatoDinero(precio)}`
                                : "Selecciona un producto"}
                            </div>
                          </div>

                          <div className="form-field">
                            Subtotal

                            <div style={{
                              padding: 11,
                              border: "1px solid #d5e9dd",
                              borderRadius: 7,
                              background: "#edf5f1",
                              color: "#147653",
                              fontWeight: 800,
                              fontSize: 15
                            }}>
                              Bs {formatoDinero(subtotal)}
                            </div>
                          </div>
                        </div>

                        <small style={{
                          display: "block",
                          marginTop: 10,
                          color: "#758194"
                        }}>
                          El precio unitario se toma del precio vigente del producto y no puede modificarse desde esta venta.
                        </small>
                      </div>
                    );
                  })}
                </div>

                <div style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: 18,
                  padding: 16,
                  background: "#edf5f1",
                  borderRadius: 8
                }}>
                  <div style={{ textAlign: "right" }}>
                    <span style={{
                      display: "block",
                      fontSize: 11,
                      color: "#647184"
                    }}>
                      Total de la venta
                    </span>

                    <strong style={{
                      fontSize: 22,
                      color: "#147653"
                    }}>
                      Bs {totalVenta.toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>

            ) : (
              <div className="form-grid" style={{ marginTop: 15 }}>
                <label className="form-field">
                  Producto

                  <select
                    required
                    value={form.idProducto}
                    onChange={e =>
                      setForm({
                        ...form,
                        idProducto: e.target.value
                      })
                    }
                  >
                    <option value="">
                      Selecciona un producto
                    </option>

                    {products.map(x => (
                      <option key={x.id} value={x.id}>
                        {x.nombre} · {x.codigo}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="form-field">
                  Cantidad

                  <input
                    required
                    type="number"
                    min="0.001"
                    step="0.001"
                    value={form.cantidad}
                    onChange={e =>
                      setForm({
                        ...form,
                        cantidad: e.target.value
                      })
                    }
                  />
                </label>

                {type === "ajustes" && (
                  <>
                    <label className="form-field">
                      Tipo de ajuste

                      <select
                        value={form.tipo}
                        onChange={e =>
                          setForm({
                            ...form,
                            tipo: e.target.value
                          })
                        }
                      >
                        <option value="ENTRADA">Entrada</option>
                        <option value="SALIDA">Salida</option>
                      </select>
                    </label>

                    <div className="form-field">
                      Stock actual

                      <div style={{
                        padding: 11,
                        border: "1px solid #e1e6ec",
                        borderRadius: 7,
                        background: "#f5f8fa",
                        fontWeight: 800,
                        fontSize: 15,
                        color: "#263548"
                      }}>
                        {form.idProducto && form.idAlmacen
                          ? `${formatoCantidad(stockActual)} unidades`
                          : "Selecciona almacén y producto"}
                      </div>
                    </div>

                    <div className="form-field">
                      Stock resultante

                      <div style={{
                        padding: 11,
                        border: "1px solid #d5e9dd",
                        borderRadius: 7,
                        background: "#edf5f1",
                        color: salidaInsuficiente ? "#b42318" : "#147653",
                        fontWeight: 800,
                        fontSize: 15
                      }}>
                        {form.idProducto && form.idAlmacen
                          ? `${formatoCantidad(stockResultante)} unidades`
                          : "—"}
                      </div>
                    </div>

                    <label
                      className="form-field"
                      style={{ gridColumn: "1 / -1" }}
                    >
                      Motivo del ajuste

                      <input
                        required
                        maxLength="250"
                        placeholder="Ej. Corrección de inventario, producto dañado..."
                        value={form.motivo}
                        onChange={e =>
                          setForm({
                            ...form,
                            motivo: e.target.value
                          })
                        }
                      />
                    </label>

                    {salidaInsuficiente && (
                      <div style={{
                        gridColumn: "1 / -1",
                        padding: 12,
                        borderRadius: 7,
                        border: "1px solid #f1c4c0",
                        background: "#fff3f2",
                        color: "#b42318",
                        fontSize: 13,
                        fontWeight: 600
                      }}>
                        No hay stock suficiente. La cantidad de salida supera las existencias disponibles.
                      </div>
                    )}

                    {form.idProducto && form.idAlmacen && !salidaInsuficiente && (
                      <div style={{
                        gridColumn: "1 / -1",
                        padding: 12,
                        borderRadius: 7,
                        background: "#f5f8fa",
                        color: "#647184",
                        fontSize: 12
                      }}>
                        {form.tipo === "ENTRADA"
                          ? "La entrada incrementará las existencias del producto."
                          : "La salida disminuirá las existencias del producto."}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            <div className="modal-actions">
              <button
                className="btn-primary"
                disabled={
                  busy ||
                  (type === "ventas" && ventaInvalida) ||
                  ajusteInvalido
                }
              >
                {busy
                  ? "Procesando..."
                  : "Registrar operación"}
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="panel table-panel">
        <div className="panel-heading">
          <div>
            <h2>
              Historial de {cfg.title.toLowerCase()}
            </h2>
            <p>
              Registros guardados en la base de datos
            </p>
          </div>

          <button
            className="btn-secondary"
            onClick={cargar}
            disabled={busy}
          >
            Actualizar
          </button>
        </div>

        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Fecha</th>

                {type === "compras" && (
                  <th>Productos comprados</th>
                )}

                {type === "ventas" && (
                  <th>Productos vendidos</th>
                )}

                {type === "ajustes" && (
                  <>
                    <th>Producto y movimiento</th>
                    <th>Motivo</th>
                  </>
                )}

                {type !== "ajustes" && <th>Total</th>}

                <th>Estado</th>
                <th>Almacén</th>
                {puedeAnular && <th>Acciones</th>}
              </tr>
            </thead>

            <tbody>
              {rows.map(r => {
                const detallesCompra =
                  type === "compras"
                    ? obtenerDetallesCompra(r.id)
                    : [];

                const detallesVenta =
                  type === "ventas"
                    ? obtenerDetallesVenta(r.id)
                    : [];

                const detallesAjuste =
                  type === "ajustes"
                    ? obtenerDetallesAjuste(r.id)
                    : [];

                return (
                  <tr key={r.id}>
                    <td>{r.id}</td>

                    <td>
                      {r.fecha
                        ? new Date(r.fecha).toLocaleString()
                        : "—"}
                    </td>

                    {type === "compras" && (
                      <td style={{ minWidth: 280 }}>
                        {detallesCompra.map(d => (
                          <div
                            key={d.id}
                            style={{
                              padding: "9px 0",
                              borderBottom: "1px solid #edf0f3"
                            }}
                          >
                            <strong style={{
                              fontSize: 12,
                              color: "#263548"
                            }}>
                              {nombreProducto(d.idProducto)}
                            </strong>

                            <div style={{
                              fontSize: 11,
                              color: "#758194",
                              marginTop: 4
                            }}>
                              Cantidad: {formatoCantidad(d.cantidad)}
                            </div>

                            <div style={{
                              fontSize: 11,
                              color: "#758194"
                            }}>
                              Costo unitario: Bs {formatoDinero(d.costoUnitario)}
                            </div>

                            <div style={{
                              fontSize: 11,
                              color: "#147653",
                              fontWeight: 700
                            }}>
                              Nuevo precio de venta: Bs {formatoDinero(d.nuevoPrecioVenta)}
                            </div>

                            <div style={{
                              fontSize: 11,
                              color: "#147653",
                              fontWeight: 700,
                              marginTop: 3
                            }}>
                              Subtotal: Bs {formatoDinero(d.subtotal)}
                            </div>
                          </div>
                        ))}

                        {detallesCompra.length === 0 && (
                          <span className="empty">
                            Sin detalles registrados
                          </span>
                        )}
                      </td>
                    )}

                    {type === "ventas" && (
                      <td style={{ minWidth: 280 }}>
                        {detallesVenta.map(d => (
                          <div
                            key={d.id}
                            style={{
                              padding: "9px 0",
                              borderBottom: "1px solid #edf0f3"
                            }}
                          >
                            <strong style={{
                              fontSize: 12,
                              color: "#263548"
                            }}>
                              {nombreProducto(d.idProducto)}
                            </strong>

                            <div style={{
                              fontSize: 11,
                              color: "#758194",
                              marginTop: 4
                            }}>
                              Cantidad vendida: {formatoCantidad(d.cantidad)}
                            </div>

                            <div style={{
                              fontSize: 11,
                              color: "#758194"
                            }}>
                              Precio unitario aplicado: Bs {formatoDinero(d.precioUnitario)}
                            </div>

                            <div style={{
                              fontSize: 11,
                              color: "#147653",
                              fontWeight: 700,
                              marginTop: 3
                            }}>
                              Subtotal: Bs {formatoDinero(d.subtotal)}
                            </div>
                          </div>
                        ))}

                        {detallesVenta.length === 0 && (
                          <span className="empty">
                            Sin detalles registrados
                          </span>
                        )}
                      </td>
                    )}

                    {type === "ajustes" && (
                      <>
                        <td style={{ minWidth: 230 }}>
                          {detallesAjuste.map(d => (
                            <div
                              key={d.id}
                              style={{
                                padding: "9px 0",
                                borderBottom: "1px solid #edf0f3"
                              }}
                            >
                              <strong style={{
                                fontSize: 12,
                                color: "#263548"
                              }}>
                                {nombreProducto(d.idProducto)}
                              </strong>

                              <div style={{
                                marginTop: 5,
                                fontSize: 11,
                                color: d.tipo === "ENTRADA"
                                  ? "#147653"
                                  : "#b42318",
                                fontWeight: 700
                              }}>
                                {d.tipo === "ENTRADA"
                                  ? "Entrada"
                                  : "Salida"}: {formatoCantidad(d.cantidad)} unidades
                              </div>
                            </div>
                          ))}

                          {detallesAjuste.length === 0 && (
                            <span className="empty">
                              Sin detalles registrados
                            </span>
                          )}
                        </td>

                        <td style={{ minWidth: 200 }}>
                          {r.motivo || "—"}
                        </td>
                      </>
                    )}

                    {type !== "ajustes" && (
                      <td>
                        {r.total != null
                          ? `Bs ${formatoDinero(r.total)}`
                          : "—"}
                      </td>
                    )}

                    <td>
                      <span style={{
                        fontWeight: 700,
                        color: r.estado === "ANULADA"
                          ? "#b42318"
                          : "#147653"
                      }}>
                        {r.estado || "—"}
                      </span>
                    </td>

                    <td>{nombreAlmacen(r.idAlmacen)}</td>

                    {puedeAnular && (
                      <td>
                        {r.estado !== "ANULADA" && (
                          <button
                            className="btn-secondary"
                            onClick={() => anular(r.id)}
                            disabled={busy}
                          >
                            Anular
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}

              {!rows.length && (
                <tr>
                  <td
                    colSpan={6 + (puedeAnular ? 1 : 0)}
                    className="empty"
                  >
                    No hay operaciones registradas.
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