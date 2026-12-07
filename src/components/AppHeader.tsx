import { useT } from '../i18n';
import { navigate, type Route } from '../hooks/useHashRoute';
import { Wordmark } from './Logo';
import { LanguageMenu, ThemeToggle } from './SettingsControls';
import { cx } from './ui';

export function AppHeader({ route }: { route: Route }) {
  const t = useT();
  const links: { path: string; key: string; name: Route['name'] }[] = [
    { path: '/', key: 'nav.dashboard', name: 'dashboard' },
    { path: '/templates', key: 'nav.templates', name: 'templates' },
    { path: '/library', key: 'nav.library', name: 'library' },
  ];
  return (
    <header className="sticky top-0 z-30 bg-navy text-white shadow-[0_1px_0_rgba(255,255,255,.06)]">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-3 sm:px-6">
        <a href="#/" className="focus-ring rounded-lg" aria-label="IlmHub Circuits">
          <Wordmark />
        </a>
        <nav className="ml-2 hidden items-center gap-1 md:flex" aria-label="main">
          {links.map((l) => (
            <a
              key={l.path}
              href={`#${l.path}`}
              className={cx('rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors focus-ring', route.name === l.name ? 'bg-white/12 text-white' : 'text-white/75 hover:bg-white/8 hover:text-white')}
            >
              {t(l.key)}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <LanguageMenu />
          <ThemeToggle />
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 pb-2 md:hidden thin-scroll" aria-label="main mobile">
        {links.map((l) => (
          <button
            key={l.path}
            type="button"
            onClick={() => navigate(l.path)}
            className={cx('shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold', route.name === l.name ? 'bg-accent text-navy' : 'bg-white/10 text-white/85')}
          >
            {t(l.key)}
          </button>
        ))}
      </nav>
    </header>
  );
}

export function AppFooter() {
  const t = useT();
  return (
    <footer className="border-t border-line bg-panel">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-6 py-5 text-sm text-muted sm:flex-row">
        <span className="font-semibold text-fg">{t('app.slogan')}</span>
        <span>© IlmHub Circuits</span>
      </div>
    </footer>
  );
}
