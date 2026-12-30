import axios from "axios";

export const API_ORIGIN = (
  process.env.REACT_APP_BACKEND_URL ||
  process.env.REACT_APP_API_URL ||
  "https://this-is-for-tapasya-green-04mp.onrender.com"
)
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");

const baseURL = `${API_ORIGIN}/api`;

const api = axios.create({ baseURL });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("pt_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err?.response?.status === 401) {
      localStorage.removeItem("pt_token");
      localStorage.removeItem("pt_user");
      if (window.location.pathname.startsWith("/admin") && window.location.pathname !== "/admin/login") {
        window.location.href = "/admin/login";
      }
    }
    return Promise.reject(err);
  },
);

/**
 * Turn backend-relative asset paths (/api/files/...) into absolute URLs
 * pointing at API_ORIGIN so images & PDFs work when frontend and backend
 * live on different domains.
 */
export function resolveAssetUrl(value) {
  if (!value || typeof value !== "string") return "";
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/api/files/")) return `${API_ORIGIN}${trimmed}`;
  if (trimmed.startsWith("api/files/")) return `${API_ORIGIN}/${trimmed}`;
  return trimmed;
}

export function formatApiError(detail) {
  if (detail == null) return "Something went wrong. Please try again.";
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail.map((e) => (e && typeof e.msg === "string" ? e.msg : JSON.stringify(e))).filter(Boolean).join(" ");
  if (detail && typeof detail.msg === "string") return detail.msg;
  return String(detail);
}

export default api;
