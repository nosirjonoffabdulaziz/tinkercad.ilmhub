import type { CircuitData, Point, PropValue, Rotation, WireColor } from '../types';
import { getDef, pinsOf, sanitizeProps, defaultProps } from '../library/registry';
import { RAIL_X, RAIL_X_HALF } from '../library/breadboard';
import { pivotOf, rotateVec } from '../utils/geometry';
import { CircuitBuilder as B } from './builder';

/**
 * Template kit: breadboard at the origin, Arduino UNO under it (header facing the board), USB cable plugged in.
 *
 *  - Long board (MB102, 830): 5 V / GND enter the LEFT end of the bottom rails on two outside lanes, so the right
 *    side stays free for modules placed next to the board.
 *  - Short board (400): 5 V / GND enter the RIGHT end of the bottom rails.
 *  - Arduino → breadboard signal wires are routed through horizontal lanes between the board and the Arduino;
 *    the lane order is chosen to give the fewest crossings. Analog pins (bottom header) go round the right side of
 *    the Arduino and then join the lanes.
 */
export type BoardKind = 'long' | 'short';
type Rail = 'BP' | 'BN' | 'TP' | 'TN';

const ROW_Y: Record<string, number> = { J: 60, I: 70, H: 80, G: 90, F: 100, E: 130, D: 140, C: 150, B: 160, A: 170 };
const RAIL_Y: Record<Rail, number> = { TN: 15, TP: 27.5, BN: 202.5, BP: 215 };

interface PendingWire {
  from: { c: string; p: string };
  to: { c: string; p: string };
  color: WireColor;
  /** x where the wire enters the lane area from below (UNO pin or analog side lane) */
  xu: number;
  /** points before the lane (analog side route) */
  pre: Point[];
  /** target point */
  t: Point;
  /** points after leaving the lane (towards the target), optional */
  post?: Point[];
}

export class Proj {
  b = new B();
  bb: string;
  uno: string;
  kind: BoardKind;
  X: number;
  unoY: number;
  lanes: number;
  private pending: PendingWire[] = [];
  private analog = 0;

  constructor(kind: BoardKind, o: { lanes?: number; dip?: boolean; unoX?: number } = {}) {
    this.kind = kind;
    this.lanes = o.lanes ?? 6;
    this.bb = this.b.add(kind === 'long' ? 'breadboard_mb102' : 'breadboard_half', 0, 0);
    this.X = o.unoX ?? (kind === 'long' ? 220 : 40);
    this.unoY = 244 + 6 * this.lanes;
    this.uno = this.b.add('arduino_uno_r3', this.X, this.unoY, { board: o.dip ? 'dip' : 'smd' });
    this.b.addAt('usb_ab_cable', 'USB_B', this.b.pin(this.uno, 'USB'));
    this.power();
  }

  /* ------------------------------------------------------------ geometry */
  get railX(): number[] {
    return this.kind === 'long' ? RAIL_X : RAIL_X_HALF;
  }
  /** world position of a breadboard hole (A1…J63, BP1…) */
  h(id: string): Point {
    return this.b.pin(this.bb, id);
  }
  static col(c: number): number {
    return 40 + (c - 1) * 10;
  }
  pin(c: string, p: string): Point {
    return this.b.pin(c, p);
  }
  railHole(rail: Rail, x: number): string {
    const xs = this.railX;
    let best = 0;
    for (let i = 0; i < xs.length; i++) if (Math.abs(xs[i] - x) < Math.abs(xs[best] - x)) best = i;
    return `${rail}${best + 1}`;
  }

  /* ------------------------------------------------------------ power */
  private power() {
    const b = this.b;
    const v = b.pin(this.uno, '5V');
    const g = b.pin(this.uno, 'GND_P1');
    if (this.kind === 'long') {
      // left end: 5 V on the inner lane, GND on the outer lane — no crossings
      b.wire(this.uno, '5V', this.bb, 'BP1', 'red', [
        { x: v.x, y: v.y + 24 },
        { x: -12, y: v.y + 24 },
        { x: -12, y: RAIL_Y.BP },
      ]);
      b.wire(this.uno, 'GND_P1', this.bb, 'BN1', 'black', [
        { x: g.x, y: g.y + 32 },
        { x: -20, y: g.y + 32 },
        { x: -20, y: RAIL_Y.BN },
      ]);
    } else {
      const last = RAIL_X_HALF.length;
      b.wire(this.uno, 'GND_P1', this.bb, `BN${last}`, 'black', [
        { x: g.x, y: g.y + 24 },
        { x: 388, y: g.y + 24 },
        { x: 388, y: RAIL_Y.BN },
      ]);
      b.wire(this.uno, '5V', this.bb, `BP${last}`, 'red', [
        { x: v.x, y: v.y + 32 },
        { x: 395, y: v.y + 32 },
        { x: 395, y: RAIL_Y.BP },
      ]);
    }
  }

  /**
   * Join the top rails to the bottom rails with two short jumpers that cross the board through rail gaps
   * (columns with no rail holes), so they never pass over another rail hole.
   */
  bridgeTopRails(gapN = 590, gapP = 530) {
    const b = this.b;
    const n = (x: number) => this.railHole('BN', x);
    b.wire(this.bb, n(gapN - 10), this.bb, this.railHole('TN', gapN - 10), 'black', [
      { x: gapN, y: RAIL_Y.BN },
      { x: gapN, y: RAIL_Y.TN },
    ]);
    b.wire(this.bb, this.railHole('BP', gapP - 10), this.bb, this.railHole('TP', gapP - 10), 'red', [
      { x: gapP, y: RAIL_Y.BP },
      { x: gapP, y: RAIL_Y.TP },
    ]);
  }

  /* ------------------------------------------------------------ parts */
  /** Place a part so `pinId` lands on breadboard hole `hole`. */
  on(type: string, pinId: string, hole: string, props: Record<string, PropValue> = {}, rot: Rotation = 0): string {
    const id = this.b.addAt(type, pinId, this.h(hole), props, rot);
    this.assertSeated(id);
    return id;
  }

  /** Place a part with pin at a free world point (off the board). */
  at(type: string, pinId: string, p: Point, props: Record<string, PropValue> = {}, rot: Rotation = 0): string {
    return this.b.addAt(type, pinId, p, props, rot);
  }

  /** Free placement by component origin. */
  put(type: string, x: number, y: number, props: Record<string, PropValue> = {}, rot: Rotation = 0): string {
    return this.b.add(type, x, y, props, rot);
  }

  /** Rotation that puts the plug header (given pins) in a horizontal line along the bottom, left → right in the given order. */
  static headerRot(type: string, pinIds: string[], props: Record<string, PropValue> = {}): Rotation {
    const def = getDef(type);
    if (!def) throw new Error(type);
    const full = sanitizeProps(def, { ...defaultProps(def), ...props });
    const pins = pinsOf(type, full);
    const pv = pivotOf(def);
    for (const rot of [0, 90, 180, 270] as Rotation[]) {
      const pts = pinIds.map((id) => {
        const p = pins.find((q) => q.id === id);
        if (!p) throw new Error(`${type}.${id}`);
        return rotateVec(p.x - pv.x, p.y - pv.y, rot);
      });
      const sameY = pts.every((q) => Math.abs(q.y - pts[0].y) < 0.01);
      const inc = pts.every((q, i) => i === 0 || q.x > pts[i - 1].x);
      // the header must be the bottom edge, with the body standing above it
      const corners = [
        [0, 0],
        [def.w, 0],
        [0, def.h],
        [def.w, def.h],
      ].map(([x, y]) => rotateVec(x - pv.x, y - pv.y, rot));
      const bottom = Math.max(...corners.map((c) => c.y));
      if (sameY && inc && pts[0].y >= bottom - 12) return rot;
    }
    throw new Error(`no rotation lines up ${type} ${pinIds.join(',')}`);
  }

  /** Plug a module's header (pins listed left → right) into the board, first pin at `hole`. */
  plug(type: string, pinIds: string[], hole: string, props: Record<string, PropValue> = {}): string {
    let rot: Rotation;
    try {
      rot = Proj.headerRot(type, pinIds, props);
    } catch {
      throw new Error(`${type}: header ${pinIds.join(',')} cannot face down in this order (try ${[...pinIds].reverse().join(',')})`);
    }
    return this.on(type, pinIds[0], hole, props, rot);
  }

  /** Every plug pin of a part placed on the board must sit in a hole. */
  private assertSeated(id: string) {
    const c = this.b.components.find((x) => x.id === id)!;
    const holes = pinsOf(this.b.components.find((x) => x.id === this.bb)!.type, {}).map((p) => this.h(p.id));
    for (const p of pinsOf(c.type, c.props)) {
      if (p.mate !== 'plug') continue;
      const w = this.b.pin(id, p.id);
      if (!holes.some((q) => Math.abs(q.x - w.x) < 0.05 && Math.abs(q.y - w.y) < 0.05)) throw new Error(`${c.type}.${p.id} is not in a hole (${w.x}, ${w.y})`);
    }
  }

  /** Resistor standing from a row-A/J hole straight into the neighbouring rail (leads bent to the rail). */
  resToRail(hole: string, rail: Rail, ohms: number): string {
    const h = this.h(hole);
    const r = this.h(this.railHole(rail, h.x));
    if (Math.abs(r.x - h.x) > 0.01) throw new Error(`no ${rail} hole under ${hole}`);
    const span = Math.abs(r.y - h.y);
    return this.on('resistor', '1', hole, { resistance: ohms, span }, r.y > h.y ? 90 : 270);
  }

  /** Short wire from a hole to the nearest hole of a rail (square bend if the rail has a gap there). */
  rail(hole: string, rail: Rail, color?: WireColor) {
    const h = this.h(hole);
    const rid = this.railHole(rail, h.x);
    const r = this.h(rid);
    const midY = rail[0] === 'B' ? 186 : 44;
    const pts = Math.abs(r.x - h.x) < 0.5 ? [] : [{ x: h.x, y: midY }, { x: r.x, y: midY }];
    this.b.wire(this.bb, hole, this.bb, rid, color ?? (rail === 'BP' || rail === 'TP' ? 'red' : 'black'), pts);
  }

  /** Plain wire between two pins with explicit bend points. */
  wire(a: string, ap: string, c: string, cp: string, color: WireColor, pts: Point[] = []) {
    this.b.wire(a, ap, c, cp, color, pts);
  }

  /* ------------------------------------------------------------ Arduino signal wires */
  /** Arduino pin → breadboard hole (or any part pin), routed through the lanes. */
  ard(unoPin: string, target: string | { c: string; p: string }, color: WireColor, post?: Point[]) {
    const to = typeof target === 'string' ? { c: this.bb, p: target } : target;
    const t = this.b.pin(to.c, to.p);
    const u = this.b.pin(this.uno, unoPin);
    let xu = u.x;
    const pre: Point[] = [];
    if (/^(A[0-5]|3V3|VIN)$/.test(unoPin)) {
      // bottom header: down, round the right side of the board, up into the lanes
      const k = this.analog++;
      const y = u.y + 12 + 6 * k;
      xu = this.X + 316 + 7 * k;
      pre.push({ x: u.x, y }, { x: xu, y });
    }
    this.pending.push({ from: { c: this.uno, p: unoPin }, to, color, xu, pre, t, post });
  }

  /** Arduino pin → a top-half hole, routed up the right side of the board and in from above (k = nesting level, 0 = innermost). */
  ardTop(unoPin: string, hole: string, color: WireColor, k: number) {
    const t = this.h(hole);
    const side = (this.kind === 'long' ? 728 : 404) + 7 * k;
    const top = -10 - 7 * k;
    this.ard(unoPin, hole, color, [
      { x: side, y: top },
      { x: t.x, y: top },
    ]);
    void t;
  }

  /** Lay out the pending Arduino wires over the lanes (fewest crossings) and return the circuit. */
  done(): CircuitData {
    const ws = this.pending;
    const bent = ws.filter((w) => Math.abs(w.xu - (w.post?.[0]?.x ?? w.t.x)) > 0.01 || w.pre.length);
    const order = bestOrder(bent);
    if (order.length > this.lanes) throw new Error(`need ${order.length} lanes, have ${this.lanes}`);
    const laneY = (k: number) => 241 + 6 * k;
    order.forEach((w, k) => {
      const y = laneY(k);
      const tx = w.post?.[0]?.x ?? w.t.x;
      const pts = [...w.pre, { x: w.xu, y }, { x: tx, y }, ...(w.post ?? [])];
      this.b.wire(w.from.c, w.from.p, w.to.c, w.to.p, w.color, pts);
    });
    for (const w of ws) if (!bent.includes(w)) this.b.wire(w.from.c, w.from.p, w.to.c, w.to.p, w.color, w.post ?? []);
    return this.b.data();
  }
}

/** Order wires over the lanes (index 0 = closest to the breadboard) to minimise crossings. */
function bestOrder(ws: PendingWire[]): PendingWire[] {
  const n = ws.length;
  if (n <= 1) return ws;
  const span = (w: PendingWire) => {
    const tx = w.post?.[0]?.x ?? w.t.x;
    return [Math.min(w.xu, tx), Math.max(w.xu, tx)] as const;
  };
  const inside = (x: number, s: readonly [number, number]) => x > s[0] + 0.01 && x < s[1] - 0.01;
  const near = (a: number, b: number) => Math.abs(a - b) < 3;
  // cost when wire i is on a lane above (closer to the board than) wire j
  const cost = (i: PendingWire, j: PendingWire) => {
    const si = span(i);
    const sj = span(j);
    const tj = j.post?.[0]?.x ?? j.t.x;
    let c = 0;
    if (inside(i.xu, sj)) c += 1; // i's lower riser crosses j's run
    if (inside(tj, si)) c += 1; // j's upper riser crosses i's run
    if (near(i.xu, tj)) c += 6; // risers on top of each other
    return c;
  };
  const m = ws.map((a) => ws.map((b) => (a === b ? 0 : cost(a, b))));
  let best: number[] = [...Array(n).keys()];
  let bestC = Infinity;
  if (n <= 8) {
    const used = new Array(n).fill(false);
    const cur: number[] = [];
    const rec = (c: number) => {
      if (c >= bestC) return;
      if (cur.length === n) {
        bestC = c;
        best = [...cur];
        return;
      }
      for (let i = 0; i < n; i++) {
        if (used[i]) continue;
        let add = 0;
        for (const j of cur) add += m[j][i];
        used[i] = true;
        cur.push(i);
        rec(c + add);
        cur.pop();
        used[i] = false;
      }
    };
    rec(0);
  } else {
    // greedy insertion + adjacent swaps
    const total = (o: number[]) => {
      let c = 0;
      for (let a = 0; a < o.length; a++) for (let b = a + 1; b < o.length; b++) c += m[o[a]][o[b]];
      return c;
    };
    let o = [...Array(n).keys()].sort((a, b) => span(ws[b])[1] - span(ws[b])[0] - (span(ws[a])[1] - span(ws[a])[0]));
    let improved = true;
    while (improved) {
      improved = false;
      for (let a = 0; a < n; a++)
        for (let b = a + 1; b < n; b++) {
          const p = [...o];
          [p[a], p[b]] = [p[b], p[a]];
          if (total(p) < total(o)) {
            o = p;
            improved = true;
          }
        }
    }
    best = o;
  }
  return best.map((i) => ws[i]);
}

export const ROWS = ROW_Y;
