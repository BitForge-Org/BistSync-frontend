import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { setAccessToken, setOnAuthFailure } from '../api/axiosClient';
import { getMeApi, loginApi, logoutAllApi, logoutApi, refreshApi } from '../api/auth.api';
import { useTheme } from './ThemeContext';

const AuthContext = createContext(null);

export const getRoleHomePath = (role) => {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/super-admin';
    case 'OWNER':
      return '/admin';
    case 'MANAGER':
      return '/manager';
    case 'WAITER':
      return '/waiter';
    case 'KITCHEN':
      return '/kitchen';
    default:
      return '/login';
  }
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cafe, setCafe] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const { applyCafeTheme, resetTheme } = useTheme();

  const clearAuthState = useCallback(() => {
    setAccessToken(null);
    setUser(null);
    setCafe(null);
    resetTheme();
  }, [resetTheme]);

  useEffect(() => {
    setOnAuthFailure(() => {
      clearAuthState();
      if (window.location.pathname !== '/login' && !window.location.pathname.startsWith('/t/')) {
        window.location.replace('/login');
      }
    });
  }, [clearAuthState]);

  useEffect(() => {
    let active = true;
    const silentRefresh = async () => {
      try {
        const refreshed = await refreshApi();
        if (!active) return;
        setAccessToken(refreshed.accessToken || refreshed.token);
        const profile = await getMeApi();
        if (!active) return;
        setUser(profile);
        setCafe(profile.cafe || null);
        if (profile.cafe) applyCafeTheme(profile.cafe);
      } catch {
        if (active) clearAuthState();
      } finally {
        if (active) setInitializing(false);
      }
    };
    silentRefresh();
    return () => {
      active = false;
    };
  }, [applyCafeTheme, clearAuthState]);

  const login = useCallback(
    async (phone, password) => {
      const data = await loginApi({ phone, password });
      setAccessToken(data.accessToken || data.token);
      setUser(data.user);
      setCafe(data.cafe || null);
      if (data.cafe) applyCafeTheme(data.cafe);
      return data.user;
    },
    [applyCafeTheme]
  );

  const logout = useCallback(async () => {
    try {
      await logoutApi();
    } finally {
      clearAuthState();
    }
  }, [clearAuthState]);

  const logoutAll = useCallback(async () => {
    try {
      await logoutAllApi();
    } finally {
      clearAuthState();
    }
  }, [clearAuthState]);

  return (
    <AuthContext.Provider
      value={{ user, cafe, initializing, login, logout, logoutAll }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
};
