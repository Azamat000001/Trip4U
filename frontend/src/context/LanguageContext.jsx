import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { translations } from '../i18n/translations';

const STORAGE_KEY = 'trip4u-lang';
const LanguageContext = createContext(null);

function loadLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return ['ru', 'en', 'ky'].includes(saved) ? saved : 'en';
  } catch {
    return 'en';
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(loadLang);

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const setLang = (next) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Без хранилища язык сбросится при перезагрузке.
    }
  };

  const value = useMemo(() => {
    const dict = translations[lang];
    const t = (key, vars = {}) => {
      let text = dict[key] ?? translations.en[key] ?? key;
      Object.entries(vars).forEach(([name, value]) => {
        text = text.replaceAll(`{${name}}`, String(value));
      });
      return text;
    };
    return { lang, setLang, t };
  }, [lang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
