'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { AuthenticatedUser, UserRole } from '@/lib/auth';

interface AuthContextValue {
  user: AuthenticatedUser | null;
  setUser: React.Dispatch<React.SetStateAction<AuthenticatedUser | null>>;
  refreshUser: () => Promise<AuthenticatedUser | null>;
  switchRole: (role: UserRole) => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({
  initialUser,
  children,
}: {
  initialUser: AuthenticatedUser | null;
  children: React.ReactNode;
}) {
  const [user, setUser] = useState<AuthenticatedUser | null>(initialUser);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', { cache: 'no-store' });
      if (!res.ok) return null;
      const data = (await res.json()) as { user: AuthenticatedUser | null };
      setUser(data.user);
      return data.user;
    } catch {
      return null;
    }
  }, []);

  const switchRole = useCallback(
    async (role: UserRole) => {
      const res = await fetch('/api/auth/switch-role', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (!res.ok) return false;
      const data = (await res.json()) as { user: AuthenticatedUser };
      setUser(data.user);
      router.refresh();
      return true;
    },
    [router]
  );

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    router.push('/');
    router.refresh();
  }, [router]);

  return (
    <AuthContext.Provider value={{ user, setUser, refreshUser, switchRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
