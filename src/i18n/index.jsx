import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import ru from './ru.js';
import uz from './uz.js';
import en from './en.js';

const DICTS = { RU: ru, UZ: uz, EN: en };
const LanguageContext = createContext(null);

export const useLang = () => useContext(LanguageContext);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try {
      const saved = localStorage.getItem('medlay_lang');
      return saved && DICTS[saved] ? saved : 'RU';
    } catch {
      return 'RU';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('medlay_lang', lang);
    } catch {
      // ignore
    }
    document.documentElement.lang = lang.toLowerCase();
  }, [lang]);

  const value = useMemo(() => {
    const t = DICTS[lang] || ru;
    const pick = (obj, baseKey) => {
      if (!obj) return '';
      const suffix = lang.toLowerCase();
      return obj[`${baseKey}_${suffix}`] || obj[`${baseKey}_ru`] || obj[`${baseKey}_en`] || obj[baseKey] || '';
    };
    return { lang, setLang, t, pick };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
