"use client";

import {
  createContext,
  Fragment,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { STORAGE_KEYS } from "@/lib/constants";
import { translate, type Language, type Translate } from "@/lib/i18n";

interface LanguageContextValue {
  language: Language;
  /** For dates, with the same digits in both languages. */
  locale: "en-IN" | "hi-IN-u-nu-latn";
  setLanguage: (language: Language) => void;
  /** Translates English interface text; text with no translation stays English. */
  t: Translate;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

const CHANGED = "frevopharma:language";
// Used when the browser refuses storage, so the switch still works this visit.
let fallback: Language = "en";

function readLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEYS.language);
    if (stored === "en" || stored === "hi") return stored;
  } catch {
    // Fall through.
  }
  return fallback;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(CHANGED, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function setLanguage(language: Language) {
  fallback = language;
  try {
    window.localStorage.setItem(STORAGE_KEYS.language, language);
  } catch {
    // The choice still applies for this visit.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** One language choice for every page, remembered in the browser. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const language = useSyncExternalStore<Language>(
    subscribe,
    readLanguage,
    () => "en",
  );

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback<Translate>(
    (text, values) => translate(language, text, values),
    [language],
  );
  const value = useMemo(
    () => ({
      language,
      locale: language === "hi" ? ("hi-IN-u-nu-latn" as const) : ("en-IN" as const),
      setLanguage,
      t,
    }),
    [language, t],
  );

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside a LanguageProvider.");
  }
  return context;
}

/**
 * Translated text for server components, and for sentences with a link or bold
 * part inside: a <T> with the bold part or link passed in `values`.
 */
export function T({
  children,
  values = {},
}: {
  children: string;
  values?: Record<string, ReactNode>;
}) {
  const { t } = useLanguage();
  return t(children)
    .split(/(\{\w+\})/)
    .map((part, index) => (
      <Fragment key={index}>
        {/^\{\w+\}$/.test(part) ? values[part.slice(1, -1)] : part}
      </Fragment>
    ));
}
