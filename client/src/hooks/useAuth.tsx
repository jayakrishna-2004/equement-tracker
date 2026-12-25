import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { loginRequest, registerRequest } from '../api/auth';
import { setAuthToken, setUnauthorizedHandler } from '../api/client';
import type { AuthSession, AuthUser, LoginCredentials } from '../types/auth';

const STORAGE_KEY = 'rov_tracker_auth_session';

function loadStoredSession(): AuthSession | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (typeof parsed.token === 'string' && parsed.user?.id && parsed.user?.username) {
      return {
        token: parsed.token,
        user: {
          id: parsed.user.id,
          username: parsed.user.username,
        },
      };
    }
  } catch {
    // Ignore malformed storage entries
  }
  return null;
}

interface AuthContextValue {
  token: string | null;
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(() => {
    const initial = loadStoredSession();
    setAuthToken(initial?.token ?? null);
    return initial;
  });

  const persistSession = useCallback((nextSession: AuthSession) => {
    setAuthToken(nextSession.token);
    setSession(nextSession);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setSession(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      const nextSession = await loginRequest(credentials);
      persistSession(nextSession);
    },
    [persistSession],
  );

  const register = useCallback(
    async (credentials: LoginCredentials) => {
      const nextSession = await registerRequest(credentials);
      persistSession(nextSession);
    },
    [persistSession],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      token: session?.token ?? null,
      user: session?.user ?? null,
      isAuthenticated: Boolean(session?.token),
      login,
      register,
      logout,
    }),
    [session, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return context;
}
