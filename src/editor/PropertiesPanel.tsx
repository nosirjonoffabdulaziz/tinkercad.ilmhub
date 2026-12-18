import { useEffect, useMemo, useState } from 'react';
import type { ComponentInstance, PropDef, Rotation } from '../types';
import { useEditor, useEditorExcept } from '../stores/editorStore';
import { tLabel, useT } from '../i18n';
import { getDef } from '../library/registry';
import { resolvePins } from '../utils/geometry';
import { buildNetlist, findWorldPin, pinKey } from '../wiring/netlist';
import { formatOhms } from '../utils/format';
import { Button, Field, cx, inputCls } from '../components/ui';
import { ColorSwatches } from './Toolbar';
import { ChevronDown, Copy, Info, RotateCcw, RotateCw, Trash2, TriangleAlert } from '../components/icons';

export function PropControl({ def, value, onChange }: { def: PropDef; value: unknown; onChange: (v: string | number | boolean) => void }) {
  const t = useT();
  const [draft, setDraft] = useState(String(value ?? ''));
  useEffect(() => setDraft(String(value ?? '')), [value]);
  if (def.type === 'select')
    return (
      <select className={inputCls} value={String(value)} onChange={(e) => onChange(e.target.value)} aria-label={t(def.label)} data-testid={`prop-${def.key}`}>
        {def.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {tLabel(t, o.label)}
          </option>
        ))}
      </select>
    );
  if (def.type === 'number') {
    const presets = def.key === 'resistance' ? [100, 220, 330, 1000, 4700, 10000, 100000] : [];
    return (
      <div>
        <div className="flex items-center gap-2">
          <input
            type="number"
            className={inputCls}
            value={draft}
            min={def.min}
            max={def.max}
            step={def.step}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              const n = Number(draft);
              if (Number.isFinite(n) && n > 0) onChange(n);
              else setDraft(String(value));
            }}
            onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
            aria-label={t(def.label)}
            data-testid={`prop-${def.key}`}
          />
          <span className="whitespace-nowrap text-sm text-muted">{typeof value === 'number' ? formatOhms(value) : def.unit}</span>
        </div>
        {presets.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {presets.map((p) => (
              <button key={p} type="button" onClick={() => onChange(p)} className={cx('rounded-md px-1.5 py-0.5 text-[11px] font-semibold ring-1', value === p ? 'bg-brand text-white ring-brand' : 'ring-line hover:bg-hover')}>
                {formatOhms(p).replace(' ', '')}
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }
  return (
    <input
      className={inputCls}
      value={draft}
      maxLength={def.maxLength}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => onChange(draft)}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
      aria-label={t(def.label)}
      data-testid={`prop-${def.key}`}
    />
  );
}

function ComponentProps({ inst }: { inst: ComponentInstance }) {
  const t = useT();
  const st = useEditorExcept('view');
  const def = getDef(inst.type);
  const [name, setName] = useState(inst.name);
  const [showPins, setShowPins] = useState(false);
  useEffect(() => setName(inst.name), [inst.name]);
  const data = st.project!;
  const nl = useMemo(() => (showPins ? buildNetlist(data) : null), [showPins, data]);
  if (!def) return null;
  const pins = resolvePins(def, inst.props);
  return (
    <div className="space-y-3">
      <div>
        <div className="text-[15px] font-bold leading-tight">{t(`comp.${def.i18n}.name`)}</div>
        <p className="mt-0.5 text-xs text-muted">{t(`comp.${def.i18n}.desc`)}</p>
      </div>
      <Field label={t('props.name')}>
        <input
          className={inputCls}
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => name.trim() && name !== inst.name && st.setComponentName(inst.id, name.trim())}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
          data-testid="prop-name"
        />
      </Field>
      {(def.props ?? []).filter((p) => !p.hidden).map((p) => (
        <Field key={p.key} label={t(p.label)}>
          <PropControl def={p} value={inst.props[p.key]} onChange={(v) => st.setComponentProps(inst.id, { [p.key]: v })} />
        </Field>
      ))}
      <Field label={t('props.rotation')}>
        <div className="flex items-center gap-1.5">
          <select className={inputCls} value={inst.rot} onChange={(e) => st.setComponentRotation(inst.id, Number(e.target.value) as Rotation)} data-testid="prop-rotation">
            {[0, 90, 180, 270].map((r) => (
              <option key={r} value={r}>
                {r}°
              </option>
            ))}
          </select>
          <Button className="h-9 w-9 shrink-0 !px-0" title={t('tool.rotateLeft')} onClick={() => st.rotateSelection(-1)}>
            <RotateCcw size={16} />
          </Button>
          <Button className="h-9 w-9 shrink-0 !px-0" title={t('tool.rotateRight')} onClick={() => st.rotateSelection(1)}>
            <RotateCw size={16} />
          </Button>
        </div>
      </Field>
      <div className="rounded-lg bg-panel2 px-2.5 py-2 text-xs ring-1 ring-line">
        <div className="font-semibold text-muted">{t('props.variant')}</div>
        <div className="mt-0.5">{def.variant}</div>
      </div>
      {!def.pinOrderVerified && (
        <p className="flex gap-2 rounded-lg bg-[#fff4d6] px-2.5 py-2 text-xs text-[#7a5300] dark:bg-[#3a2c06] dark:text-[#ffd666]">
          <TriangleAlert size={15} className="mt-0.5 shrink-0" /> {t('props.unverified')}
        </p>
      )}
      {def.accessory ? (
        <p className="text-xs text-muted">{t('props.accessory')}</p>
      ) : (
        !def.isBreadboard && (
          <div>
            <button type="button" onClick={() => setShowPins(!showPins)} className="flex w-full items-center justify-between rounded-lg px-1 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted hover:text-fg">
              {t('props.pins')} ({pins.length})
              <ChevronDown size={14} className={cx('transition-transform', showPins && 'rotate-180')} />
            </button>
            {showPins && nl && (
              <ul className="mt-1 max-h-56 space-y-0.5 overflow-auto rounded-lg ring-1 ring-line thin-scroll" data-testid="pin-list">
                {pins.map((p) => {
                  const on = nl.connected.has(pinKey(inst.id, p.id));
                  return (
                    <li key={p.id} className="flex items-center gap-2 px-2 py-1 text-xs">
                      <span className={cx('h-2 w-2 shrink-0 rounded-full', on ? 'bg-[#22c55e]' : 'bg-line')} title={on ? t('pin.connected') : t('pin.notConnected')} />
                      <span className="font-mono font-semibold">{p.label}</span>
                      <span className="ml-auto truncate text-muted">{t(`role.${p.kind}`)}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )
      )}
      <details className="text-xs text-muted">
        <summary className="cursor-pointer font-semibold">{t('props.source')}</summary>
        <p className="mt-1">{def.source}</p>
      </details>
      <p className="flex gap-1.5 text-[11px] text-muted">
        <Info size={13} className="mt-px shrink-0" />
        {t('props.visualOnly')}
      </p>
      <div className="flex gap-1.5">
        <Button className="flex-1" onClick={() => st.duplicateSelection()}>
          <Copy size={15} /> {t('dash.duplicate')}
        </Button>
        <Button className="flex-1 hover:!text-[#d92d20]" onClick={() => st.deleteSelection()} data-testid="prop-delete">
          <Trash2 size={15} /> {t('common.delete')}
        </Button>
      </div>
    </div>
  );
}

export function PropertiesPanel() {
  const t = useT();
  const st = useEditorExcept('view');
  const p = st.project;
  if (!p) return null;
  const sel = st.selection;
  if (!sel.length) return <p className="p-4 text-sm text-muted">{t('props.none')}</p>;
  if (sel.length > 1)
    return (
      <div className="space-y-3 p-4">
        <p className="text-sm font-semibold">{t('props.multi', { n: sel.length })}</p>
        <div className="flex flex-wrap gap-1.5">
          <Button onClick={() => st.rotateSelection(1)}>
            <RotateCw size={15} /> {t('tool.rotateRight')}
          </Button>
          <Button onClick={() => st.duplicateSelection()}>
            <Copy size={15} /> {t('dash.duplicate')}
          </Button>
          <Button onClick={() => st.deleteSelection()}>
            <Trash2 size={15} /> {t('common.delete')}
          </Button>
        </div>
      </div>
    );
  const item = sel[0];
  if (item.kind === 'comp') {
    const inst = p.components.find((c) => c.id === item.id);
    return inst ? (
      <div className="p-4" data-testid="props-panel">
        <ComponentProps inst={inst} />
      </div>
    ) : null;
  }
  if (item.kind === 'wire') {
    const w = p.wires.find((x) => x.id === item.id);
    if (!w) return null;
    const a = findWorldPin(p, w.from.c, w.from.p);
    const b = findWorldPin(p, w.to.c, w.to.p);
    const nm = (id: string) => p.components.find((c) => c.id === id)?.name ?? id;
    return (
      <div className="space-y-3 p-4" data-testid="wire-props">
        <div className="text-[15px] font-bold">{t(`wire.kind.${w.kind}`)}</div>
        <dl className="grid grid-cols-[70px_1fr] gap-y-1 text-sm">
          <dt className="text-muted">{t('wire.from')}</dt>
          <dd className="font-mono text-[13px] font-semibold">
            {nm(w.from.c)} · {a?.pin.label}
          </dd>
          <dt className="text-muted">{t('wire.to')}</dt>
          <dd className="font-mono text-[13px] font-semibold">
            {nm(w.to.c)} · {b?.pin.label}
          </dd>
        </dl>
        <Field label={t('wire.color')}>
          <ColorSwatches value={w.color} onPick={(c) => c !== 'auto' && st.updateWire(w.id, { color: c })} />
        </Field>
        <Field label={t('wire.kind')}>
          <select className={inputCls} value={w.kind} onChange={(e) => st.updateWire(w.id, { kind: e.target.value as typeof w.kind })}>
            {(['wire', 'mm', 'mf', 'ff'] as const).map((k) => (
              <option key={k} value={k}>
                {t(`wire.kind.${k}`)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('wire.route')}>
          <select className={inputCls} value={w.route} onChange={(e) => st.updateWire(w.id, { route: e.target.value as typeof w.route })} data-testid="wire-route">
            <option value="straight">{t('wire.route.straight')}</option>
            <option value="orthogonal">{t('wire.route.orthogonal')}</option>
          </select>
        </Field>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted">{t('wire.bends', { n: w.points.length })}</span>
          <Button className="h-8" disabled={!w.points.length} onClick={() => st.updateWire(w.id, { points: [] })}>
            {t('wire.clearBends')}
          </Button>
        </div>
        <div className="flex gap-1.5">
          <Button className="flex-1" onClick={() => st.duplicateSelection()}>
            <Copy size={15} /> {t('dash.duplicate')}
          </Button>
          <Button className="flex-1 hover:!text-[#d92d20]" onClick={() => st.deleteSelection()} data-testid="wire-delete">
            <Trash2 size={15} /> {t('common.delete')}
          </Button>
        </div>
      </div>
    );
  }
  const n = p.notes.find((x) => x.id === item.id);
  if (!n) return null;
  return (
    <div className="space-y-3 p-4">
      <Field label={t('props.noteText')}>
        <NoteEditor key={n.id} id={n.id} text={n.text} />
      </Field>
      <Button className="w-full hover:!text-[#d92d20]" onClick={() => st.deleteSelection()}>
        <Trash2 size={15} /> {t('common.delete')}
      </Button>
    </div>
  );
}

function NoteEditor({ id, text }: { id: string; text: string }) {
  const update = useEditor((s) => s.updateNote);
  const [v, setV] = useState(text);
  return (
    <textarea
      autoFocus={!text}
      className={cx(inputCls, 'h-28 py-2 leading-snug')}
      value={v}
      maxLength={2000}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v !== text && update(id, { text: v })}
      data-testid="note-text"
    />
  );
}
