import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import english from './en.json';

const KEY = 'itstep.language.v1';
const uk = { language: 'uk', locale: 'uk-UA', tr: (text) => text };
const en = {
  language: 'en',
  locale: 'en-GB',
  tr: (text) => Object.prototype.hasOwnProperty.call(english, text) ? english[text] : text,
};
const LanguageContext = createContext(uk);

export function useLanguage() {
  return useContext(LanguageContext);
}

export default function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(null);
  const writes = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(KEY)
      .catch(() => null)
      .then((saved) => {
        if (active) setLanguage(saved === 'en' ? 'en' : 'uk');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (language && Platform.OS === 'web' && typeof document !== 'undefined') {
      document.documentElement.lang = language;
    }
  }, [language]);

  if (!language) return null;
  const toggleLanguage = () => {
    const next = language === 'uk' ? 'en' : 'uk';
    setLanguage(next);
    // Serialize rapid changes. A failed write must not prevent a later choice.
    writes.current = writes.current.then(() => AsyncStorage.setItem(KEY, next)).catch(() => {});
  };

  return (
    <LanguageContext.Provider value={{ ...(language === 'en' ? en : uk), toggleLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}
