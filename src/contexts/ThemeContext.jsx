import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

const DEFAULT_THEME = {
  name: 'Cafe & Pool POS',
  logoUrl: null,
  primaryColor: '#D97706',
  themeMode: 'LIGHT',
};

const hexToRgbTriplet = (hex) => {
  const clean = String(hex || '#D97706').replace('#', '').trim();
  const normalized = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return '217 119 6';
  const r = parseInt(normalized.slice(0, 2), 16);
  const g = parseInt(normalized.slice(2, 4), 16);
  const b = parseInt(normalized.slice(4, 6), 16);
  return `${r} ${g} ${b}`;
};

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [cafeTheme, setCafeTheme] = useState(DEFAULT_THEME);

  const applyThemeToDom = useCallback((theme) => {
    const root = document.documentElement;
    const primary = theme.primaryColor || DEFAULT_THEME.primaryColor;
    root.style.setProperty('--color-primary', primary);
    root.style.setProperty('--color-primary-rgb', hexToRgbTriplet(primary));

    if (theme.themeMode === 'DARK') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, []);

  useEffect(() => {
    applyThemeToDom(cafeTheme);
  }, [cafeTheme, applyThemeToDom]);

  const applyCafeTheme = useCallback((cafe) => {
    if (!cafe) return;
    setCafeTheme((prev) => ({
      name: cafe.name ?? prev.name,
      logoUrl: cafe.logoUrl !== undefined ? cafe.logoUrl : prev.logoUrl,
      primaryColor: cafe.primaryColor || prev.primaryColor,
      themeMode: cafe.themeMode || prev.themeMode,
    }));
  }, []);

  const resetTheme = useCallback(() => {
    setCafeTheme(DEFAULT_THEME);
  }, []);

  return (
    <ThemeContext.Provider value={{ cafeTheme, applyCafeTheme, resetTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
};
