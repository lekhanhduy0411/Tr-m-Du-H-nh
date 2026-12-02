import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { hexToRgb, luminousOnObsidian } from '../utils/motion';

const DEFAULT_BRASS = '#C9A66B';
const ThemeContext = createContext(null);

// Noir Heritage exclusive theme context:
// Keeps the obsidian #0B0A09 museum canvas constant while updating --accent-dynamic harmoniously
// when viewing individual heritage dossiers (never letting dark accents dim headings).
export function ThemeProvider({ children }) {
  const [accentColor, setAccentColorState] = useState(DEFAULT_BRASS);

  useEffect(() => {
    const root = document.documentElement;
    const [r, g, b] = hexToRgb(accentColor);
    const luminous = luminousOnObsidian(accentColor);
    root.style.setProperty('--accent-dynamic', accentColor);
    root.style.setProperty('--accent-dynamic-rgb', `${r}, ${g}, ${b}`);
    root.style.setProperty('--accent-dynamic-ink', luminous);
  }, [accentColor]);

  const setAccentColor = useCallback((hex) => {
    if (hex && /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(hex)) {
      setAccentColorState(hex);
    }
  }, []);

  const resetAccentColor = useCallback(() => {
    setAccentColorState(DEFAULT_BRASS);
  }, []);

  return (
    <ThemeContext.Provider
      value={{
        accentColor,
        setAccentColor,
        resetAccentColor,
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
