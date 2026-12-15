// Los nombres de campos corresponden a las propiedades TypeORM del backend.
export const modules = [
  {
    path: "productos",
    title: "Productos",
    description: "Administra el catálogo de bebidas.",
    icon: "Package",
    endpoint: "products",
    fields: [
      { name: "codigo", label: "Código", required: true },
      { name: "nombre", label: "Nombre", required: true },
      { name: "idCategoria", label: "Categoría", required: true },
      { name: "marca", label: "Marca" },
      { name: "codigoBarras", label: "Código de barras" },
      { name: "contenidoMl", label: "Contenido (ml)", type: "number" },
      { name: "gradoAlcohol", label: "Grado de alcohol", type: "number" },
      { name: "stockMinimo", label: "Stock mínimo", type: "number" }
    ],
    columns: [
      "codigo",
      "nombre",
      "categoria",
      "marca",
      "contenidoMl",
      "stockMinimo",
      "activo"
    ]
  },
  {
    path: "categorias",
    title: "Categorías",
    description: "Organiza los productos por tipo de bebida.",
    icon: "Tags",
    endpoint: "categories",
    fields: [
      { name: "nombre", label: "Nombre", required: true },
      { name: "descripcion", label: "Descripción" },
      { name: "idCategoriaPadre", label: "Categoría padre" }
    ],
    columns: ["nombre", "descripcion", "idCategoriaPadre"]
  },
  {
    path: "proveedores",
    title: "Proveedores",
    description: "Administra los datos de tus proveedores.",
    icon: "Truck",
    endpoint: "suppliers",
    fields: [
      { name: "nombre", label: "Nombre o razón social", required: true },
      { name: "nit", label: "NIT" },
      { name: "telefono", label: "Teléfono" },
      { name: "correo", label: "Correo", type: "email" },
      { name: "direccion", label: "Dirección" }
    ],
    columns: ["nombre", "nit", "telefono", "correo"]
  },
  {
    path: "usuarios",
    title: "Usuarios",
    description: "Gestiona las cuentas y accesos del personal.",
    icon: "Users",
    endpoint: "users",
    fields: [
      { name: "nombre", label: "Nombre", required: true },
      { name: "apellido", label: "Apellido", required: true },
      { name: "correo", label: "Correo", type: "email", required: true },
      { name: "password", label: "Contraseña", type: "password" }
    ],
    columns: ["nombre", "apellido", "correo", "activo"]
  },
  {
    path: "roles",
    title: "Roles",
    description: "Define los perfiles de acceso del sistema.",
    icon: "ShieldCheck",
    endpoint: "roles",
    fields: [
      { name: "nombre", label: "Nombre del rol", required: true },
      { name: "descripcion", label: "Descripción" },
      {
        name: "activo",
        label: "Estado del rol",
        type: "select",
        required: true,
        defaultValue: "1",
        options: [
          { value: "1", label: "Activo" },
          { value: "0", label: "Inactivo" }
        ]
      }
    ],
    columns: ["nombre", "descripcion", "activo"]
  },
  {
    path: "permisos",
    title: "Permisos",
    description: "Administra las acciones disponibles en el sistema.",
    icon: "KeyRound",
    endpoint: "permissions",
    fields: [
      { name: "nombre", label: "Nombre del permiso", required: true },
      { name: "descripcion", label: "Descripción" }
    ],
    columns: ["nombre", "descripcion"]
  },
  {
    path: "usuarios-roles",
    title: "Asignación de roles",
    description: "Relaciona usuarios con sus roles de acceso.",
    icon: "UserCog",
    endpoint: "user-roles",
    fields: [
      {
        name: "idUsuario",
        label: "Usuario",
        required: true
      },
      {
        name: "idRol",
        label: "Rol",
        required: true
      }
    ],
    columns: ["idUsuario", "idRol"]
  },
  {
    path: "roles-permisos",
    title: "Permisos por rol",
    description: "Configura qué permisos corresponden a cada rol.",
    icon: "LockKeyhole",
    endpoint: "role-permissions",
    fields: [
      {
        name: "idRol",
        label: "Rol",
        required: true
      },
      {
        name: "idPermiso",
        label: "Permiso",
        required: true
      }
    ],
    columns: ["idRol", "idPermiso"]
  },
  {
    path: "sucursales",
    title: "Sucursales",
    description: "Administra los puntos de venta.",
    icon: "Store",
    endpoint: "branches",
    fields: [
      { name: "nombre", label: "Nombre", required: true },
      { name: "direccion", label: "Dirección" },
      { name: "telefono", label: "Teléfono" }
    ],
    columns: ["nombre", "direccion", "telefono"]
  },
  {
    path: "almacenes",
    title: "Almacenes",
    description: "Define dónde se almacenan los productos.",
    icon: "Warehouse",
    endpoint: "warehouses",
    fields: [
      { name: "nombre", label: "Nombre", required: true },
      { name: "idSucursal", label: "Sucursal", required: true },
      { name: "descripcion", label: "Descripción" }
    ],
    columns: ["nombre", "idSucursal", "descripcion"]
  },
  {
    path: "inventario",
    title: "Inventario",
    description: "Consulta las existencias, niveles mínimos y estado de cada producto.",
    icon: "Boxes",
    endpoint: "inventory",
    readOnly: true,
    fields: [],
    columns: [
      "producto",
      "codigoProducto",
      "categoria",
      "almacen",
      "sucursal",
      "stockActual",
      "stockMinimo",
      "estadoStock",
      "updatedAt"
    ]
  },
  {
    path: "movimientos",
    title: "Movimientos",
    description: "Consulta el historial de entradas, salidas y ajustes de inventario.",
    icon: "ArrowLeftRight",
    endpoint: "inventory-movements",
    readOnly: true,
    fields: [],
    columns: [
      "producto",
      "codigoProducto",
      "almacen",
      "tipo",
      "cantidad",
      "fecha",
      "observacion"
    ]
  }
];