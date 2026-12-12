import { createContext, useContext } from "react";

export const LanguageContext = createContext(null);

/**
 * `{ lang, setLang, toggleLang, t }`. `t("nav.home")` returns the text in the
 * current language. Must be used inside <LanguageProvider>.
 */
export function useI18n() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useI18n must be used inside <LanguageProvider>");
  }
  return context;
}
