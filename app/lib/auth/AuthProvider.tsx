"use client";

/**
 * App-wide authentication state.
 *
 * Wraps the tree (see app/layout.tsx) and exposes the current user, auth status,
 * and the actions the UI needs (login / register / logout / updateAccount). It
 * also provides `authFetch`: a fetch that attaches the access token and, on a
 * 401, transparently refreshes once and retries — so callers (e.g. the chat)
 * never have to think about token expiry.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { API_BASE } from "../config";
import * as api from "./api";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  REFRESH_TOKEN_KEY,
  setTokens,
} from "./storage";
import type { AuthStatus, User } from "./types";

type AuthContextValue = {
  user: User | null;
  status: AuthStatus;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
  /** Re-read the current user from the backend (e.g. after an OAuth callback). */
  refreshUser: () => Promise<void>;
  /** PATCH /users/me with the given fields and update local state. */
  updateAccount: (patch: { email?: string; password?: string }) => Promise<void>;
  /** Authenticated fetch with automatic token refresh. `path` is backend-relative. */
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  // Single-flight refresh: concurrent 401s share one in-flight refresh call
  // instead of each spending the refresh token and racing to rotate it.
  const refreshingRef = useRef<Promise<boolean> | null>(null);

  const doLogout = useCallback(() => {
    clearTokens();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const ensureRefreshed = useCallback(async (): Promise<boolean> => {
    if (!refreshingRef.current) {
      refreshingRef.current = (async () => {
        const token = getRefreshToken();
        if (!token) return false;
        try {
          const pair = await api.refresh(token);
          setTokens(pair);
          return true;
        } catch {
          return false;
        } finally {
          refreshingRef.current = null;
        }
      })();
    }
    return refreshingRef.current;
  }, []);

  const authFetch = useCallback(
    async (path: string, init: RequestInit = {}): Promise<Response> => {
      const attempt = async (): Promise<Response> => {
        const headers = new Headers(init.headers);
        const access = getAccessToken();
        if (access) headers.set("Authorization", `Bearer ${access}`);
        return fetch(`${API_BASE}${path}`, { ...init, headers });
      };

      let res = await attempt();
      if (res.status === 401 && getRefreshToken()) {
        const ok = await ensureRefreshed();
        if (ok) {
          res = await attempt();
        } else {
          doLogout();
        }
      }
      return res;
    },
    [ensureRefreshed, doLogout],
  );

  const fetchUser = useCallback(async (): Promise<User | null> => {
    const res = await authFetch("/users/me");
    if (!res.ok) return null;
    return (await res.json()) as User;
  }, [authFetch]);

  const refreshUser = useCallback(async () => {
    const me = await fetchUser();
    if (me) {
      setUser(me);
      setStatus("authenticated");
    } else {
      doLogout();
    }
  }, [fetchUser, doLogout]);

  // On mount, hydrate from any stored tokens.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getAccessToken() && !getRefreshToken()) {
        if (!cancelled) setStatus("unauthenticated");
        return;
      }
      const me = await fetchUser();
      if (cancelled) return;
      if (me) {
        setUser(me);
        setStatus("authenticated");
      } else {
        doLogout();
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [fetchUser, doLogout]);

  // Keep tabs in sync: if the refresh token is cleared or changed elsewhere
  // (logout / login in another tab), mirror that here.
  useEffect(() => {
    function onStorage(e: StorageEvent) {
      if (e.key !== REFRESH_TOKEN_KEY) return;
      if (!e.newValue) {
        setUser(null);
        setStatus("unauthenticated");
      } else {
        void refreshUser();
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const pair = await api.login(email, password);
      setTokens(pair);
      const me = await fetchUser();
      if (!me) throw new api.ApiError("Could not load your account.", 500);
      setUser(me);
      setStatus("authenticated");
    },
    [fetchUser],
  );

  const register = useCallback(
    async (email: string, password: string) => {
      await api.register(email, password);
      // Registration doesn't issue tokens; sign in immediately afterward.
      await login(email, password);
    },
    [login],
  );

  const updateAccount = useCallback(
    async (patch: { email?: string; password?: string }) => {
      const res = await authFetch("/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw await errorFrom(res);
      setUser((await res.json()) as User);
    },
    [authFetch],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      login,
      register,
      logout: doLogout,
      refreshUser,
      updateAccount,
      authFetch,
    }),
    [user, status, login, register, doLogout, refreshUser, updateAccount, authFetch],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// Reuse the same error translation the api module uses for PATCH failures.
async function errorFrom(res: Response): Promise<Error> {
  try {
    const body = await res.json();
    const detail = body?.detail;
    if (typeof detail === "string") return new api.ApiError(detail, res.status, detail);
    if (detail && typeof detail === "object" && "reason" in detail) {
      return new api.ApiError(String((detail as { reason?: unknown }).reason), res.status);
    }
  } catch {
    /* ignore */
  }
  return new api.ApiError(`Request failed (${res.status}).`, res.status);
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within <AuthProvider>.");
  return ctx;
}
