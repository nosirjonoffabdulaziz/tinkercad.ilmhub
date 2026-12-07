import { useEffect, useRef, useState } from 'react';
import { useEditor } from '../stores/editorStore';
import { useT } from '../i18n';
import { navigate } from '../hooks/useHashRoute';
import { LogoMark } from '../components/Logo';
import { LanguageMenu, ThemeToggle } from '../components/SettingsControls';
import { ArrowLeft, Check, ChevronDown, CircleAlert, Download, FileJson, ImageIcon, LoaderCircle, Printer, Table2, Upload } from '../components/icons';
import { Dropdown, MenuItem } from '../components/ui';
import { exportAs } from './actions';
import { importFromFile } from '../pages/Dashboard';

export function SaveStatus({ testId = 'save-status' }: { testId?: string }) {
  const t = useT();
  const s = useEditor((st) => st.saveState);
  const icon = s === 'saving' ? <LoaderCircle size={14} className="animate-spin" /> : s === 'error' ? <CircleAlert size={14} className="text-[#f87171]" /> : s === 'saved' ? <Check size={14} className="text-[#4ade80]" /> : <span className="h-2 w-2 rounded-full bg-accent" />;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-white/70" data-testid={testId} data-state={s}>
      {icon}
      <span className="hidden sm:inline">{t(`editor.save.${s}`)}</span>
    </span>
  );
}

export function ExportMenu({ dark = true }: { dark?: boolean }) {
  const t = useT();
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <Dropdown
        label={t('export.title')}
        testId="export-menu"
        trigger={() => (
          <span className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold ${dark ? 'bg-accent text-navy hover:brightness-95' : 'bg-brand text-white'}`}>
            <Download size={16} />
            <span className="hidden sm:inline">{t('export.title')}</span>
            <ChevronDown size={14} />
          </span>
        )}
      >
        {(close) => {
          const run = (k: Parameters<typeof exportAs>[0]) => () => {
            close();
            void exportAs(k, t);
          };
          return (
            <div className="w-64">
              <MenuItem icon={<ImageIcon size={16} />} onClick={run('png')} testId="export-png">
                {t('export.png')}
              </MenuItem>
              <MenuItem icon={<ImageIcon size={16} />} onClick={run('svg')} testId="export-svg">
                {t('export.svg')}
              </MenuItem>
              <MenuItem icon={<FileJson size={16} />} onClick={run('json')} testId="export-json">
                {t('export.json')}
              </MenuItem>
              <div className="my-1 h-px bg-line" />
              <MenuItem icon={<Printer size={16} />} onClick={run('bom')} testId="export-bom">
                {t('export.bom')}
              </MenuItem>
              <MenuItem icon={<Printer size={16} />} onClick={run('connections')} testId="export-connections">
                {t('export.connections')}
              </MenuItem>
              <MenuItem icon={<Table2 size={16} />} onClick={run('csv')} testId="export-csv">
                {t('export.csv')}
              </MenuItem>
              <div className="my-1 h-px bg-line" />
              <MenuItem
                icon={<Upload size={16} />}
                onClick={() => {
                  close();
                  fileRef.current?.click();
                }}
                testId="import-json"
              >
                {t('export.import')}
              </MenuItem>
            </div>
          );
        }}
      </Dropdown>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        data-testid="import-input"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          const p = await importFromFile(f, t);
          if (p) navigate(`/editor/${p.id}`);
        }}
      />
    </>
  );
}

export function TopBar({ compact }: { compact: boolean }) {
  const t = useT();
  const name = useEditor((s) => s.project?.name ?? '');
  const rename = useEditor((s) => s.renameProject);
  const [draft, setDraft] = useState(name);
  useEffect(() => setDraft(name), [name]);
  return (
    <header className="flex h-14 shrink-0 items-center gap-2 bg-navy px-2 text-white sm:px-3">
      <button type="button" onClick={() => navigate('/')} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-white/8 focus-ring" aria-label={t('nav.back')} data-tip={t('nav.back')}>
        <ArrowLeft size={18} className="text-white/70" />
        <LogoMark size={28} />
        {!compact && (
          <span className="hidden leading-none lg:block">
            <span className="block text-[14px] font-bold">IlmHub</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.14em] text-accent">Circuits</span>
          </span>
        )}
      </button>
      <span className="mx-1 hidden h-6 w-px bg-white/15 sm:block" />
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => rename(draft)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') {
            setDraft(name);
            (e.target as HTMLInputElement).blur();
          }
        }}
        aria-label={t('editor.projectName')}
        data-testid="project-name"
        maxLength={80}
        className="min-w-0 max-w-[340px] flex-1 truncate rounded-lg bg-transparent px-2 py-1.5 text-[15px] font-semibold text-white outline-none hover:bg-white/8 focus:bg-white/10 focus:ring-2 focus:ring-accent/60"
      />
      <SaveStatus />
      <div className="ml-auto flex items-center gap-1">
        <LanguageMenu compact={compact} />
        <ThemeToggle />
        <ExportMenu />
      </div>
    </header>
  );
}
