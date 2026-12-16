import { createContext } from "react";
import { en, type TranslationDictionary, type TranslationKey } from "./locales/en";
import { id } from "./locales/id";

export const LOCALE_OPTIONS = [
  { id: "en", shortLabel: "EN", label: "English", nativeLabel: "English" },
  { id: "id", shortLabel: "ID", label: "Indonesian", nativeLabel: "Bahasa Indonesia" },
] as const;

export type LocaleId = (typeof LOCALE_OPTIONS)[number]["id"];

export const LOCALE_DICTIONARIES: Record<LocaleId, TranslationDictionary> = {
  en,
  id,
};

export type TranslateFn = (
  key: TranslationKey,
  params?: Readonly<Record<string, string | number>>,
) => string;

export interface I18nContextValue {
  readonly locale: LocaleId;
  readonly setLocale: (next: LocaleId) => void;
  readonly t: TranslateFn;
}

export function formatTranslation(
  dict: TranslationDictionary,
  key: TranslationKey,
  params?: Readonly<Record<string, string | number>>,
): string {
  let text = dict[key] ?? en[key];
  if (!params) return text;
  for (const [k, v] of Object.entries(params)) {
    text = text.replaceAll(`{${k}}`, String(v));
  }
  return text;
}

export const I18nContext = createContext<I18nContextValue>({
  locale: "en",
  setLocale: () => {},
  t: (key, params) => formatTranslation(en, key, params),
});
