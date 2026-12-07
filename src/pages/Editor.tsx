import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useEditor } from '../stores/editorStore';
import { getProject } from '../stores/projectsRepo';
import { useT } from '../i18n';
import { useMediaQuery } from '../hooks/useHashRoute';
import { useAutosave, useEditorKeys } from '../hooks/useEditorKeys';
import { Canvas } from '../canvas/Canvas';
import { fitView, canvasSize } from '../canvas/viewport';
import { TopBar } from '../editor/TopBar';
import { Toolbar } from '../editor/Toolbar';
import { PropertiesPanel } from '../editor/PropertiesPanel';
import { ShortcutsDialog, StatusBar, ValidationPanel } from '../editor/Panels';
import { MobileBar } from '../editor/MobileBar';
import { ComponentPanel } from '../library/ComponentPanel';
import { runChecks } from '../validation/checks';
import { Button, cx, toast } from '../components/ui';
import { ArrowLeft, LoaderCircle, X } from '../components/icons';
import { navigate } from '../hooks/useHashRoute';

export function Editor({ id }: { id: string }) {
  const t = useT();
  const [status, setStatus] = useState<'loading' | 'ready' | 'missing'>('loading');
  const [checkOpen, setCheckOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const project = useEditor((s) => s.project);
  const sidebarOpen = useEditor((s) => s.sidebarOpen);
  const selection = useEditor((s) => s.selection);
  const propsOpen = useEditor((s) => s.propsOpen);
  const showProps = propsOpen && selection.length > 0;
  const desktop = useMediaQuery('(min-width: 1024px)');
  const tablet = useMediaQuery('(min-width: 768px)');

  useEffect(() => {
    let alive = true;
    setStatus('loading');
    getProject(id).then((p) => {
      if (!alive) return;
      if (!p) {
        setStatus('missing');
        return;
      }
      useEditor.getState().load(p);
      useEditor.getState().setSidebar(window.matchMedia('(min-width: 1024px)').matches);
      setStatus('ready');
      requestAnimationFrame(() => requestAnimationFrame(() => useEditor.getState().setView(fitView(p, canvasSize.w, canvasSize.h))));
    });
    return () => {
      alive = false;
      useEditor.getState().close();
    };
  }, [id]);

  useEffect(() => {
    if (project) document.title = `${project.name} — IlmHub Circuits`;
    return () => {
      document.title = 'IlmHub Circuits';
    };
  }, [project?.name]); // eslint-disable-line react-hooks/exhaustive-deps

  useAutosave();
  const onHelp = useCallback(() => setHelpOpen(true), []);
  const onSaved = useCallback(() => toast(t('editor.save.saved')), [t]);
  useEditorKeys(onHelp, onSaved);

  const deferred = useDeferredValue(project);
  const findings = useMemo(() => (deferred ? runChecks(deferred) : []), [deferred?.components, deferred?.wires]); // eslint-disable-line react-hooks/exhaustive-deps

  if (status === 'loading')
    return (
      <div className="flex h-dvh items-center justify-center gap-2 text-muted">
        <LoaderCircle className="animate-spin" size={20} /> {t('editor.loading')}
      </div>
    );
  if (status === 'missing')
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-lg font-semibold">{t('editor.notFound')}</p>
        <Button variant="primary" onClick={() => navigate('/')}>
          <ArrowLeft size={16} /> {t('nav.back')}
        </Button>
      </div>
    );

  const mobile = !tablet;
  const sidebarDocked = desktop && sidebarOpen;
  const sidebarOverlay = !desktop && tablet && sidebarOpen;

  const sidebar = (
    <aside className={cx('flex min-h-0 w-[300px] shrink-0 flex-col border-l border-line bg-panel', sidebarOverlay && 'absolute bottom-0 right-0 top-0 z-30 shadow-2xl')} data-testid="sidebar">
      <div className={cx('min-h-0', showProps ? 'flex-[1_1_45%]' : 'flex-1')}>
        <ComponentPanel />
      </div>
      {showProps && (
        <div className="min-h-0 flex-[1_1_55%] overflow-y-auto border-t-4 border-line thin-scroll" data-testid="props-section">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-panel py-1.5 pl-4 pr-2 text-[11px] font-bold uppercase tracking-wide text-muted">
            {t('props.title')}
            <button type="button" onClick={() => useEditor.getState().setPropsOpen(false)} aria-label={t('common.close')} className="rounded-md p-1 text-muted hover:bg-hover hover:text-fg" data-testid="props-close">
              <X size={15} />
            </button>
          </div>
          <PropertiesPanel />
        </div>
      )}
    </aside>
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-bg text-fg">
      <TopBar compact={mobile} />
      {!mobile && <Toolbar onCheck={() => setCheckOpen(true)} onShortcuts={() => setHelpOpen(true)} findings={findings.filter((f) => f.level !== 'info').length} />}
      <div className="relative flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1">
          <Canvas />
        </div>
        {(sidebarDocked || sidebarOverlay) && sidebar}
      </div>
      {!mobile && <StatusBar findings={findings} onCheck={() => setCheckOpen(true)} />}
      {mobile && <MobileBar onCheck={() => setCheckOpen(true)} />}
      <ValidationPanel open={checkOpen} onClose={() => setCheckOpen(false)} findings={findings} />
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
    </div>
  );
}
