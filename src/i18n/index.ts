import { useCallback } from 'react';
import en from './locales/en.json';
import ru from './locales/ru.json';
import uz from './locales/uz.json';
import uzc from './locales/uz-cyrl.json';
import { stripMarkers, toNewLatin } from './orthography';
import { useSettings, type Lang, type Orthography } from '../stores/settingsStore';

export type TKey = keyof typeof en;
type Dict = Record<string, string>;

const DICTS: Record<string, Dict> = { en, ru, uz, uzc };
const newLatinCache = new Map<string, string>();

export const LANGUAGES: { id: Lang; label: string; short: string }[] = [
  { id: 'uz', label: 'Oʻzbekcha', short: 'UZ' },
  { id: 'uzc', label: 'Ўзбекча', short: 'ЎЗ' },
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'ru', label: 'Русский', short: 'RU' },
];

export function languageLabel(lang: Lang, ortho: Orthography): string {
  if (lang === 'uz' && ortho === 'new') return 'Özbekça';
  return LANGUAGES.find((l) => l.id === lang)?.label ?? lang;
}

function lookup(lang: Lang, ortho: Orthography, key: string): string {
  const dict = DICTS[lang] ?? en;
  const raw = dict[key] ?? (en as Dict)[key] ?? key;
  if (lang === 'uz') {
    if (ortho === 'new') {
      const ck = key;
      const hit = newLatinCache.get(ck);
      if (hit !== undefined) return hit;
      const v = stripMarkers(toNewLatin(raw));
      newLatinCache.set(ck, v);
      return v;
    }
    return stripMarkers(raw);
  }
  return raw;
}

export function translate(lang: Lang, ortho: Orthography, key: TKey | string, vars?: Record<string, string | number>): string {
  let s = lookup(lang, ortho, key);
  if (vars) s = s.replace(/\{\{(\w+)\}\}/g, (_m, k: string) => (vars[k] !== undefined ? String(vars[k]) : ''));
  return s;
}

export function hasKey(key: string): boolean {
  return key in (en as Dict);
}

export type TFn = (key: TKey | string, vars?: Record<string, string | number>) => string;

/** React hook returning a translation function bound to the current language & orthography. */
export function useT(): TFn {
  const lang = useSettings((s) => s.lang);
  const ortho = useSettings((s) => s.orthography);
  return useCallback((key, vars) => translate(lang, ortho, key, vars), [lang, ortho]);
}

/** Translate a label that may be an i18n key or a literal (property option labels). */
export function tLabel(t: TFn, label: string): string {
  return hasKey(label) ? t(label) : label;
}

export function htmlLang(lang: Lang): string {
  return lang === 'uzc' ? 'uz-Cyrl' : lang === 'uz' ? 'uz-Latn' : lang;
}
