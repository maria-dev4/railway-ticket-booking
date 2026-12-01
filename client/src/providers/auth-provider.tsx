"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  clearToken,
  getMe,
  getToken,
  login as loginRequest,
  register as registerRequest,
  setToken,
  subscribeToUnauthorized
} from "@/lib/api";
import type { User } from "@/lib/types";
import { useToast } from "@/providers/toast-provider";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const { info } = useToast();
  const hasSession = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const token = getToken();
    hasSession.current = Boolean(token);

    const request = token ? getMe() : Promise.resolve({ user: null });

    request
      .then((result) => {
        if (!cancelled) {
          setUser(result.user);
        }
      })
      .catch(() => {
        if (!cancelled) {
          clearToken();
          hasSession.current = false;
          setUser(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(
    () =>
      subscribeToUnauthorized(() => {
        if (!hasSession.current) {
          return;
        }

        hasSession.current = false;
        clearToken();
        setUser(null);
        info("Your session has expired. Please sign in again.");
      }),
    [info]
  );

  const login = useCallback(async (email: string, password: string) => {
    const result = await loginRequest({ email, password });
    setToken(result.token);
    hasSession.current = true;
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      const result = await registerRequest({ name, email, password });
      setToken(result.token);
      hasSession.current = true;
      setUser(result.user);
      return result.user;
    },
    []
  );

  const logout = useCallback(() => {
    clearToken();
    hasSession.current = false;
    setUser(null);
    info("You have been signed out.");
  }, [info]);

  const value = useMemo(
    () => ({ user, loading, login, register, logout }),
    [user, loading, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
