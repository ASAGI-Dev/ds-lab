import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  formatTranslation,
  I18nContext,
  LOCALE_DICTIONARIES,
  type LocaleId,
  type TranslateFn,
} from "./context";

const STORAGE_KEY = "ds-lab-locale";

function isLocaleId(value: string | null): value is LocaleId {
  return value === "en" || value === "id";
}

function readInitialLocale(): LocaleId {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLocaleId(saved)) return saved;
  } catch {
    // Ignore storage access issues
  }
  return "en";
}

export function I18nProvider({ children }: { readonly children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleId>(readInitialLocale);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Ignore storage access issues
    }
  }, [locale]);

  const setLocale = useCallback((next: LocaleId) => {
    setLocaleState(next);
  }, []);

  const t: TranslateFn = useCallback(
    (key, params) => formatTranslation(LOCALE_DICTIONARIES[locale], key, params),
    [locale],
  );

  const value = useMemo(
    () => ({ locale, setLocale, t }),
    [locale, setLocale, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
