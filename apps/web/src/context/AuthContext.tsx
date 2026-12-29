'use client';
import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from 'react';
import { authApi, type AuthUser } from '@/lib/auth/api';
import { tokenStore } from '@/lib/auth/tokens';

interface AuthState {
  user: AuthUser | null;
  loading: boolean;
  login:        (email: string, password: string) => Promise<AuthUser>;
  phoneLogin:   (data: { user: AuthUser; accessToken: string; refreshToken: string }) => void;
  guestLogin:   (name: string, email?: string, phone?: string) => Promise<void>;
  upgradeGuest: (password: string) => Promise<void>;
  register:     (data: { email: string; name: string; password: string; referralCode?: string }) => Promise<{ verifyToken: string }>;
  logout:       () => Promise<void>;
  refreshUser:  () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser]       = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const profile = await authApi.getProfile();
      setUser(profile);
    } catch {
      setUser(null);
      tokenStore.clear();
    }
  }, []);

  useEffect(() => {
    const token = tokenStore.getAccess() ?? tokenStore.getRefresh();
    if (token) {
      refreshUser().finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const guestLogin = useCallback(async (name: string, email?: string, phone?: string) => {
    const data = await authApi.guestLogin({ name, email, phone });
    tokenStore.setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  }, []);

  const upgradeGuest = useCallback(async (password: string) => {
    const data = await authApi.upgradeGuest(password);
    setUser(data.user);
  }, []);

  const phoneLogin = useCallback((data: { user: AuthUser; accessToken: string; refreshToken: string }) => {
    tokenStore.setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
  }, []);

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const data = await authApi.login({ email, password });
    tokenStore.setTokens(data.accessToken, data.refreshToken);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (data: { email: string; name: string; password: string; referralCode?: string }) => {
    const res = await authApi.register(data);
    tokenStore.setTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
    return { verifyToken: res.verifyToken };
  }, []);

  const logout = useCallback(async () => {
    const refresh = tokenStore.getRefresh();
    if (refresh) await authApi.logout(refresh).catch(() => {});
    tokenStore.clear();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, phoneLogin, guestLogin, upgradeGuest, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
