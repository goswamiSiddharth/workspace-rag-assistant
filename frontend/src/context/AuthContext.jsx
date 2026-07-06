import { createContext, useContext, useState, useCallback } from "react";
import { auth } from "../lib/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const login = useCallback(async (email, password) => {
    const res = await auth.login(email, password);
    localStorage.setItem("token", res.data.access_token);
    setToken(res.data.access_token);
  }, []);

  const signup = useCallback(async (email, password) => {
    const res = await auth.signup(email, password);
    localStorage.setItem("token", res.data.access_token);
    setToken(res.data.access_token);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem("token");
    setToken(null);
  }, []);

  return (
    <AuthContext.Provider value={{ token, login, signup, logout, isAuthenticated: !!token }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
