import React, { createContext, useContext, useState } from "react";
import api from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    // Clear tokens left by older versions that persisted sessions across browser restarts.
    localStorage.removeItem("hms_token");
    localStorage.removeItem("hms_user");
    try {
      const stored = sessionStorage.getItem("hms_user");
      return stored && sessionStorage.getItem("hms_token") ? JSON.parse(stored) : null;
    } catch {
      sessionStorage.removeItem("hms_user");
      sessionStorage.removeItem("hms_token");
      return null;
    }
  });

  const login = async (email, password) => {
    const form = new URLSearchParams();
    form.append("username", email);
    form.append("password", password);

    const { data } = await api.post("/auth/login", form, {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });

    const userData = {
      user_id: data.user_id,
      full_name: data.full_name,
      role: data.role,
    };

    sessionStorage.setItem("hms_token", data.access_token);
    sessionStorage.setItem("hms_user", JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const register = async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    const userData = {
      user_id: data.user_id,
      full_name: data.full_name,
      role: data.role,
    };
    sessionStorage.setItem("hms_token", data.access_token);
    sessionStorage.setItem("hms_user", JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const logout = () => {
    sessionStorage.removeItem("hms_token");
    sessionStorage.removeItem("hms_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
