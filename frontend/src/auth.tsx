import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "@/services/api";

export interface BillingProfile {
  plan_name: string;
  subscription_status: string;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  current_period_end: string | null;
  seats: number;
  is_active: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  picture: string;
  billing_profile: BillingProfile | null;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

interface RegisterPayload {
  email: string;
  password: string;
  first_name?: string;
  last_name?: string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeUserPayload(payload: unknown): AuthUser | null {
  if (!payload || typeof payload !== "object") {
    return null;
  }
  const record = payload as Record<string, unknown>;
  if ("user" in record && record.user && typeof record.user === "object") {
    return record.user as AuthUser;
  }
  if ("email" in record) {
    return record as unknown as AuthUser;
  }
  return null;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    try {
      const response = await api.get<AuthUser>("/api/accounts/me/");
      setUser(normalizeUserPayload(response.data));
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshUser();
  }, []);

  async function login(email: string, password: string) {
    const response = await api.post<{ user: AuthUser }>("/api/accounts/auth/login", { email, password });
    const nextUser = normalizeUserPayload(response.data);
    setUser(nextUser);
    return nextUser as AuthUser;
  }

  async function register(payload: RegisterPayload) {
    const response = await api.post<{ user: AuthUser }>("/api/accounts/auth/register", payload);
    const nextUser = normalizeUserPayload(response.data);
    setUser(nextUser);
    return nextUser as AuthUser;
  }

  async function logout() {
    await api.post("/api/accounts/logout/");
    setUser(null);
  }

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAuthenticated: user !== null,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }
  return context;
}

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, loading } = useAuth();
  if (loading) {
    return <div style={{ minHeight: "100vh", display: "grid", placeItems: "center" }}>Loading...</div>;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return children;
}
