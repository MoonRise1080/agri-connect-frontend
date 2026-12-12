import { useCallback, useEffect, useMemo, useState } from "react";
import { LanguageContext } from "./languageContext";
import { LANGUAGES, translations } from "./translations";

const STORAGE_KEY = "lang";

function savedLang() {
  const value = localStorage.getItem(STORAGE_KEY);
  return LANGUAGES.includes(value) ? value : "en";
}

/** English / Bangla UI text. The choice is remembered in this browser. */
export default function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(savedLang);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next) => {
    if (!LANGUAGES.includes(next)) return;
    localStorage.setItem(STORAGE_KEY, next);
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => setLang(lang === "en" ? "bn" : "en"), [lang, setLang]);

  const t = useCallback(
    (key) => translations[lang]?.[key] ?? translations.en[key] ?? key,
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, toggleLang, t }), [lang, setLang, toggleLang, t]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
