import { memo, useMemo } from 'react';
import type { CircuitData, ComponentInstance, Note, PropValue, SelectionItem, Wire } from '../types';
import { getDef } from '../library/registry';
import { uprightTexts } from '../library/art/upright';
import { svgTransform } from '../utils/geometry';
import { findWorldPin, pointsToRoundedPath, wirePoints } from '../wiring/netlist';
import { WIRE_DARK, WIRE_HEX } from '../wiring/colors';
import { noteHeight, noteLines } from '../utils/exporters';

const renderCache = new Map<string, string>();
function renderArt(type: string, props: Record<string, PropValue>, flip = false): string {
  const key = `${type}|${flip ? 1 : 0}|${JSON.stringify(props)}`;
  const hit = renderCache.get(key);
  if (hit !== undefined) return hit;
  const def = getDef(type);
  const raw = def ? def.render(props) : '';
  const s = flip ? uprightTexts(raw) : raw;
  if (renderCache.size > 400) renderCache.clear();
  renderCache.set(key, s);
  return s;
}

export const ComponentView = memo(function ComponentView({ inst, selected }: { inst: ComponentInstance; selected: boolean }) {
  const def = getDef(inst.type);
  const flip = inst.rot === 180;
  const html = useMemo(() => renderArt(inst.type, inst.props, flip), [inst.type, inst.props, flip]);
  if (!def) return null;
  return (
    <g transform={svgTransform(inst, def)} data-hit="comp" data-id={inst.id}>
      <g dangerouslySetInnerHTML={{ __html: html }} />
      {selected && (
        <g pointerEvents="none">
          <rect x={-3.5} y={-3.5} width={def.w + 7} height={def.h + 7} rx={4} fill="none" stroke="#4aa3f0" strokeOpacity={0.28} strokeWidth={5} vectorEffect="non-scaling-stroke" />
          <rect x={-3.5} y={-3.5} width={def.w + 7} height={def.h + 7} rx={4} fill="none" stroke="#2f8fe5" strokeWidth={1.4} vectorEffect="non-scaling-stroke" />
        </g>
      )}
    </g>
  );
});

export const ComponentsLayer = memo(function ComponentsLayer({ components, selected }: { components: ComponentInstance[]; selected: Set<string> }) {
  return (
    <g>
      {components.map((c) => (
        <ComponentView key={c.id} inst={c} selected={selected.has(c.id)} />
      ))}
    </g>
  );
});

function endCap(x: number, y: number, w: Wire, end: 'from' | 'to') {
  const male = w.kind === 'mm' || (w.kind === 'mf' && end === 'from');
  const female = w.kind === 'ff' || (w.kind === 'mf' && end === 'to');
  if (female) return <rect x={x - 3.2} y={y - 3.2} width={6.4} height={6.4} rx={1} fill="#1b1b1e" stroke={WIRE_HEX[w.color]} strokeWidth={1.2} />;
  if (male) return <circle cx={x} cy={y} r={2.6} fill="#c9ced6" stroke="#1b1b1e" strokeWidth={1.2} />;
  return <circle cx={x} cy={y} r={2.1} fill={WIRE_HEX[w.color]} stroke={WIRE_DARK[w.color]} strokeWidth={0.8} />;
}

const WireView = memo(function WireView({ wire, data, selected }: { wire: Wire; data: CircuitData; selected: boolean }) {
  const a = findWorldPin(data, wire.from.c, wire.from.p);
  const b = findWorldPin(data, wire.to.c, wire.to.p);
  if (!a || !b) return null;
  const pts = wirePoints(a, b, wire.points, wire.route);
  const d = pointsToRoundedPath(pts);
  return (
    <g data-hit="wire" data-id={wire.id}>
      <path d={d} fill="none" stroke="transparent" strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
      {selected && <path d={d} fill="none" stroke="#4aa3f0" strokeOpacity={0.4} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
      <path d={d} fill="none" stroke={WIRE_DARK[wire.color]} strokeWidth={3.9} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={WIRE_HEX[wire.color]} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
      {endCap(a.x, a.y, wire, 'from')}
      {endCap(b.x, b.y, wire, 'to')}
      {selected &&
        wire.points.map((p, i) => (
          <circle key={i} data-hit="bend" data-id={wire.id} data-idx={i} cx={p.x} cy={p.y} r={4.2} fill="#fff" stroke="#0645C8" strokeWidth={1.6} />
        ))}
    </g>
  );
});

/** Wires depend on component positions, so they re-render when components change. */
export const WiresLayer = memo(function WiresLayer({ data, selected }: { data: CircuitData; selected: Set<string> }) {
  return (
    <g>
      {data.wires.map((w) => (
        <WireView key={w.id} wire={w} data={data} selected={selected.has(w.id)} />
      ))}
    </g>
  );
});

export const NotesLayer = memo(function NotesLayer({ notes, selected }: { notes: Note[]; selected: Set<string> }) {
  return (
    <g>
      {notes.map((n) => {
        const h = noteHeight(n.text, n.w);
        return (
          <g key={n.id} data-hit="note" data-id={n.id}>
            <rect x={n.x + 1.5} y={n.y + 2.5} width={n.w} height={h} rx={4} fill="#000" opacity={0.12} />
            <rect x={n.x} y={n.y} width={n.w} height={h} rx={4} fill="#fff6c7" stroke={selected.has(n.id) ? '#0645C8' : '#e6c74c'} strokeWidth={selected.has(n.id) ? 1.6 : 1} />
            <rect x={n.x} y={n.y} width={n.w} height={5} rx={2} fill="#FFC400" />
            {noteLines(n.text, n.w).map((line, i) => (
              <text key={i} x={n.x + 8} y={n.y + 20 + i * 13} fontSize={10.5} fill="#3d3313" fontFamily="Inter, Arial, sans-serif">
                {line}
              </text>
            ))}
          </g>
        );
      })}
    </g>
  );
});

export function selectionSets(sel: SelectionItem[]) {
  const comps = new Set<string>();
  const wires = new Set<string>();
  const notes = new Set<string>();
  for (const s of sel) (s.kind === 'comp' ? comps : s.kind === 'wire' ? wires : notes).add(s.id);
  return { comps, wires, notes };
}
