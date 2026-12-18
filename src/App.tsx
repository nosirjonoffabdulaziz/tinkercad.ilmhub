import { useEffect } from 'react';
import { useHashRoute } from './hooks/useHashRoute';
import { useSettings } from './stores/settingsStore';
import { htmlLang, useT } from './i18n';
import { AppFooter, AppHeader } from './components/AppHeader';
import { Toasts } from './components/ui';
import { TooltipLayer } from './components/TooltipLayer';
import { GlobalSvgDefs } from './library/CompThumb';
import { Dashboard } from './pages/Dashboard';
import { Templates } from './pages/Templates';
import { LibraryPage } from './pages/LibraryPage';
import { Editor } from './pages/Editor';

export function App() {
  const route = useHashRoute();
  const theme = useSettings((s) => s.theme);
  const lang = useSettings((s) => s.lang);
  const t = useT();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#081426' : '#071B3D');
  }, [theme]);
  useEffect(() => {
    document.documentElement.lang = htmlLang(lang);
  }, [lang]);

  return (
    <>
      <GlobalSvgDefs />
      {route.name === 'editor' ? (
        <Editor id={route.id} />
      ) : (
        <div className="flex min-h-dvh flex-col">
          <AppHeader route={route} />
          {route.name === 'dashboard' && <Dashboard />}
          {route.name === 'templates' && <Templates />}
          {route.name === 'library' && <LibraryPage />}
          {route.name === 'notFound' && (
            <main className="flex flex-1 items-center justify-center p-10 text-lg font-semibold">
              {t('notFound')} ·{' '}
              <a className="ml-2 text-brand underline" href="#/">
                {t('nav.dashboard')}
              </a>
            </main>
          )}
          <AppFooter />
        </div>
      )}
      <Toasts />
      <TooltipLayer />
    </>
  );
}
