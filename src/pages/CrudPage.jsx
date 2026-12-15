
import { useEffect, useMemo, useState } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  RefreshCw
} from "lucide-react";

import Modal from "../components/Modal";
import { listar, crear, actualizar, eliminar } from "../services/api";

const permisosAcciones = {
  products: {
    create: "products.create",
    update: "products.update",
    delete: "products.delete"
  },
  categories: {
    create: "categories.create",
    update: "categories.update",
    delete: "categories.delete"
  },
  suppliers: {
    create: "suppliers.create",
    update: "suppliers.update",
    delete: "suppliers.delete"
  },
  users: {
    create: "users.create",
    update: "users.update",
    delete: "users.delete"
  },
  roles: {
    create: "roles.create",
    update: "roles.update",
    delete: "roles.delete"
  },
  permissions: {
    create: "permissions.assign",
    update: "permissions.assign",
    delete: "permissions.assign"
  },
  "user-roles": {
    create: "user-roles.assign",
    update: "user-roles.assign",
    delete: "user-roles.assign"
  },
  "role-permissions": {
    create: "permissions.assign",
    update: "permissions.assign",
    delete: "permissions.assign"
  }
};

function registroId(row, endpoint) {
  if (row.id != null) return row.id;

  if (endpoint === "user-roles") {
    return `${row.idUsuario}-${row.idRol}`;
  }

  if (endpoint === "role-permissions") {
    return `${row.idRol}-${row.idPermiso}`;
  }

  return null;
}

function buscarPorId(lista, id) {
  return lista.find(item => String(item.id) === String(id));
}

function formatearFecha(fecha) {
  if (!fecha) return "—";

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) return fecha;

  return valor.toLocaleString("es-BO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit"
  });
}

function obtenerTipoMovimiento(tipo) {
  const tipos = {
    ENTRADA_COMPRA: {
      texto: "Entrada por compra",
      clase: "movement-entry"
    },
    SALIDA_VENTA: {
      texto: "Salida por venta",
      clase: "movement-exit"
    },
    AJUSTE_ENTRADA: {
      texto: "Ajuste de entrada",
      clase: "movement-adjustment-entry"
    },
    AJUSTE_SALIDA: {
      texto: "Ajuste de salida",
      clase: "movement-adjustment-exit"
    },
    ANULACION_COMPRA: {
      texto: "Anulación de compra",
      clase: "movement-cancel"
    },
    ANULACION_VENTA: {
      texto: "Anulación de venta",
      clase: "movement-cancel"
    },
    ANULACION_AJUSTE: {
      texto: "Anulación de ajuste",
      clase: "movement-cancel"
    }
  };

  return tipos[tipo] || {
    texto: tipo || "Sin tipo",
    clase: "movement-default"
  };
}

function escaparCSV(valor) {
  const texto = String(valor ?? "");
  return `"${texto.replaceAll('"', '""')}"`;
}

export default function CrudPage({ module }) {
  const contexto = useOutletContext();
  const permisosUsuario = contexto?.permisos || [];

  const acciones = permisosAcciones[module.endpoint] || {};

  const puedeCrear =
    !!acciones.create &&
    permisosUsuario.includes(acciones.create);

  const puedeEditar =
    !!acciones.update &&
    permisosUsuario.includes(acciones.update);

  const puedeEliminar =
    !!acciones.delete &&
    permisosUsuario.includes(acciones.delete);

  const mostrarAcciones =
    !module.readOnly && (puedeEditar || puedeEliminar);

  const [rows, setRows] = useState([]);
  const [busqueda, setBusqueda] = useState("");
  const [modal, setModal] = useState(false);
  const [edicion, setEdicion] = useState(null);
  const [form, setForm] = useState({});
  const [mensaje, setMensaje] = useState("");
  const [cargando, setCargando] = useState(true);
  const [referencias, setReferencias] = useState({});

  const esMovimientos =
    module.endpoint === "inventory-movements";

  async function cargar() {
    setCargando(true);
    setMensaje("");

    try {
      const datos = await listar(module.endpoint);
      setRows(datos);
    } catch (e) {
      setMensaje(
        e.response?.data?.message ||
        "No se pudo cargar la información. Verifica el backend y tu sesión."
      );
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    cargar();

    const relaciones = {
      idCategoria: "categories",
      idCategoriaPadre: "categories",
      idSucursal: "branches",
      idUsuario: "users",
      idRol: "roles",
      idPermiso: "permissions"
    };

    const campos = module.fields.filter(
      f => relaciones[f.name]
    );

    Promise.all(
      campos.map(async f => [
        f.name,
        await listar(relaciones[f.name])
      ])
    )
      .then(entries => {
        setReferencias(actuales => ({
          ...actuales,
          ...Object.fromEntries(entries)
        }));
      })
      .catch(() => {
        setReferencias(actuales => ({
          ...actuales
        }));
      });

    if (
      module.endpoint === "inventory" ||
      module.endpoint === "inventory-movements"
    ) {
      Promise.allSettled([
        listar("products"),
        listar("warehouses"),
        listar("categories"),
        listar("branches")
      ]).then(resultados => {
        const nombres = [
          "_products",
          "_warehouses",
          "_categories",
          "_branches"
        ];

        const adicionales = {};

        resultados.forEach((resultado, index) => {
          adicionales[nombres[index]] =
            resultado.status === "fulfilled"
              ? resultado.value
              : [];
        });

        setReferencias(actuales => ({
          ...actuales,
          ...adicionales
        }));
      });
    }
  }, [module.endpoint]);

  function obtenerValorColumna(row, columna) {
    if (module.endpoint === "role-permissions") {
      if (columna === "idRol") {
        const rol = buscarPorId(
          referencias.idRol || [],
          row.idRol
        );

        return rol?.nombre || `Rol #${row.idRol}`;
      }

      if (columna === "idPermiso") {
        const permiso = buscarPorId(
          referencias.idPermiso || [],
          row.idPermiso
        );

        return permiso?.nombre ||
          permiso?.codigo ||
          permiso?.clave ||
          `Permiso #${row.idPermiso}`;
      }
    }

    if (module.endpoint === "user-roles") {
      if (columna === "idUsuario") {
        const usuario = buscarPorId(
          referencias.idUsuario || [],
          row.idUsuario
        );

        const nombreCompleto = [
          usuario?.nombre,
          usuario?.apellido
        ].filter(Boolean).join(" ");

        return nombreCompleto ||
          usuario?.correo ||
          `Usuario #${row.idUsuario}`;
      }

      if (columna === "idRol") {
        const rol = buscarPorId(
          referencias.idRol || [],
          row.idRol
        );

        return rol?.nombre || `Rol #${row.idRol}`;
      }
    }

    if (
      module.endpoint === "products" &&
      columna === "categoria"
    ) {
      const categoria = buscarPorId(
        referencias.idCategoria || [],
        row.idCategoria
      );

      return categoria?.nombre ||
        `Categoría #${row.idCategoria}`;
    }

    const productos = referencias._products || [];
    const almacenes = referencias._warehouses || [];
    const categorias = referencias._categories || [];
    const sucursales = referencias._branches || [];

    if (
      module.endpoint !== "inventory" &&
      module.endpoint !== "inventory-movements"
    ) {
      if (
        columna === "activo" &&
        (
          typeof row[columna] === "boolean" ||
          row[columna] === 0 ||
          row[columna] === 1
        )
      ) {
        return row[columna] === true ||
          row[columna] === 1
          ? "Activo"
          : "Inactivo";
      }

      return row[columna] ?? "—";
    }

    const producto = buscarPorId(
      productos,
      row.idProducto
    );

    const almacen = buscarPorId(
      almacenes,
      row.idAlmacen
    );

    const categoria = producto
      ? buscarPorId(categorias, producto.idCategoria)
      : null;

    const sucursal = almacen
      ? buscarPorId(sucursales, almacen.idSucursal)
      : null;

    switch (columna) {
      case "producto":
        return producto?.nombre ||
          `Producto #${row.idProducto}`;

      case "codigoProducto":
        return producto?.codigo || "—";

      case "categoria":
        return categoria?.nombre || "—";

      case "almacen":
        return almacen?.nombre ||
          `Almacén #${row.idAlmacen}`;

      case "sucursal":
        return sucursal?.nombre || "—";

      case "stockMinimo":
        return producto?.stockMinimo ?? "—";

      case "estadoStock": {
        if (!producto) return "Sin referencia";

        const stock = Number(row.stockActual || 0);
        const minimo = Number(producto.stockMinimo || 0);

        if (stock <= 0) return "Agotado";
        if (stock <= minimo) return "Stock bajo";

        return "Disponible";
      }

      case "tipo":
        return esMovimientos
          ? obtenerTipoMovimiento(row.tipo).texto
          : row.tipo ?? "—";

      case "cantidad":
        return Number(row.cantidad || 0).toLocaleString(
          "es-BO",
          { maximumFractionDigits: 3 }
        );

      case "updatedAt":
      case "fecha":
        return formatearFecha(row[columna]);

      default:
        return row[columna] ?? "—";
    }
  }

  const filtrados = useMemo(() => {
    return rows.filter(row => {
      const contenido = module.columns
        .map(columna =>
          obtenerValorColumna(row, columna)
        )
        .join(" ")
        .toLowerCase();

      return contenido.includes(
        busqueda.toLowerCase()
      );
    });
  }, [
    rows,
    busqueda,
    referencias,
    module.columns,
    module.endpoint
  ]);

  function abrir(row = null) {
    if (row && !puedeEditar) return;
    if (!row && !puedeCrear) return;

    setEdicion(row);

    const valores = {};

    module.fields.forEach(f => {
      if (f.type === "password") {
        valores[f.name] = "";
        return;
      }

      if (f.type === "select") {
        if (row) {
          const valor = row[f.name];

          if (valor === true || String(valor) === "1") {
            valores[f.name] = "1";
          } else {
            valores[f.name] = "0";
          }
        } else {
          valores[f.name] = f.defaultValue ?? "";
        }

        return;
      }

      valores[f.name] =
        row?.[f.name] ??
        (
          module.endpoint === "products" &&
          f.name === "stockMinimo"
            ? "0"
            : ""
        );
    });

    setForm(valores);
    setMensaje("");
    setModal(true);
  }

  async function guardar(e) {
    e.preventDefault();
    setMensaje("");

    if (edicion && !puedeEditar) return;
    if (!edicion && !puedeCrear) return;

    try {
      const payload = { ...form };

      if (module.endpoint === "roles") {
        if (!["0", "1"].includes(String(payload.activo))) {
          setMensaje("Selecciona un estado válido para el rol.");
          return;
        }

        payload.activo = Number(payload.activo);
      }

      if (
        edicion &&
        module.endpoint === "users" &&
        !payload.password
      ) {
        delete payload.password;
      }

      Object.keys(payload).forEach(k => {
        if (payload[k] === "") {
          payload[k] = null;
        }
      });

      if (edicion) {
        await actualizar(
          module.endpoint,
          registroId(edicion, module.endpoint),
          payload
        );
      } else {
        await crear(module.endpoint, payload);
      }

      setModal(false);
      await cargar();
    } catch (err) {
      setMensaje(
        err.response?.data?.message ||
        "No se pudo guardar. Revisa los datos relacionados."
      );
    }
  }

  async function borrar(row) {
    if (!puedeEliminar) return;

    const id = registroId(row, module.endpoint);

    if (id == null) {
      setMensaje("No se pudo identificar el registro.");
      return;
    }

    if (
      !window.confirm(
        "¿Deseas eliminar o desactivar este registro?"
      )
    ) {
      return;
    }

    try {
      await eliminar(module.endpoint, id);
      await cargar();
    } catch (e) {
      setMensaje(
        e.response?.data?.message ||
        "No se pudo eliminar el registro."
      );
    }
  }

  function exportar() {
    if (!filtrados.length) {
      setMensaje("No hay registros para exportar.");
      return;
    }

    const encabezado = module.columns
      .map(columna => etiquetas[columna] || columna)
      .map(escaparCSV)
      .join(";");

    const contenido = filtrados
      .map(row =>
        module.columns
          .map(columna =>
            escaparCSV(obtenerValorColumna(row, columna))
          )
          .join(";")
      )
      .join("\r\n");

    const csv = "\uFEFF" + encabezado + "\r\n" + contenido;

    const blob = new Blob(
      [csv],
      { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const enlace = document.createElement("a");

    enlace.href = url;
    enlace.download = `${module.path}.csv`;

    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();

    window.setTimeout(() => {
      URL.revokeObjectURL(url);
    }, 1000);

    setMensaje("");
  }

  const etiquetas = {
    codigo: "Código",
    nombre: "Producto",
    categoria: "Categoría",
    marca: "Marca",
    codigoBarras: "Código de barras",
    contenidoMl: "Contenido (ml)",
    gradoAlcohol: "Grado de alcohol",
    precioCompra: "Precio de compra",
    precioVenta: "Precio de venta",
    stockMinimo: "Stock mínimo",
    activo: "Estado",
    producto: "Producto",
    codigoProducto: "Código",
    almacen: "Almacén",
    sucursal: "Sucursal",
    stockActual: "Stock actual",
    estadoStock: "Estado",
    updatedAt: "Última actualización",
    tipo: "Tipo de movimiento",
    cantidad: "Cantidad",
    fecha: "Fecha y hora",
    observacion: "Observación",
    idRol: "Rol",
    idPermiso: "Permiso",
    idUsuario: "Usuario"
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            ADMINISTRACIÓN
          </span>

          <h1>{module.title}</h1>
          <p>{module.description}</p>
        </div>

        {puedeCrear && !module.readOnly && (
          <button
            className="btn-primary"
            onClick={() => abrir()}
          >
            <Plus size={18} />
            Nuevo registro
          </button>
        )}
      </div>

      {esMovimientos && (
        <div className="movement-summary">
          <div>
            <span className="movement-summary-icon">
              <RefreshCw size={19} />
            </span>
            <div>
              <strong>Historial de inventario</strong>
              <p>
                Registro de entradas, salidas, ajustes y anulaciones.
              </p>
            </div>
          </div>

          <span className="movement-total">
            {rows.length} movimientos
          </span>
        </div>
      )}

      <section className="panel table-panel">
        <div className="toolbar">
          <div className="search-box">
            <Search size={18} />

            <input
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
              placeholder={`Buscar en ${module.title.toLowerCase()}...`}
            />
          </div>

          <div className="toolbar-actions">
            <button
              className="btn-secondary"
              onClick={cargar}
              disabled={cargando}
              title="Volver a consultar los registros"
            >
              <RefreshCw size={16} />
              {cargando ? "Actualizando..." : "Actualizar"}
            </button>

            <button
              className="btn-secondary"
              onClick={exportar}
              disabled={cargando || filtrados.length === 0}
              title="Descargar los registros en formato CSV"
            >
              <Download size={16} />
              Exportar
            </button>
          </div>
        </div>

        {mensaje && (
          <div className="notice">{mensaje}</div>
        )}

        <div className="table-scroll">
          <table className={esMovimientos ? "movements-table" : ""}>
            <thead>
              <tr>
                {module.columns.map(columna => (
                  <th key={columna}>
                    {etiquetas[columna] ||
                      module.fields.find(
                        f => f.name === columna
                      )?.label ||
                      columna
                        .replace(
                          /[A-Z]/g,
                          m => ` ${m.toLowerCase()}`
                        )
                        .replaceAll("_", " ")}
                  </th>
                ))}

                {mostrarAcciones && <th>Acciones</th>}
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td
                    colSpan={
                      module.columns.length +
                      (mostrarAcciones ? 1 : 0)
                    }
                    className="empty"
                  >
                    Cargando...
                  </td>
                </tr>
              ) : (
                filtrados.map(row => (
                  <tr
                    key={
                      registroId(row, module.endpoint) ??
                      JSON.stringify(row)
                    }
                  >
                    {module.columns.map(columna => (
                      <td
                        key={columna}
                        className={
                          esMovimientos
                            ? `movement-cell movement-cell-${columna}`
                            : ""
                        }
                      >
                        {esMovimientos &&
                        columna === "tipo" ? (
                          <span
                            className={
                              "movement-badge " +
                              obtenerTipoMovimiento(row.tipo).clase
                            }
                          >
                            {obtenerTipoMovimiento(row.tipo).texto}
                          </span>
                        ) : esMovimientos &&
                          columna === "cantidad" ? (
                          <strong className="movement-quantity">
                            {obtenerValorColumna(row, columna)}
                          </strong>
                        ) : (
                          obtenerValorColumna(row, columna)
                        )}
                      </td>
                    ))}

                    {mostrarAcciones && (
                      <td>
                        <div className="row-actions">
                          {puedeEditar && (
                            <button
                              title="Editar"
                              className="icon-button edit"
                              onClick={() => abrir(row)}
                            >
                              <Pencil size={16} />
                            </button>
                          )}

                          {puedeEliminar && (
                            <button
                              title="Eliminar"
                              className="icon-button delete"
                              onClick={() => borrar(row)}
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}

              {!cargando && !filtrados.length && (
                <tr>
                  <td
                    colSpan={
                      module.columns.length +
                      (mostrarAcciones ? 1 : 0)
                    }
                    className="empty"
                  >
                    No se encontraron registros.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="table-foot">
          Mostrando {filtrados.length} de {rows.length} registros
        </div>
      </section>

      {modal && (
        <Modal
          title={
            edicion
              ? `Editar ${module.title.toLowerCase()}`
              : `Nuevo registro: ${module.title.toLowerCase()}`
          }
          onClose={() => setModal(false)}
        >
          <form
            onSubmit={guardar}
            autoComplete={
              module.endpoint === "users" ? "off" : undefined
            }
          >
            <div className="form-grid">
              {module.fields.map(f => (
                <label
                  className="form-field"
                  key={f.name}
                >
                  {f.label}

                  {f.type === "select" ? (
                    <select
                      required={f.required}
                      value={form[f.name] ?? ""}
                      onChange={e =>
                        setForm({
                          ...form,
                          [f.name]: e.target.value
                        })
                      }
                    >
                      <option value="">
                        Selecciona una opción
                      </option>

                      {f.options.map(option => (
                        <option
                          key={option.value}
                          value={option.value}
                        >
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : referencias[f.name] ? (
                    <select
                      required={f.required}
                      value={form[f.name] ?? ""}
                      onChange={e =>
                        setForm({
                          ...form,
                          [f.name]: e.target.value
                        })
                      }
                    >
                      <option value="">
                        Selecciona un registro
                      </option>

                      {referencias[f.name]
                        .filter(item =>
                          item.activo !== false ||
                          String(item.id) ===
                            String(form[f.name])
                        )
                        .map(item => (
                          <option
                            key={item.id}
                            value={item.id}
                          >
                            {item.nombre
                              ? item.nombre
                              : `ID ${item.id}`}
                          </option>
                        ))}
                    </select>
                  ) : f.type === "textarea" ? (
                    <textarea
                      required={f.required}
                      value={form[f.name] ?? ""}
                      onChange={e =>
                        setForm({
                          ...form,
                          [f.name]: e.target.value
                        })
                      }
                    />
                  ) : (
                    <input
                      type={f.type || "text"}
                      name={
                        module.endpoint === "users" && !edicion
                          ? `nuevo_usuario_${f.name}`
                          : f.name
                      }
                      autoComplete={
                        module.endpoint === "users"
                          ? f.name === "password"
                            ? "new-password"
                            : "off"
                          : undefined
                      }
                      min={
                        f.type === "number"
                          ? "0"
                          : undefined
                      }
                      step={
                        f.type === "number"
                          ? "any"
                          : undefined
                      }
                      required={
                        f.required ||
                        (
                          !edicion &&
                          module.endpoint === "users" &&
                          f.name === "password"
                        )
                      }
                      value={form[f.name] ?? ""}
                      onChange={e =>
                        setForm({
                          ...form,
                          [f.name]: e.target.value
                        })
                      }
                      placeholder={
                        f.type === "password" && edicion
                          ? "Dejar vacío para conservar la contraseña"
                          : `Ingrese ${f.label.toLowerCase()}`
                      }
                    />
                  )}
                </label>
              ))}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setModal(false)}
              >
                Cancelar
              </button>

              <button className="btn-primary">
                {edicion
                  ? "Guardar cambios"
                  : "Registrar"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
