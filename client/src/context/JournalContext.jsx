import { createContext, useCallback, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'vietnam-editorial-journal';
const JournalContext = createContext(null);

export function JournalProvider({ children }) {
  const [savedSlugs, setSavedSlugs] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedSlugs));
    } catch {
      // ignore storage errors
    }
  }, [savedSlugs]);

  const toggleSaved = useCallback((slug) => {
    setSavedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((item) => item !== slug) : [...prev, slug]
    );
  }, []);

  const isSaved = useCallback((slug) => savedSlugs.includes(slug), [savedSlugs]);

  const clearJournal = useCallback(() => {
    setSavedSlugs([]);
  }, []);

  return (
    <JournalContext.Provider
      value={{
        savedSlugs,
        savedCount: savedSlugs.length,
        toggleSaved,
        isSaved,
        clearJournal,
        drawerOpen,
        setDrawerOpen,
      }}
    >
      {children}
    </JournalContext.Provider>
  );
}

export function useJournal() {
  const ctx = useContext(JournalContext);
  if (!ctx) throw new Error('useJournal phải được sử dụng bên trong JournalProvider');
  return ctx;
}
