import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { readableTextOn } from '../lib/color';

const DEFAULT_ACCENT = '#2D6A4F';

function hexToRgbTuple(hex) {
  const clean = String(hex || DEFAULT_ACCENT).replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return '45, 106, 79';
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `${r}, ${g}, ${b}`;
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('editorial-theme');
      if (saved === 'dark' || saved === 'light') return saved;
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
    } catch {
      // ignore storage errors
    }
    return 'light';
  });

  const [accentColor, setAccentColorState] = useState(DEFAULT_ACCENT);
  const [curtainColor, setCurtainColor] = useState(DEFAULT_ACCENT);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('editorial-theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--accent', accentColor);
    root.style.setProperty('--accent-rgb', hexToRgbTuple(accentColor));
    root.style.setProperty('--on-accent', readableTextOn(accentColor));
  }, [accentColor]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setAccentColor = useCallback((hex) => {
    if (hex && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex)) {
      setAccentColorState(hex);
      setCurtainColor(hex);
    }
  }, []);

  const resetAccentColor = useCallback(() => {
    setAccentColorState(DEFAULT_ACCENT);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        theme,
        isDark: theme === 'dark',
        toggleTheme,
        accentColor,
        setAccentColor,
        resetAccentColor,
        curtainColor,
        setCurtainColor,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme phải được sử dụng bên trong ThemeProvider');
  return ctx;
}
