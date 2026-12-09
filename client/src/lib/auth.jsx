import { createContext, useContext, useEffect, useState } from "react";
import { api, getToken, setToken } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    api
      .me()
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("pasarcatat:logout", onLogout);
    return () => window.removeEventListener("pasarcatat:logout", onLogout);
  }, []);

  async function login(email, password) {
    const { token, user } = await api.login(email, password);
    setToken(token);
    setUser(user);
  }

  async function register(email, password, fullName) {
    const { token, user } = await api.register(email, password, fullName);
    setToken(token);
    setUser(user);
  }

  function logout() {
    setToken(null);
    setUser(null);
  }

  // Cabut semua sesi akun ini di server (HP lain ikut keluar), lalu keluar di sini
  async function logoutAll() {
    await api.logoutAll();
    logout();
  }

  return (
    <AuthContext.Provider value={{ user, setUser, loading, login, register, logout, logoutAll }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
