import { useState, type ReactNode } from 'react';
import { useEditorExcept } from '../stores/editorStore';
import { useT } from '../i18n';
import { cx } from '../components/ui';
import { Boxes, Copy, Ellipsis, Grid3x3, Hand, Magnet, Maximize2, MousePointer2, Redo2, RotateCw, ShieldCheck, SlidersHorizontal, Spline, StickyNote, Trash2, Undo2, X, ZoomIn, ZoomOut } from '../components/icons';
import { ComponentPanel } from '../library/ComponentPanel';
import { PropertiesPanel } from './PropertiesPanel';
import { ColorSwatches } from './Toolbar';
import { fitToScreen, viewCenterWorld, zoomBy } from '../canvas/viewport';

function Sheet({ open, onClose, title, children, tall }: { open: boolean; onClose: () => void; title: string; children: ReactNode; tall?: boolean }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-end bg-navy/30" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label={title} className={cx('flex flex-col rounded-t-2xl border-t border-line bg-panel text-fg shadow-2xl', tall ? 'h-[72dvh]' : 'max-h-[72dvh]')}>
        <div className="flex items-center justify-between px-4 pb-1 pt-2">
          <span className="mx-auto h-1 w-10 rounded-full bg-line" />
        </div>
        <div className="flex items-center justify-between border-b border-line px-4 pb-2">
          <h2 className="text-sm font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="×" className="rounded-lg p-1.5 hover:bg-hover">
            <X size={18} />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function BarBtn({ label, onClick, active, disabled, children, testId }: { label: string; onClick: () => void; active?: boolean; disabled?: boolean; children: ReactNode; testId?: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      className={cx('flex min-w-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10.5px] font-semibold disabled:opacity-35', active ? 'bg-brand text-white' : 'text-fg active:bg-hover')}
    >
      {children}
      <span className="max-w-full truncate px-0.5">{label}</span>
    </button>
  );
}

export function MobileBar({ onCheck }: { onCheck: () => void }) {
  const t = useT();
  const st = useEditorExcept('view', 'project', 'revision', 'saveState');
  const [sheet, setSheet] = useState<'parts' | 'edit' | 'more' | null>(null);
  const hasSel = st.selection.length > 0;
  const short = (k: string) => t(k).replace(/\s*\(.*\)\s*/, '');
  return (
    <>
      <nav className="flex shrink-0 items-stretch gap-0.5 border-t border-line bg-panel px-1 pb-[max(env(safe-area-inset-bottom),4px)] pt-1" aria-label={t('mobile.tools')} data-testid="mobile-bar">
        <BarBtn label={t('mobile.parts')} onClick={() => setSheet('parts')} testId="m-parts">
          <Boxes size={20} />
        </BarBtn>
        <BarBtn label={short('tool.select')} active={st.tool === 'select'} onClick={() => st.setTool('select')}>
          <MousePointer2 size={20} />
        </BarBtn>
        <BarBtn label={short('tool.pan')} active={st.tool === 'pan'} onClick={() => st.setTool('pan')}>
          <Hand size={20} />
        </BarBtn>
        <BarBtn label={short('tool.wire')} active={st.tool === 'wire'} onClick={() => st.setTool(st.tool === 'wire' ? 'select' : 'wire')} testId="m-wire">
          <Spline size={20} />
        </BarBtn>
        <BarBtn label={short('tool.undo')} disabled={!st.past.length} onClick={() => st.undo()}>
          <Undo2 size={20} />
        </BarBtn>
        <BarBtn label={t('mobile.edit')} disabled={!hasSel} onClick={() => setSheet('edit')} testId="m-edit">
          <SlidersHorizontal size={20} />
        </BarBtn>
        <BarBtn label={t('tool.more')} onClick={() => setSheet('more')}>
          <Ellipsis size={20} />
        </BarBtn>
      </nav>

      <Sheet open={sheet === 'parts'} onClose={() => setSheet(null)} title={t('panel.title')} tall>
        <p className="px-4 pt-2 text-xs text-muted">{t('mobile.tapHint')}</p>
        <ComponentPanel onPicked={() => setSheet(null)} />
      </Sheet>
      <Sheet open={sheet === 'edit'} onClose={() => setSheet(null)} title={t('props.title')}>
        <PropertiesPanel />
      </Sheet>
      <Sheet open={sheet === 'more'} onClose={() => setSheet(null)} title={t('tool.more')}>
        <div className="grid grid-cols-4 gap-1.5 p-3">
          {(
            [
              ['tool.rotateRight', <RotateCw size={20} key="r" />, () => st.rotateSelection(1), !hasSel],
              ['tool.duplicate', <Copy size={20} key="d" />, () => st.duplicateSelection(), !hasSel],
              ['tool.delete', <Trash2 size={20} key="x" />, () => st.deleteSelection(), !hasSel],
              ['tool.redo', <Redo2 size={20} key="y" />, () => st.redo(), !st.future.length],
              ['tool.note', <StickyNote size={20} key="n" />, () => st.addNote(viewCenterWorld()), false],
              ['tool.zoomIn', <ZoomIn size={20} key="zi" />, () => zoomBy(1.25), false],
              ['tool.zoomOut', <ZoomOut size={20} key="zo" />, () => zoomBy(0.8), false],
              ['tool.fit', <Maximize2 size={20} key="f" />, fitToScreen, false],
              ['tool.grid', <Grid3x3 size={20} key="g" />, st.toggleGrid, false],
              ['tool.snap', <Magnet size={20} key="s" />, st.toggleSnap, false],
              ['tool.check', <ShieldCheck size={20} key="c" />, onCheck, false],
            ] as [string, ReactNode, () => void, boolean][]
          ).map(([k, icon, fn, dis]) => (
            <button
              key={k}
              type="button"
              disabled={dis}
              onClick={() => {
                fn();
                if (k !== 'tool.zoomIn' && k !== 'tool.zoomOut') setSheet(null);
              }}
              className="flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 text-[11px] font-semibold ring-1 ring-line active:bg-hover disabled:opacity-35"
            >
              {icon}
              <span className="line-clamp-2 text-center leading-tight">{short(k)}</span>
            </button>
          ))}
        </div>
        <div className="border-t border-line p-4">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted">{t('wire.color')}</div>
          <ColorSwatches value={st.wireColor} onPick={st.setWireColor} allowAuto />
        </div>
      </Sheet>
    </>
  );
}
