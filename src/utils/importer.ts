import type { ComponentInstance, Note, Point, Project, Rotation, Wire, WireColor, WireKind, WireRoute } from '../types';
import { getDef, pinsOf, sanitizeProps } from '../library/registry';
import { WIRE_COLORS } from '../wiring/colors';
import { SCHEMA, SCHEMA_VERSION, newProject } from './project';
import { uid } from './id';

export class ImportError extends Error {
  constructor(
    public code: 'invalid' | 'unsupported' | 'tooLarge',
    public detail = '',
  ) {
    super(code);
  }
}

export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;
const MAX_ITEMS = 2000;

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 1e6;
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, max) : '');

/**
 * Parses and validates an IlmHub Circuits project file.
 * Unknown components and dangling wires are skipped; nothing in the file is executed
 * (all text is rendered as escaped text, SVG artwork comes only from the built-in library).
 */
export function parseProject(text: string): { project: Project; skipped: number } {
  if (text.length > MAX_IMPORT_BYTES) throw new ImportError('tooLarge');
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError('invalid');
  }
  if (!isObj(raw) || raw.schema !== SCHEMA) throw new ImportError('invalid');
  if (!num(raw.version) || raw.version < 1) throw new ImportError('invalid');
  if (raw.version > SCHEMA_VERSION) throw new ImportError('unsupported', String(raw.version));
  if (!Array.isArray(raw.components) || !Array.isArray(raw.wires ?? []) || !Array.isArray(raw.notes ?? [])) throw new ImportError('invalid');

  let skipped = 0;
  const components: ComponentInstance[] = [];
  const ids = new Set<string>();
  for (const c of (raw.components as unknown[]).slice(0, MAX_ITEMS)) {
    if (!isObj(c) || typeof c.type !== 'string' || !num(c.x) || !num(c.y)) {
      skipped++;
      continue;
    }
    const def = getDef(c.type);
    const id = str(c.id, 64);
    if (!def || !id || ids.has(id)) {
      skipped++;
      continue;
    }
    const rot = ([0, 90, 180, 270] as const).includes(c.rot as Rotation) ? (c.rot as Rotation) : 0;
    ids.add(id);
    components.push({ id, type: def.type, x: c.x, y: c.y, rot, name: str(c.name, 40) || def.type, props: sanitizeProps(def, c.props) });
  }
  const byId = new Map(components.map((c) => [c.id, c]));
  const pinOk = (ref: unknown): ref is { c: string; p: string } => {
    if (!isObj(ref) || typeof ref.c !== 'string' || typeof ref.p !== 'string') return false;
    const comp = byId.get(ref.c);
    return !!comp && pinsOf(comp.type, comp.props).some((p) => p.id === ref.p);
  };
  const wires: Wire[] = [];
  for (const w of ((raw.wires as unknown[]) ?? []).slice(0, MAX_ITEMS)) {
    if (!isObj(w) || !pinOk(w.from) || !pinOk(w.to)) {
      skipped++;
      continue;
    }
    const points: Point[] = Array.isArray(w.points) ? (w.points as unknown[]).filter((p): p is Point => isObj(p) && num(p.x) && num(p.y)).slice(0, 200).map((p) => ({ x: p.x, y: p.y })) : [];
    wires.push({
      id: str(w.id, 64) || uid('w'),
      from: { c: w.from.c, p: w.from.p },
      to: { c: w.to.c, p: w.to.p },
      points,
      color: WIRE_COLORS.includes(w.color as WireColor) ? (w.color as WireColor) : 'green',
      kind: (['wire', 'mm', 'mf', 'ff'] as WireKind[]).includes(w.kind as WireKind) ? (w.kind as WireKind) : 'wire',
      route: (['straight', 'orthogonal'] as WireRoute[]).includes(w.route as WireRoute) ? (w.route as WireRoute) : 'straight',
    });
  }
  const notes: Note[] = [];
  for (const n of ((raw.notes as unknown[]) ?? []).slice(0, MAX_ITEMS)) {
    if (!isObj(n) || !num(n.x) || !num(n.y)) {
      skipped++;
      continue;
    }
    notes.push({ id: str(n.id, 64) || uid('n'), x: n.x, y: n.y, w: num(n.w) ? Math.min(600, Math.max(80, n.w)) : 160, text: str(n.text, 2000) });
  }
  const project = newProject(str(raw.name, 80) || 'Imported circuit', { components, wires, notes });
  return { project, skipped };
}
