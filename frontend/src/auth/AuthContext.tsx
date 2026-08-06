import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { loginUser, registerUser } from "../api";
import type { AuthUser } from "../types";

const STORAGE_KEY = "online-board-auth";

type StoredSession = {
  token: string;
  user: AuthUser;
};

type AuthContextValue = {
  token: string | null;
  user: AuthUser | null;
  register: (input: { nickname: string; email: string; password: string }) => Promise<void>;
  login: (input: { email: string; password: string }) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function readStoredSession(): StoredSession | null {
  try {
    const rawValue = window.localStorage.getItem(STORAGE_KEY);
    if (!rawValue) {
      return null;
    }

    const parsed = JSON.parse(rawValue);
    if (isStoredSession(parsed)) {
      return parsed;
    }
    safeRemoveStoredSession();
    return null;
  } catch {
    safeRemoveStoredSession();
    return null;
  }
}

function isStoredSession(value: unknown): value is StoredSession {
  if (!value || typeof value !== "object") {
    return false;
  }

  const maybeSession = value as Partial<StoredSession>;
  return typeof maybeSession.token === "string" && maybeSession.token.trim().length > 0 && isAuthUser(maybeSession.user);
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== "object") {
    return false;
  }

  const maybeUser = value as Partial<AuthUser>;
  return (
    typeof maybeUser.id === "string" &&
    maybeUser.id.trim().length > 0 &&
    typeof maybeUser.nickname === "string" &&
    maybeUser.nickname.trim().length > 0 &&
    typeof maybeUser.email === "string" &&
    maybeUser.email.trim().length > 0 &&
    typeof maybeUser.createdAt === "string" &&
    maybeUser.createdAt.trim().length > 0
  );
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<StoredSession | null>(() => readStoredSession());

  useEffect(() => {
    if (!session) {
      safeRemoveStoredSession();
      return;
    }

    safePersistStoredSession(session);
  }, [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: session?.token ?? null,
      user: session?.user ?? null,
      async register(input) {
        await registerUser(input);
      },
      async login(input) {
        const nextSession = await loginUser(input);
        setSession(nextSession);
      },
      logout() {
        setSession(null);
      }
    }),
    [session]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function safePersistStoredSession(session: StoredSession) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Si storage esta bloqueado o lleno, seguimos sin persistir.
  }
}

function safeRemoveStoredSession() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Si storage falla, degradamos en silencio para no romper la app.
  }
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth debe usarse dentro de AuthProvider.");
  }

  return context;
}
