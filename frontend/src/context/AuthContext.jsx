import { createContext, useCallback, useEffect, useState } from "react";
import { authService } from "../services/authService";
import { setActiveCurrency } from "../utils/formatters";

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("liveboard_user");
      const parsed = saved ? JSON.parse(saved) : null;
      if (parsed?.preferences?.currency) {
        setActiveCurrency(parsed.preferences.currency);
      }
      return parsed;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem("liveboard_token"));
  const [loading, setLoading] = useState(Boolean(localStorage.getItem("liveboard_token")));

  useEffect(() => {
    let active = true;
    const verifySession = async () => {
      const storedToken = localStorage.getItem("liveboard_token");
      if (!storedToken) {
        if (active) setLoading(false);
        return;
      }
      try {
        const me = await authService.getMe();
        if (active) {
          setUser(me);
          setActiveCurrency(me?.preferences?.currency || "USD");
          localStorage.setItem("liveboard_user", JSON.stringify(me));
        }
      } catch {
        if (active) {
          localStorage.removeItem("liveboard_token");
          localStorage.removeItem("liveboard_user");
          setToken(null);
          setUser(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    verifySession();
    return () => {
      active = false;
    };
  }, []);

  const persistSession = useCallback((authPayload) => {
    localStorage.setItem("liveboard_token", authPayload.access_token);
    localStorage.setItem("liveboard_user", JSON.stringify(authPayload.user));
    setActiveCurrency(authPayload.user?.preferences?.currency || "USD");
    setToken(authPayload.access_token);
    setUser(authPayload.user);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const res = await authService.login({ email, password });
      persistSession(res);
      return res;
    },
    [persistSession]
  );

  const register = useCallback(
    async (payload) => {
      const res = await authService.register(payload);
      persistSession(res);
      return res;
    },
    [persistSession]
  );

  const logout = useCallback(async () => {
    await authService.logout();
    localStorage.removeItem("liveboard_token");
    localStorage.removeItem("liveboard_user");
    localStorage.removeItem("liveboard_active_dataset");
    setActiveCurrency("USD");
    setToken(null);
    setUser(null);
  }, []);

  const updateProfile = useCallback(async (payload) => {
    const updated = await authService.updateProfile(payload);
    setActiveCurrency(updated?.preferences?.currency || "USD");
    setUser(updated);
    localStorage.setItem("liveboard_user", JSON.stringify(updated));
    return updated;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        login,
        register,
        logout,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
