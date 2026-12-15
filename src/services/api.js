import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:3000/api",
  timeout: 15000,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      !String(error.config?.url || "").includes("/auth/login")
    ) {
      localStorage.removeItem("token");
      localStorage.removeItem("usuario");

      if (window.location.pathname !== "/login") {
        window.location.assign("/login");
      }
    }

    return Promise.reject(error);
  }
);

export function extraerLista(response) {
  const value = response?.data ?? response;

  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;

  return [];
}

export async function listar(resource, params = {}) {
  const pageSize = Math.min(100, Number(params.limit) || 100);

  const first = await api.get(`/management/${resource}`, {
    params: { ...params, page: 1, limit: pageSize },
  });

  const payload = first.data;

  if (Array.isArray(payload)) return payload;

  const items = extraerLista(payload);
  const pages = Number(payload?.meta?.pages || 1);

  if (pages <= 1) return items;

  const remaining = await Promise.all(
    Array.from({ length: pages - 1 }, (_, index) =>
      api.get(`/management/${resource}`, {
        params: {
          ...params,
          page: index + 2,
          limit: pageSize,
        },
      })
    )
  );

  return items.concat(
    ...remaining.map((response) => extraerLista(response.data))
  );
}

export async function obtenerDashboard() {
  const { data } = await api.get("/management/dashboard");
  return data;
}

export async function obtener(resource, id) {
  const { data } = await api.get(`/management/${resource}/${id}`);
  return data;
}

export async function crear(resource, registro) {
  const { data } = await api.post(`/management/${resource}`, registro);
  return data;
}

export async function actualizar(resource, id, registro) {
  const { data } = await api.patch(
    `/management/${resource}/${id}`,
    registro
  );
  return data;
}

export async function eliminar(resource, id) {
  const { data } = await api.delete(`/management/${resource}/${id}`);
  return data;
}

export async function iniciarSesion(correo, password, captchaToken) {
  const { data } = await api.post("/auth/login", {
    correo,
    password,
    captchaToken,
  });

  if (!data?.accessToken) {
    throw new Error("El servidor no devolvió un token de acceso.");
  }

  localStorage.setItem("token", data.accessToken);
  localStorage.setItem("usuario", JSON.stringify(data.user || {}));

  return data;
}

export async function obtenerPerfil() {
  const { data } = await api.get("/auth/profile");
  return data;
}

export async function ejecutarOperacion(tipo, payload) {
  const { data } = await api.post(`/operations/${tipo}`, payload);
  return data;
}

export async function anularOperacion(tipo, id) {
  const { data } = await api.patch(
    `/operations/${tipo}/${id}/cancel`
  );
  return data;
}

export default api;