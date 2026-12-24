import { createContext, useContext, useEffect, useState } from 'react';

const Ctx = createContext(null);
export const useTheme = () => useContext(Ctx);

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'light');
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('medlay.theme', theme); } catch { /* приватный режим */ }
  }, [theme]);
  return <Ctx.Provider value={{ theme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }}>{children}</Ctx.Provider>;
}

// Акценты текущего «мира» коллекции
export function useWorld(slug) {
  useEffect(() => {
    if (!slug) return undefined;
    document.documentElement.dataset.world = slug;
    return () => { delete document.documentElement.dataset.world; };
  }, [slug]);
}
