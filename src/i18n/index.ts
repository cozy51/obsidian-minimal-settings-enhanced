import { getLanguage } from 'obsidian';
import { ja } from './ja';

export type Locale = 'en' | 'ja';
export type LanguageSetting = 'auto' | Locale;

// English needs no catalog: the key is the English text.
const catalogs: Record<Locale, Partial<Record<string, string>>> = { en: {}, ja };

let locale: Locale = 'en';

export function resolveLocale(setting: unknown, obsidianLanguage: string): Locale {
  if (setting === 'en' || setting === 'ja') return setting;
  return /^ja\b/i.test(obsidianLanguage) ? 'ja' : 'en';
}

export function setLanguage(setting: unknown) {
  locale = resolveLocale(setting, getLanguage());
}

/** Translate English source text; untranslated text falls back to English. */
export function t(source: string, params: Record<string, string | number> = {}): string {
  const text = catalogs[locale][source] ?? source;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => name in params ? String(params[name]) : match);
}
