import type { CircuitData, ComponentInstance, Point, WorldPin, WireRoute } from '../types';
import { getDef } from '../library/registry';
import { localToWorld, resolveInternalNets, resolvePins } from '../utils/geometry';

export const pinKey = (comp: string, pin: string) => `${comp}:${pin}`;

const worldPinCache = new WeakMap<ComponentInstance, WorldPin[]>();

/** World positions of all pins of a component instance (cached per immutable instance). */
export function worldPins(inst: ComponentInstance): WorldPin[] {
  const hit = worldPinCache.get(inst);
  if (hit) return hit;
  const def = getDef(inst.type);
  if (!def) return [];
  const pins = resolvePins(def, inst.props).map((p) => {
    const w = localToWorld(inst, def, p.x, p.y);
    return { key: pinKey(inst.id, p.id), comp: inst.id, pin: p, x: w.x, y: w.y };
  });
  worldPinCache.set(inst, pins);
  return pins;
}

export function findWorldPin(data: CircuitData, comp: string, pin: string): WorldPin | undefined {
  const inst = data.components.find((c) => c.id === comp);
  if (!inst) return undefined;
  return worldPins(inst).find((p) => p.pin.id === pin);
}

class UnionFind {
  private parent = new Map<string, string>();
  find(a: string): string {
    if (!this.parent.has(a)) {
      this.parent.set(a, a);
      return a;
    }
    let r = a;
    while (this.parent.get(r) !== r) r = this.parent.get(r) as string;
    let x = a;
    while (x !== r) {
      const nx = this.parent.get(x) as string;
      this.parent.set(x, r);
      x = nx;
    }
    return r;
  }
  union(a: string, b: string) {
    const ra = this.find(a);
    const rb = this.find(b);
    if (ra !== rb) this.parent.set(ra, rb);
  }
  keys() {
    return [...this.parent.keys()];
  }
}

export interface Mating {
  plug: string;
  socket: string;
}

export interface Netlist {
  /** pin key → net index */
  netOf: Map<string, number>;
  /** net index → pin keys (only pins that are part of any connection or internal net) */
  nets: string[][];
  matings: Mating[];
  /** pin keys that have at least one external connection (wire or mating) */
  connected: Set<string>;
  /** number of wires attached per pin key */
  wireCount: Map<string, number>;
}

const posKey = (x: number, y: number) => `${Math.round(x * 2) / 2},${Math.round(y * 2) / 2}`;

/** Find plug pins that sit exactly on socket pins of another component (breadboard holes, female headers). */
export function computeMatings(data: CircuitData): Mating[] {
  const sockets = new Map<string, WorldPin[]>();
  for (const c of data.components) {
    for (const p of worldPins(c)) {
      if (p.pin.mate !== 'socket') continue;
      const k = posKey(p.x, p.y);
      const arr = sockets.get(k);
      if (arr) arr.push(p);
      else sockets.set(k, [p]);
    }
  }
  const out: Mating[] = [];
  if (!sockets.size) return out;
  for (const c of data.components) {
    for (const p of worldPins(c)) {
      if (p.pin.mate !== 'plug') continue;
      const hit = sockets.get(posKey(p.x, p.y));
      if (!hit) continue;
      for (const s of hit) if (s.comp !== c.id) out.push({ plug: p.key, socket: s.key });
    }
  }
  return out;
}

export function buildNetlist(data: CircuitData): Netlist {
  const uf = new UnionFind();
  const connected = new Set<string>();
  const wireCount = new Map<string, number>();
  for (const c of data.components) {
    const def = getDef(c.type);
    if (!def) continue;
    for (const net of resolveInternalNets(def, c.props)) {
      for (let i = 1; i < net.length; i++) uf.union(pinKey(c.id, net[0]), pinKey(c.id, net[i]));
    }
  }
  const matings = computeMatings(data);
  for (const m of matings) {
    uf.union(m.plug, m.socket);
    connected.add(m.plug);
    connected.add(m.socket);
  }
  for (const w of data.wires) {
    const a = pinKey(w.from.c, w.from.p);
    const b = pinKey(w.to.c, w.to.p);
    uf.union(a, b);
    connected.add(a);
    connected.add(b);
    wireCount.set(a, (wireCount.get(a) ?? 0) + 1);
    wireCount.set(b, (wireCount.get(b) ?? 0) + 1);
  }
  const groups = new Map<string, string[]>();
  for (const k of uf.keys()) {
    const r = uf.find(k);
    const arr = groups.get(r);
    if (arr) arr.push(k);
    else groups.set(r, [k]);
  }
  const nets: string[][] = [];
  const netOf = new Map<string, number>();
  for (const arr of groups.values()) {
    const idx = nets.length;
    nets.push(arr);
    for (const k of arr) netOf.set(k, idx);
  }
  return { netOf, nets, matings, connected, wireCount };
}

/** Pins that share a net with the given pin (including itself). */
export function netMembers(nl: Netlist, key: string): string[] {
  const idx = nl.netOf.get(key);
  return idx === undefined ? [key] : nl.nets[idx];
}

/* ------------------------------------------------------------------ wire geometry */

export function wirePoints(from: Point, to: Point, bends: Point[], route: WireRoute): Point[] {
  const raw = [from, ...bends, to];
  if (route !== 'orthogonal') return raw;
  const out: Point[] = [raw[0]];
  for (let i = 1; i < raw.length; i++) {
    const a = out[out.length - 1];
    const b = raw[i];
    if (a.x !== b.x && a.y !== b.y) out.push({ x: b.x, y: a.y });
    out.push(b);
  }
  return out;
}

export function pointsToPath(pts: Point[]): string {
  return pts.map((p, i) => `${i ? 'L' : 'M'}${Math.round(p.x * 10) / 10} ${Math.round(p.y * 10) / 10}`).join('');
}

/** Polyline with rounded bends (like real flexible jumper wires). */
export function pointsToRoundedPath(pts: Point[], radius = 7): string {
  if (pts.length < 3) return pointsToPath(pts);
  const f = (n: number) => Math.round(n * 10) / 10;
  let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const p0 = pts[i - 1];
    const p = pts[i];
    const p1 = pts[i + 1];
    const l0 = Math.hypot(p.x - p0.x, p.y - p0.y);
    const l1 = Math.hypot(p1.x - p.x, p1.y - p.y);
    const r = Math.min(radius, l0 / 2, l1 / 2);
    if (r < 0.5 || !l0 || !l1) {
      d += `L${f(p.x)} ${f(p.y)}`;
      continue;
    }
    const a = { x: p.x + ((p0.x - p.x) / l0) * r, y: p.y + ((p0.y - p.y) / l0) * r };
    const b = { x: p.x + ((p1.x - p.x) / l1) * r, y: p.y + ((p1.y - p.y) / l1) * r };
    d += `L${f(a.x)} ${f(a.y)}Q${f(p.x)} ${f(p.y)} ${f(b.x)} ${f(b.y)}`;
  }
  const last = pts[pts.length - 1];
  return d + `L${f(last.x)} ${f(last.y)}`;
}
