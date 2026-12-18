import type { CircuitData, ComponentInstance, Point, PropValue, Rotation, Wire, WireColor, WireKind } from '../types';
import { defaultProps, getDef, pinsOf, sanitizeProps } from '../library/registry';
import { localToWorld, pivotOf, rotateVec } from '../utils/geometry';
import { nextName } from '../utils/project';
import { RAIL_X } from '../library/breadboard';

/** Small helper to build template circuits with exact pin placement. */
export class CircuitBuilder {
  components: ComponentInstance[] = [];
  wires: Wire[] = [];
  private n = 0;

  add(type: string, x: number, y: number, props: Record<string, PropValue> = {}, rot: Rotation = 0): string {
    const def = getDef(type);
    if (!def) throw new Error(`unknown type ${type}`);
    const id = `t${++this.n}`;
    this.components.push({ id, type, x, y, rot, name: nextName(type, this.components), props: sanitizeProps(def, { ...defaultProps(def), ...props }) });
    return id;
  }

  /** Place a component so that `pinId` lands exactly on world point `at`. */
  addAt(type: string, pinId: string, at: Point, props: Record<string, PropValue> = {}, rot: Rotation = 0): string {
    const def = getDef(type);
    if (!def) throw new Error(`unknown type ${type}`);
    const full = sanitizeProps(def, { ...defaultProps(def), ...props });
    const pin = pinsOf(type, full).find((p) => p.id === pinId);
    if (!pin) throw new Error(`unknown pin ${type}.${pinId}`);
    const pv = pivotOf(def);
    const r = rotateVec(pin.x - pv.x, pin.y - pv.y, rot);
    return this.add(type, at.x - pv.x - r.x, at.y - pv.y - r.y, full, rot);
  }

  pin(comp: string, pinId: string): Point {
    const c = this.components.find((x) => x.id === comp);
    if (!c) throw new Error(`no comp ${comp}`);
    const def = getDef(c.type)!;
    const p = pinsOf(c.type, c.props).find((pp) => pp.id === pinId);
    if (!p) throw new Error(`no pin ${c.type}.${pinId}`);
    return localToWorld(c, def, p.x, p.y);
  }

  wire(a: string, ap: string, b: string, bp: string, color: WireColor, points: Point[] = [], kind: WireKind = 'wire') {
    this.pin(a, ap);
    this.pin(b, bp);
    this.wires.push({ id: `tw${this.wires.length + 1}`, from: { c: a, p: ap }, to: { c: b, p: bp }, points, color, kind, route: 'straight' });
  }

  /** Rail hole id at (or nearest to) a column x position. */
  static railHole(rail: 'TP' | 'TN' | 'BP' | 'BN', localX: number): string {
    let best = 0;
    for (let i = 0; i < RAIL_X.length; i++) if (Math.abs(RAIL_X[i] - localX) < Math.abs(RAIL_X[best] - localX)) best = i;
    return `${rail}${best + 1}`;
  }

  static colX(col: number): number {
    return 40 + (col - 1) * 10; // MB102 picture: column 1 at x = 40
  }

  data(): CircuitData {
    return { components: this.components, wires: this.wires, notes: [] };
  }
}
