import { BASE } from "./base";

const TOKEN_KEY = "pasarcatat_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

async function request(method, url, body) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
    // cadangan untuk hosting yang membuang header Authorization
    headers["X-Auth-Token"] = token;
  }
  const res = await fetch(`${BASE}api${url}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && url !== "/auth/login") {
    setToken(null);
    window.dispatchEvent(new Event("pasarcatat:logout"));
  }
  if (!res.ok) throw new Error(data.error || "Terjadi kesalahan.");
  return data;
}

export const api = {
  login: (email, password) => request("POST", "/auth/login", { email, password }),
  register: (email, password, full_name) => request("POST", "/auth/register", { email, password, full_name }),
  me: () => request("GET", "/auth/me"),
  authConfig: () => request("GET", "/auth/config"),
  logoutAll: () => request("POST", "/auth/logout-all"),
  updateMe: (data) => request("PUT", "/auth/me", data),

  products: {
    list: () => request("GET", "/products"),
    create: (data) => request("POST", "/products", data),
    update: (id, data) => request("PUT", `/products/${id}`, data),
    delete: (id) => request("DELETE", `/products/${id}`),
  },
  sales: {
    list: (limit = 200, offset = 0) => request("GET", `/sales?limit=${limit}&offset=${offset}`),
    create: (data) => request("POST", "/sales", data),
  },
  dashboard: () => request("GET", "/dashboard"),
  admin: {
    users: () => request("GET", "/admin/users"),
    createUser: (data) => request("POST", "/admin/users", data),
    updateUser: (id, data) => request("PUT", `/admin/users/${id}`, data),
    resetPassword: (id, password) => request("POST", `/admin/users/${id}/password`, { password }),
    deleteUser: (id) => request("DELETE", `/admin/users/${id}`),
  },
};
