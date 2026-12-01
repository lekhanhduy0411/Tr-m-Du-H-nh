import { createContext, useCallback, useContext, useState } from 'react';

const CursorContext = createContext(null);

export function CursorProvider({ children }) {
  const [cursorLabel, setCursorLabel] = useState('');
  const [cursorActive, setCursorActive] = useState(false);

  const setCursor = useCallback((label = '') => {
    setCursorLabel(label);
    setCursorActive(Boolean(label));
  }, []);

  const clearCursor = useCallback(() => {
    setCursorLabel('');
    setCursorActive(false);
  }, []);

  return (
    <CursorContext.Provider value={{ cursorLabel, cursorActive, setCursor, clearCursor }}>
      {children}
    </CursorContext.Provider>
  );
}

export function useCursor() {
  const ctx = useContext(CursorContext);
  if (!ctx) {
    return {
      cursorLabel: '',
      cursorActive: false,
      setCursor: () => {},
      clearCursor: () => {},
    };
  }
  return ctx;
}
