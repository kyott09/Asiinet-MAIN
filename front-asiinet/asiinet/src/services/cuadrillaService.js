const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error("El servidor devolvió una respuesta no válida.");
  }

  if (!response.ok) {
    const error = new Error(payload.message || "No se pudo completar la operación.");
    error.status = response.status;
    if (response.status === 401) {
      sessionStorage.removeItem("user");
      window.location.assign("/login");
    }
    throw error;
  }

  return payload;
}

export const cuadrillaService = {
  getAll: () => apiRequest("/api/cuadrillas"),
  getAssignableUsers: () => apiRequest("/api/users/assignables"),
  create: (payload) =>
    apiRequest("/api/cuadrillas", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  update: (id, payload) =>
    apiRequest(`/api/cuadrillas/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  remove: (id) =>
    apiRequest(`/api/cuadrillas/${id}`, {
      method: "DELETE",
    }),
};
