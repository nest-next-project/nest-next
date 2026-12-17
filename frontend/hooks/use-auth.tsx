'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useRouter } from 'next/navigation';
import { authService } from '@/services/cloudops.service';
import { TOKEN_STORAGE_KEY } from '@/services/api';
import { Role } from '@/types/enums';
import type { User } from '@/types/models';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  canManageInfra: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (fullName: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    await Promise.resolve();
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem(TOKEN_STORAGE_KEY)
        : null;
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      const profile = await authService.me();
      setUser(profile);
    } catch {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      await Promise.resolve();
      if (active) {
        await refreshUser();
      }
    };
    void init();

    const onUnauthorized = () => {
      setUser(null);
      router.replace('/login');
    };
    window.addEventListener('cloudops:unauthorized', onUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('cloudops:unauthorized', onUnauthorized);
    };
  }, [refreshUser, router]);

  const login = useCallback(
    async (email: string, password: string) => {
      const res = await authService.login({ email, password });
      localStorage.setItem(TOKEN_STORAGE_KEY, res.accessToken);
      setUser(res.user);
      router.push('/dashboard');
    },
    [router],
  );

  const register = useCallback(
    async (fullName: string, email: string, password: string) => {
      const res = await authService.register({ fullName, email, password });
      localStorage.setItem(TOKEN_STORAGE_KEY, res.accessToken);
      setUser(res.user);
      router.push('/dashboard');
    },
    [router],
  );

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
    router.push('/login');
  }, [router]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      isAdmin: user?.role === Role.ADMIN,
      canManageInfra: user?.role === Role.ADMIN || user?.role === Role.DEVOPS,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, loading, login, register, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
