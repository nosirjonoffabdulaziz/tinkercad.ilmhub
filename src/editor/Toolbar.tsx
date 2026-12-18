import { useEditor, useEditorExcept } from '../stores/editorStore';
import { useT } from '../i18n';
import type { ReactNode } from 'react';
import { Divider, Dropdown, IconButton, cx } from '../components/ui';
import {
  Check,
  ChevronDown,
  Copy,
  Ellipsis,
  Grid3x3,
  Keyboard,
  LocateFixed,
  Magnet,
  Maximize2,
  PanelRightClose,
  PanelRightOpen,
  Redo2,
  RotateCcw,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  StickyNote,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
} from '../components/icons';
import { fitToScreen, resetView, viewCenterWorld, zoomBy } from '../canvas/viewport';
import { WIRE_COLORS, WIRE_HEX } from '../wiring/colors';
import type { WireColor } from '../types';

export function ColorSwatches({ value, onPick, allowAuto }: { value: WireColor | 'auto'; onPick: (c: WireColor | 'auto') => void; allowAuto?: boolean }) {
  const t = useT();
  return (
    <div className="flex flex-wrap gap-1.5">
      {allowAuto && (
        <button
          type="button"
          onClick={() => onPick('auto')}
          aria-label={t('wire.auto')}
          title={t('wire.auto')}
          className={cx('h-7 rounded-full px-2 text-[11px] font-bold ring-1 focus-ring', value === 'auto' ? 'bg-brand text-white ring-brand' : 'bg-panel2 text-fg ring-line')}
        >
          AUTO
        </button>
      )}
      {WIRE_COLORS.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onPick(c)}
          aria-label={t(`color.${c}`)}
          title={t(`color.${c}`)}
          data-testid={`swatch-${c}`}
          className={cx('h-7 w-7 rounded-full ring-1 ring-black/15 focus-ring', value === c && 'outline-2 outline-offset-2 outline-brand dark:outline-accent')}
          style={{ background: WIRE_HEX[c] }}
        />
      ))}
    </div>
  );
}

/** Tinkercad-style wire colour menu: swatch + name list. Recolours selected wires and sets the default. */
export function WireColorMenu() {
  const t = useT();
  const wireColor = useEditor((s) => s.wireColor);
  const setWireColor = useEditor((s) => s.setWireColor);
  const selection = useEditor((s) => s.selection);
  const wires = useEditor((s) => s.project?.wires);
  const selWires = selection.filter((x) => x.kind === 'wire').map((x) => wires?.find((w) => w.id === x.id)).filter(Boolean);
  const shown: WireColor | 'auto' = selWires.length === 1 ? selWires[0]!.color : wireColor;
  const pick = (c: WireColor | 'auto') => {
    setWireColor(c);
    if (c !== 'auto' && selWires.length) {
      const ids = new Set(selWires.map((w) => w!.id));
      useEditor.getState().commit((d) => ({ ...d, wires: d.wires.map((w) => (ids.has(w.id) ? { ...w, color: c } : w)) }));
    }
  };
  return (
    <Dropdown
      label={t('wire.color')}
      align="left"
      testId="wire-color"
      trigger={(open) => (
        <span className={cx('tip inline-flex h-9 items-center gap-1.5 rounded-lg border px-2 transition-colors', open ? 'border-brand bg-hover' : 'border-line hover:bg-hover')} data-tip={t('wire.color')}>
          <span
            className="h-5 w-5 rounded-[5px] ring-1 ring-black/25 dark:ring-white/30"
            style={{ background: shown === 'auto' ? 'linear-gradient(135deg,#e5262b 0 50%,#33363b 50% 100%)' : WIRE_HEX[shown] }}
          />
          <ChevronDown size={14} className="text-muted" />
        </span>
      )}
    >
      {(close) => (
        <div className="w-52" data-testid="wire-color-menu">
          <div className="px-2.5 pb-1.5 pt-1 text-[11px] font-bold uppercase tracking-wide text-muted">{t('wire.color')}</div>
          <button
            type="button"
            role="menuitemradio"
            aria-checked={shown === 'auto'}
            onClick={() => {
              pick('auto');
              close();
            }}
            className={cx('flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-hover', shown === 'auto' && 'font-bold text-brand dark:text-accent')}
          >
            <span className="h-6 w-6 rounded-md ring-1 ring-black/20 dark:ring-white/25" style={{ background: 'linear-gradient(135deg,#e5262b 0 50%,#33363b 50% 100%)' }} />
            {t('wire.auto')}
          </button>
          <div className="my-1 h-px bg-line" />
          {WIRE_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              role="menuitemradio"
              aria-checked={shown === c}
              data-testid={`color-${c}`}
              onClick={() => {
                pick(c);
                close();
              }}
              className={cx('flex w-full items-center gap-3 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-hover', shown === c && 'font-bold text-brand dark:text-accent')}
            >
              <span className="h-6 w-6 rounded-md ring-1 ring-black/20 dark:ring-white/25" style={{ background: WIRE_HEX[c] }} />
              <span className="flex-1">{t(`color.${c}`)}</span>
              {shown === c && <Check size={15} />}
            </button>
          ))}
        </div>
      )}
    </Dropdown>
  );
}

/** Wire style: routing and jumper type. */
export function WireStyleMenu() {
  const t = useT();
  const { route, setRoute, wireKind, setWireKind } = useEditorExcept('view', 'project', 'revision', 'saveState', 'past', 'future', 'selection');
  return (
    <Dropdown
      label={t('wire.kind')}
      align="left"
      testId="wire-style"
      trigger={(open) => (
        <span className={cx('tip inline-flex h-9 items-center gap-1.5 rounded-lg border px-2 transition-colors', open ? 'border-brand bg-hover' : 'border-line hover:bg-hover')} data-tip={t('wire.kind')}>
          <svg width="22" height="14" viewBox="0 0 22 14" aria-hidden>
            {route === 'orthogonal' ? <path d="M2 11 H11 V3 H20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M2 11 L20 3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />}
          </svg>
          <ChevronDown size={14} className="text-muted" />
        </span>
      )}
    >
      {(close) => (
        <div className="w-60 space-y-2 p-1.5">
          <div>
            <div className="px-1 pb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">{t('wire.route')}</div>
            <div className="flex gap-1">
              {(['straight', 'orthogonal'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRoute(r);
                    close();
                  }}
                  className={cx('flex-1 rounded-lg px-2 py-1.5 text-sm font-semibold ring-1', route === r ? 'bg-brand text-white ring-brand' : 'ring-line hover:bg-hover')}
                >
                  {t(`wire.route.${r}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="px-1 pb-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">{t('wire.kind')}</div>
            <div className="grid grid-cols-2 gap-1">
              {(['wire', 'mm', 'mf', 'ff'] as const).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => {
                    setWireKind(k);
                    close();
                  }}
                  className={cx('rounded-lg px-2 py-1.5 text-[13px] font-semibold ring-1', wireKind === k ? 'bg-brand text-white ring-brand' : 'ring-line hover:bg-hover')}
                >
                  {t(`wire.kind.${k}`)}
                </button>
              ))}
            </div>
          </div>
          <p className="px-1 text-xs text-muted">{t('wire.hint')}</p>
        </div>
      )}
    </Dropdown>
  );
}

function ZoomLabel() {
  const zoom = useEditor((s) => s.view.zoom);
  return (
    <span className="w-12 text-center text-xs font-semibold tabular-nums text-muted" data-testid="zoom-label">
      {Math.round(zoom * 100)}%
    </span>
  );
}

function MenuItem({ icon, label, onClick, active, disabled, testId }: { icon: ReactNode; label: string; onClick: () => void; active?: boolean; disabled?: boolean; testId?: string }) {
  return (
    <button
      type="button"
      role="menuitemcheckbox"
      aria-checked={active}
      disabled={disabled}
      onClick={onClick}
      data-testid={testId}
      className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-hover disabled:pointer-events-none disabled:opacity-40"
    >
      <span className="text-muted">{icon}</span>
      <span className="flex-1">{label}</span>
      {active && <Check size={15} className="text-brand dark:text-accent" />}
    </button>
  );
}

export function Toolbar({ onCheck, onShortcuts, findings }: { onCheck: () => void; onShortcuts: () => void; findings: number }) {
  const t = useT();
  const st = useEditorExcept('view', 'project', 'revision', 'saveState');
  const hasSel = st.selection.length > 0;
  const hasComp = st.selection.some((s) => s.kind === 'comp');
  return (
    <div className="flex h-12 shrink-0 items-center gap-0.5 border-b border-line bg-panel px-2" role="toolbar" aria-label="Editor tools">
      <IconButton label={t('tool.duplicate')} disabled={!hasSel} onClick={() => st.duplicateSelection()} testId="tool-dup">
        <Copy size={18} />
      </IconButton>
      <IconButton label={t('tool.delete')} disabled={!hasSel} onClick={() => st.deleteSelection()} testId="tool-delete">
        <Trash2 size={18} />
      </IconButton>
      <Divider />
      <IconButton label={t('tool.undo')} disabled={!st.past.length} onClick={() => st.undo()} testId="tool-undo">
        <Undo2 size={18} />
      </IconButton>
      <IconButton label={t('tool.redo')} disabled={!st.future.length} onClick={() => st.redo()} testId="tool-redo">
        <Redo2 size={18} />
      </IconButton>
      <Divider />
      <IconButton label={t('tool.note')} onClick={() => st.addNote(viewCenterWorld())} testId="tool-note">
        <StickyNote size={18} />
      </IconButton>
      <Divider />
      <WireColorMenu />
      <WireStyleMenu />
      <Divider />
      <IconButton label={t('tool.rotateRight')} disabled={!hasComp} onClick={() => st.rotateSelection(1)} testId="tool-rotr">
        <RotateCw size={18} />
      </IconButton>
      <div className="ml-auto flex items-center gap-0.5 pl-2">
        <IconButton label={t('tool.check')} onClick={onCheck} testId="tool-check">
          <span className="relative">
            <ShieldCheck size={18} />
            {findings > 0 && <span className="absolute -right-2 -top-1.5 min-w-4 rounded-full bg-[#f04438] px-1 text-[10px] font-bold leading-4 text-white">{findings}</span>}
          </span>
        </IconButton>
        <Divider />
        <IconButton label={t('tool.zoomOut')} onClick={() => zoomBy(1 / 1.25)} testId="zoom-out">
          <ZoomOut size={18} />
        </IconButton>
        <ZoomLabel />
        <IconButton label={t('tool.zoomIn')} onClick={() => zoomBy(1.25)} testId="zoom-in">
          <ZoomIn size={18} />
        </IconButton>
        <IconButton label={t('tool.fit')} onClick={fitToScreen} testId="zoom-fit">
          <Maximize2 size={18} />
        </IconButton>
        <Divider />
        <Dropdown
          label={t('tool.more')}
          testId="tool-more"
          trigger={(open) => (
            <span className={cx('inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors', open ? 'bg-hover' : 'hover:bg-hover')} data-tip={t('tool.more')}>
              <Ellipsis size={18} />
            </span>
          )}
        >
          {(close) => (
            <div className="w-60" data-testid="tool-more-menu">
              <MenuItem icon={<RotateCcw size={16} />} label={t('tool.rotateLeft')} disabled={!hasComp} onClick={() => (st.rotateSelection(-1), close())} />
              <MenuItem icon={<SlidersHorizontal size={16} />} label={t('props.title')} active={st.propsOpen && hasSel} disabled={!hasSel} onClick={() => (st.setPropsOpen(!st.propsOpen), close())} testId="tool-props" />
              <div className="my-1 h-px bg-line" />
              <MenuItem icon={<Grid3x3 size={16} />} label={t('tool.grid')} active={st.showGrid} onClick={() => (st.toggleGrid(), close())} testId="tool-grid" />
              <MenuItem icon={<Magnet size={16} />} label={t('tool.snap')} active={st.snapGrid} onClick={() => (st.toggleSnap(), close())} />
              <MenuItem icon={<LocateFixed size={16} />} label={t('tool.reset')} onClick={() => (resetView(), close())} />
              <div className="my-1 h-px bg-line" />
              <MenuItem icon={<Keyboard size={16} />} label={t('tool.shortcuts')} onClick={() => (onShortcuts(), close())} />
            </div>
          )}
        </Dropdown>
        <IconButton label={st.sidebarOpen ? t('panel.collapse') : t('panel.expand')} onClick={() => st.setSidebar(!st.sidebarOpen)} tipSide="left" testId="toggle-sidebar">
          {st.sidebarOpen ? <PanelRightClose size={18} /> : <PanelRightOpen size={18} />}
        </IconButton>
      </div>
    </div>
  );
}
