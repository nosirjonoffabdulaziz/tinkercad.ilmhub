import { useMemo, useState } from 'react';
import { useT } from '../i18n';
import { CATEGORIES, LIBRARY, type LibraryEntry } from './registry';
import { CompThumb } from './CompThumb';
import { useEditor } from '../stores/editorStore';
import { revealComponent, viewCenterWorld } from '../canvas/viewport';
import { defaultProps, getDef } from './registry';
import { instanceBounds, pivotOf, rectsIntersect, snap } from '../utils/geometry';
import type { Point } from '../types';
import { cx, inputCls } from '../components/ui';
import { ChevronDown, Search } from '../components/icons';

export function addEntry(entry: LibraryEntry) {
  const st = useEditor.getState();
  if (entry.wireKind) {
    st.setWireKind(entry.wireKind);
    st.setTool('wire');
    return;
  }
  if (!entry.type) return;
  revealComponent(st.addComponent(entry.type, freeSpot(entry.type), entry.props));
}

/** Centre of the view, moved along a spiral until the new part does not overlap other parts. */
function freeSpot(type: string): Point {
  const c = viewCenterWorld();
  const def = getDef(type);
  const comps = useEditor.getState().project?.components ?? [];
  if (!def) return c;
  // Small plug-in parts (LED, resistor, button…) may land on a breadboard; boards and modules may not.
  const pins = typeof def.pins === 'function' ? def.pins(defaultProps(def)) : def.pins;
  const insertable = def.w <= 80 && def.h <= 80 && pins.length > 0 && pins.every((p) => p.mate === 'plug');
  const others = comps
    .map((o) => ({ o, d: getDef(o.type) }))
    .filter((x) => x.d && (def.isBreadboard ? x.d.isBreadboard : !x.d.isBreadboard || !insertable))
    .map((x) => instanceBounds(x.o, x.d!));
  const pv = pivotOf(def);
  for (let i = 0; i < 160; i++) {
    const ang = i * 0.9;
    const rad = i === 0 ? 0 : 20 + i * 7;
    const p = { x: c.x + Math.cos(ang) * rad, y: c.y + Math.sin(ang) * rad };
    const box = { x: snap(p.x - pv.x) - 6, y: snap(p.y - pv.y) - 6, w: def.w + 12, h: def.h + 12 };
    if (!others.some((b) => rectsIntersect(b, box))) return p;
  }
  return c;
}

export function ComponentPanel({ onPicked }: { onPicked?: () => void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<string>('all');
  const list = useMemo(() => {
    const qq = q.trim().toLowerCase();
    return LIBRARY.filter((e) => (cat === 'all' || e.category === cat) && (!qq || `${t(`comp.${e.i18n}.name`)} ${e.id} ${e.type ?? ''}`.toLowerCase().includes(qq)));
  }, [q, cat, t]);

  return (
    <div className="flex h-full min-h-0 flex-col" data-testid="component-panel">
      <div className="space-y-2 border-b border-line p-3">
        <label className="relative block">
          <span className="pointer-events-none absolute left-2.5 top-1 text-[10px] font-semibold uppercase tracking-wide text-muted">{t('panel.title')}</span>
          <select
            value={cat}
            onChange={(e) => setCat(e.target.value)}
            aria-label={t('panel.title')}
            className="h-12 w-full appearance-none rounded-lg border border-line bg-panel2 px-2.5 pt-3.5 text-[15px] font-semibold text-fg outline-none focus:border-brand"
            data-testid="category-select"
          >
            <option value="all">{t('panel.all')}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`cat.${c}`)}
              </option>
            ))}
          </select>
          <ChevronDown size={16} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted" />
        </label>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('panel.search')} aria-label={t('panel.search')} className={cx(inputCls, 'pl-8')} data-testid="component-search" />
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2 thin-scroll">
        {!list.length && <p className="p-6 text-center text-sm text-muted">{t('panel.noResults')}</p>}
        <ul className="grid grid-cols-2 gap-1.5">
          {list.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                draggable
                onDragStart={(ev) => {
                  ev.dataTransfer.setData('text/x-ilmhub-entry', e.id);
                  ev.dataTransfer.effectAllowed = 'copy';
                }}
                onClick={() => {
                  addEntry(e);
                  onPicked?.();
                }}
                title={`${t(`comp.${e.i18n}.name`)} — ${t('panel.dragHint')}`}
                data-testid={`lib-${e.id}`}
                className="group relative flex w-full flex-col items-center rounded-xl px-1.5 pb-2 pt-2 text-center transition-colors hover:bg-hover focus-ring"
              >
                <span className="absolute left-1.5 top-1.5 rounded bg-panel2 px-1 text-[9px] font-bold text-muted ring-1 ring-line">{e.kitNo}</span>
                <span className="flex h-[72px] w-full items-center justify-center px-2 pt-3">
                  <CompThumb entry={e} className="max-h-full" />
                </span>
                <span className="mt-1 line-clamp-2 text-[12px] font-medium leading-tight text-fg">{t(`comp.${e.i18n}.name`)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
