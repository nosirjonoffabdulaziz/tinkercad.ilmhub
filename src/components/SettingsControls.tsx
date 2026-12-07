import { useSettings } from '../stores/settingsStore';
import { LANGUAGES, languageLabel, useT } from '../i18n';
import { Check, ChevronDown, Languages, Moon, Sun } from './icons';
import { Dropdown, MenuItem, cx } from './ui';

export function LanguageMenu({ onDark = true, compact = false }: { onDark?: boolean; compact?: boolean }) {
  const t = useT();
  const { lang, orthography, setLang } = useSettings();
  return (
    <Dropdown
      label={t('settings.language')}
      testId="lang-menu"
      trigger={() => (
        <span className={cx('inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold', onDark ? 'text-white hover:bg-white/10' : 'text-fg hover:bg-hover')}>
          <Languages size={17} />
          {!compact && <span className="hidden sm:inline">{languageLabel(lang, orthography)}</span>}
          <ChevronDown size={14} className="opacity-70" />
        </span>
      )}
    >
      {(close) => (
        <div>
          <div className="px-2.5 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-muted">{t('settings.language')}</div>
          {LANGUAGES.map((l) => (
            <MenuItem
              key={l.id}
              testId={`lang-${l.id}`}
              active={lang === l.id}
              icon={lang === l.id ? <Check size={15} /> : <span className="inline-block w-[15px] text-[10px] font-bold">{l.short}</span>}
              onClick={() => {
                setLang(l.id);
                close();
              }}
            >
              {languageLabel(l.id, orthography)}
            </MenuItem>
          ))}
        </div>
      )}
    </Dropdown>
  );
}

export function ThemeToggle({ onDark = true }: { onDark?: boolean }) {
  const t = useT();
  const { theme, toggleTheme } = useSettings();
  const dark = theme === 'dark';
  return (
    <button
      type="button"
      role="switch"
      aria-checked={dark}
      onClick={() => {
        const root = document.documentElement;
        root.classList.add('theme-anim');
        toggleTheme();
        window.setTimeout(() => root.classList.remove('theme-anim'), 450);
      }}
      aria-label={t('tool.theme')}
      data-tip={dark ? t('theme.light') : t('theme.dark')}
      data-testid="theme-toggle"
      className={cx('tip relative inline-flex h-8 w-[58px] shrink-0 items-center rounded-full p-[3px] transition-colors focus-ring', onDark ? (dark ? 'bg-white/15' : 'bg-white/12') : dark ? 'bg-hover' : 'bg-panel2 ring-1 ring-line')}
    >
      <Sun size={14} className={cx('absolute left-[9px] transition-opacity', dark ? 'text-white/50 opacity-100' : 'opacity-0')} />
      <Moon size={14} className={cx('absolute right-[9px] transition-opacity', dark ? 'opacity-0' : 'text-white/60 opacity-100')} />
      <span
        className={cx(
          'relative z-10 inline-flex h-[26px] w-[26px] items-center justify-center rounded-full shadow-md transition-transform duration-300 ease-out',
          dark ? 'translate-x-[26px] bg-[#13264a] text-accent ring-1 ring-white/20' : 'translate-x-0 bg-accent text-navy',
        )}
      >
        {dark ? <Moon size={14} /> : <Sun size={15} />}
      </span>
    </button>
  );
}
