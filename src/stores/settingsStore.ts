import { create } from 'zustand';

export type Lang = 'uz' | 'uzc' | 'en' | 'ru';
export type Orthography = 'classic' | 'new';
export type Theme = 'light' | 'dark';

interface Settings {
  lang: Lang;
  orthography: Orthography;
  theme: Theme;
  setLang: (l: Lang) => void;
  setOrthography: (o: Orthography) => void;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
}

const KEY = 'ilmhub-circuits:settings';

function read(): Partial<Pick<Settings, 'lang' | 'orthography' | 'theme'>> {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (!raw) return {};
    const v = JSON.parse(raw) as Record<string, unknown>;
    return {
      lang: ['uz', 'uzc', 'en', 'ru'].includes(v.lang as string) ? (v.lang as Lang) : undefined,
      theme: v.theme === 'dark' || v.theme === 'light' ? v.theme : undefined,
    };
  } catch {
    return {};
  }
}

function persist(s: Pick<Settings, 'lang' | 'orthography' | 'theme'>) {
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify({ lang: s.lang, orthography: s.orthography, theme: s.theme }));
  } catch {
    /* storage unavailable (private mode) — settings stay in memory */
  }
}

function systemTheme(): Theme {
  try {
    return globalThis.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

const initial = read();

export const useSettings = create<Settings>()((set, get) => ({
  lang: initial.lang ?? 'uz',
  // The app always uses the new (2026) Uzbek Latin alphabet; there is no picker.
  orthography: 'new',
  theme: initial.theme ?? systemTheme(),
  setLang: (lang) => {
    set({ lang });
    persist(get());
  },
  setOrthography: (orthography) => {
    set({ orthography });
    persist(get());
  },
  setTheme: (theme) => {
    set({ theme });
    persist(get());
  },
  toggleTheme: () => {
    set({ theme: get().theme === 'dark' ? 'light' : 'dark' });
    persist(get());
  },
}));
