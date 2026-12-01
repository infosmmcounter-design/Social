"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api } from "@/lib/api";

export type AuthUser = {
  id: number;
  email: string;
  username?: string;
  name: string;
  role: "buyer" | "seller" | "admin";
  country: string;
  bio: string;
  phone?: string;
  avatarUrl?: string;
  walletBalance?: number;
  verified: boolean;
  emailVerified?: boolean;
  google?: boolean;
  idStatus?: "none" | "pending" | "verified";
  idVerifyAt?: string;
  notifyOnlineStyle?: "onscreen" | "inbox_only";
  notifySound?: boolean;
  rating: number;
  reviewCount: number;
  dummy: boolean;
  official: boolean;
  joinedAt: string;
};

type AuthCtx = {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (u: AuthUser | null) => void;
};

const Ctx = createContext<AuthCtx>({
  user: null,
  loading: true,
  refresh: async () => {},
  logout: async () => {},
  setUser: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ user: AuthUser | null }>("/api/auth/me");
      setUser(data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const logout = async () => {
    await api("/api/auth/logout", { method: "POST" });
    setUser(null);
  };

  return (
    <Ctx.Provider value={{ user, loading, refresh, logout, setUser }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  return useContext(Ctx);
}
