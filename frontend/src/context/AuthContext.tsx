import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api";
import type { User } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; password: string }) => Promise<User>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("civicfix_token"));
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("civicfix_user");
    if (!raw) return null;
    try {
      return JSON.parse(raw) as User;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState<boolean>(Boolean(token));

  const refreshUser = useCallback(async () => {
    const storedToken = localStorage.getItem("civicfix_token");
    if (!storedToken) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const resp = await api.get<{ user: User }>("/auth/me");
      setUser(resp.data.user);
      localStorage.setItem("civicfix_user", JSON.stringify(resp.data.user));
    } catch {
      localStorage.removeItem("civicfix_token");
      localStorage.removeItem("civicfix_user");
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = async (email: string, password: string): Promise<User> => {
    const resp = await api.post<{ access_token: string; user: User }>("/auth/login", {
      email,
      password,
    });
    localStorage.setItem("civicfix_token", resp.data.access_token);
    localStorage.setItem("civicfix_user", JSON.stringify(resp.data.user));
    setToken(resp.data.access_token);
    setUser(resp.data.user);
    return resp.data.user;
  };

  const register = async (payload: {
    name: string;
    email: string;
    password: string;
  }): Promise<User> => {
    const resp = await api.post<{ access_token: string; user: User }>("/auth/register", payload);
    localStorage.setItem("civicfix_token", resp.data.access_token);
    localStorage.setItem("civicfix_user", JSON.stringify(resp.data.user));
    setToken(resp.data.access_token);
    setUser(resp.data.user);
    return resp.data.user;
  };

  const logout = () => {
    localStorage.removeItem("civicfix_token");
    localStorage.removeItem("civicfix_user");
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
