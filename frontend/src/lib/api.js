import axios from "axios";

const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export const auth = {
  signup: (email, password) => api.post("/auth/signup", { email, password }),
  login: (email, password) => api.post("/auth/login", { email, password }),
};

export const workspaces = {
  list: () => api.get("/workspaces"),
  create: (name) => api.post("/workspaces", { name }),
  remove: (id) => api.delete(`/workspaces/${id}`),
};

export const documents = {
  list: (workspaceId) => api.get(`/workspaces/${workspaceId}/documents`),
  upload: (workspaceId, file) => {
    const form = new FormData();
    form.append("file", file);
    return api.post(`/workspaces/${workspaceId}/documents`, form, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export const chat = {
  send: (workspaceId, message) => api.post(`/workspaces/${workspaceId}/chat`, { message }),
  history: (workspaceId) => api.get(`/workspaces/${workspaceId}/messages`),
  toolCalls: (workspaceId) => api.get(`/workspaces/${workspaceId}/tool-calls`),
};

export default api;
