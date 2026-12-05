'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { apiRequest, type AuthUser } from '../lib/api';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  refreshSession: () => Promise<void>;
  checkEmail: (email: string) => Promise<{ exists: boolean; email: string }>;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (input: {
    email: string;
    password: string;
    displayName: string;
  }) => Promise<AuthUser>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshSession = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: AuthUser | null }>('/auth/session', {
        method: 'GET',
      });
      setUser(data.user);
    } catch {
      // Backend offline or unauthenticated — default to guest mode cleanly
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    apiRequest<{ user: AuthUser | null }>('/auth/session', { method: 'GET' })
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const checkEmail = useCallback(async (email: string) => {
    return apiRequest<{ exists: boolean; email: string }>('/auth/check-email', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const data = await apiRequest<{ user: AuthUser }>('/auth/session', {
      method: 'POST',
      body: JSON.stringify({ mode: 'login', email, password }),
    });
    setUser(data.user);
    return data.user;
  }, []);

  const signUp = useCallback(
    async (input: { email: string; password: string; displayName: string }) => {
      const data = await apiRequest<{ user: AuthUser }>('/auth/session', {
        method: 'POST',
        body: JSON.stringify({
          mode: 'register',
          email: input.email,
          password: input.password,
          displayName: input.displayName,
        }),
      });
      setUser(data.user);
      return data.user;
    },
    []
  );

  const signOut = useCallback(async () => {
    try {
      await apiRequest('/auth/session', { method: 'DELETE' });
    } finally {
      setUser(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        refreshSession,
        checkEmail,
        signIn,
        signUp,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider');
  return ctx;
}
