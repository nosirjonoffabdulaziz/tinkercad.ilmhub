import type { Finding } from '../validation/checks';
import { useEditor } from '../stores/editorStore';
import { useT } from '../i18n';
import { Button, Modal, cx } from '../components/ui';
import { CircleAlert, CircleCheck, Info, ShieldCheck, TriangleAlert } from '../components/icons';
import { SaveStatus } from './TopBar';
import { getDef } from '../library/registry';
import { instanceBounds } from '../utils/geometry';
import { centerOn } from '../canvas/viewport';

export function StatusBar({ findings, onCheck }: { findings: Finding[]; onCheck: () => void }) {
  const t = useT();
  const comps = useEditor((s) => s.project?.components.length ?? 0);
  const wires = useEditor((s) => s.project?.wires.length ?? 0);
  const zoom = useEditor((s) => s.view.zoom);
  const errors = findings.filter((f) => f.level === 'error').length;
  const warnings = findings.filter((f) => f.level === 'warning').length;
  return (
    <footer className="flex h-8 shrink-0 items-center gap-4 border-t border-line bg-panel px-3 text-xs text-muted" data-testid="status-bar">
      <span data-testid="status-components">{t('status.components', { n: comps })}</span>
      <span data-testid="status-wires">{t('status.wires', { n: wires })}</span>
      <span>
        {t('status.zoom')}: <b className="tabular-nums text-fg">{Math.round(zoom * 100)}%</b>
      </span>
      <button type="button" onClick={onCheck} className="flex items-center gap-1 rounded px-1 hover:text-fg">
        {errors ? <CircleAlert size={13} className="text-[#f04438]" /> : warnings ? <TriangleAlert size={13} className="text-[#f79009]" /> : <CircleCheck size={13} className="text-[#12b76a]" />}
        {t('check.count', { n: findings.length })}
      </button>
      <span className="ml-auto flex items-center gap-1.5 [&_*]:!text-muted">
        {t('status.autosave')}: <SaveStatus testId="status-save" />
      </span>
    </footer>
  );
}

export function ValidationPanel({ open, onClose, findings }: { open: boolean; onClose: () => void; findings: Finding[] }) {
  const t = useT();
  const show = (f: Finding) => {
    const st = useEditor.getState();
    st.setSelection(f.comps.map((id) => ({ kind: 'comp' as const, id })));
    const c = st.project?.components.find((x) => x.id === f.comps[0]);
    const def = c && getDef(c.type);
    if (c && def) {
      const b = instanceBounds(c, def);
      centerOn({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
    }
    onClose();
  };
  return (
    <Modal open={open} onClose={onClose} title={t('check.title')} wide>
      <p className="flex gap-2 rounded-lg bg-panel2 px-3 py-2 text-[13px] text-muted ring-1 ring-line">
        <ShieldCheck size={16} className="mt-0.5 shrink-0 text-brand dark:text-accent" />
        {t('check.disclaimer')}
      </p>
      {!findings.length ? (
        <p className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#12b76a]" data-testid="check-ok">
          <CircleCheck size={18} /> {t('check.ok')}
        </p>
      ) : (
        <ul className="mt-3 space-y-1.5" data-testid="check-list">
          {findings.map((f, i) => (
            <li key={i} className="flex items-start gap-2.5 rounded-lg border border-line px-3 py-2">
              {f.level === 'error' ? <CircleAlert size={17} className="mt-0.5 shrink-0 text-[#f04438]" /> : f.level === 'warning' ? <TriangleAlert size={17} className="mt-0.5 shrink-0 text-[#f79009]" /> : <Info size={17} className="mt-0.5 shrink-0 text-brand dark:text-accent" />}
              <div className="min-w-0 flex-1">
                <div className={cx('text-[11px] font-bold uppercase tracking-wide', f.level === 'error' ? 'text-[#f04438]' : f.level === 'warning' ? 'text-[#f79009]' : 'text-brand dark:text-accent')}>{t(`check.level.${f.level}`)}</div>
                <div className="text-sm">{t(f.key, f.vars)}</div>
              </div>
              {f.comps.length > 0 && (
                <Button className="h-8 shrink-0" onClick={() => show(f)}>
                  {t('check.show')}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const t = useT();
  const rows: [string, string][] = [
    ['Delete / Backspace', 'sc.delete'],
    ['Ctrl/⌘ + Z', 'sc.undo'],
    ['Ctrl/⌘ + Shift + Z · Ctrl + Y', 'sc.redo'],
    ['Ctrl/⌘ + D', 'sc.duplicate'],
    ['Ctrl/⌘ + S', 'sc.save'],
    ['R · Shift + R', 'sc.rotate'],
    ['F', 'sc.fit'],
    ['W', 'sc.wire'],
    ['V', 'sc.select'],
    ['Esc', 'sc.escape'],
    ['Drag · Space + drag · H', 'sc.pan'],
    ['Shift + drag', 'sc.box'],
    ['Double-click', 'sc.props'],
    ['Wheel · Ctrl + wheel', 'sc.zoom'],
    ['Shift + click', 'sc.multi'],
    ['?', 'sc.help'],
  ];
  return (
    <Modal open={open} onClose={onClose} title={t('shortcuts.title')}>
      <table className="w-full text-sm">
        <tbody>
          {rows.map(([k, l]) => (
            <tr key={l} className="border-b border-line last:border-0">
              <td className="py-1.5 pr-3">
                <kbd className="whitespace-nowrap rounded-md bg-panel2 px-1.5 py-0.5 font-mono text-[12px] ring-1 ring-line">{k}</kbd>
              </td>
              <td className="py-1.5 text-muted">{t(l)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Modal>
  );
}
