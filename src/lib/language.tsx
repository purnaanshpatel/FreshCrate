"use client";

/**
 * The one language setting for the whole app. Chosen in the header; used by
 * crate cards, crate detail and read-aloud. Remembered in this browser.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { LANGS, type Lang } from "./i18n";

const KEY = "freshcrate.lang";

const LanguageContext = createContext<{ lang: Lang; setLang: (l: Lang) => void } | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(KEY);
      // Reading a saved choice after mount is the intended sync with browser storage.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved && LANGS.some((l) => l.id === saved)) setLangState(saved as Lang);
    } catch {
      /* storage blocked: stay in English */
    }
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem(KEY, l);
    } catch {
      /* storage blocked: choice lasts until the page closes */
    }
  }, []);

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside <LanguageProvider>");
  return ctx;
}
