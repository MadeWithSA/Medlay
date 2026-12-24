import { createContext, useContext, useEffect, useState } from 'react';
import ru from './ru.js';
import uz from './uz.js';
import en from './en.js';
import { store } from '../lib/supabase.js';

export const DICTS = { ru, uz, en };
const Ctx = createContext(null);
export const useLang = () => useContext(Ctx);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => store.get('lang', 'ru'));
  useEffect(() => { store.set('lang', lang); document.documentElement.lang = lang; }, [lang]);
  const t = (k) => DICTS[lang][k] ?? DICTS.ru[k] ?? k;
  const L = (obj, field) => obj?.[`${field}_${lang}`] || obj?.[`${field}_ru`] || '';
  return <Ctx.Provider value={{ lang, setLang, t, L }}>{children}</Ctx.Provider>;
}
