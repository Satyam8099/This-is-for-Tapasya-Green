import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api, { formatApiError } from "@/lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("pt_user") || "null");
    } catch {
      return null;
    }
  });
  const [ready, setReady] = useState(false);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem("pt_token");
    if (!token) return null;
    try {
      const r = await api.get("/auth/me");
      setUser(r.data);
      localStorage.setItem("pt_user", JSON.stringify(r.data));
      return r.data;
    } catch {
      localStorage.removeItem("pt_token");
      localStorage.removeItem("pt_user");
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("pt_token");
    if (!token) {
      setReady(true);
      return;
    }
    refreshMe().finally(() => setReady(true));
  }, [refreshMe]);

  const login = async (email, password) => {
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("pt_token", data.token);
      localStorage.setItem("pt_user", JSON.stringify(data.user));
      setUser(data.user);
      return { ok: true };
    } catch (e) {
      return { ok: false, error: formatApiError(e.response?.data?.detail) || e.message };
    }
  };

  const logout = () => {
    localStorage.removeItem("pt_token");
    localStorage.removeItem("pt_user");
    setUser(null);
  };

  const isAdmin = Boolean(user?.is_admin || user?.role === "admin");

  const hasPermission = useCallback(
    (perm) => {
      if (!user) return false;
      if (user.is_admin || user.role === "admin") return true;
      if (!perm) return true;
      return Array.isArray(user.permissions) && user.permissions.includes(perm);
    },
    [user],
  );

  const hasAnyPermission = useCallback(
    (...perms) => {
      if (!user) return false;
      if (user.is_admin || user.role === "admin") return true;
      if (perms.length === 0) return true;
      const list = Array.isArray(user.permissions) ? user.permissions : [];
      return perms.some((p) => list.includes(p));
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        login,
        logout,
        refreshMe,
        isAdmin,
        hasPermission,
        hasAnyPermission,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
