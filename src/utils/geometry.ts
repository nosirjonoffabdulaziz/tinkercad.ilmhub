import type { ComponentDef, ComponentInstance, PinDef, Point, PropValue, Rotation } from '../types';

/** 1 grid unit = 0.1 inch pitch / 10 */
export const PITCH = 10;

export function snap(v: number, step = PITCH): number {
  return Math.round(v / step) * step;
}

/** Rotation pivot in local coordinates, always on the 0.1" grid so pins stay on grid. */
export function pivotOf(def: Pick<ComponentDef, 'w' | 'h'>): Point {
  return { x: snap(def.w / 2), y: snap(def.h / 2) };
}

/** Rotate a vector clockwise (screen coordinates, y down). */
export function rotateVec(x: number, y: number, rot: Rotation): Point {
  switch (rot) {
    case 90:
      return { x: -y, y: x };
    case 180:
      return { x: -x, y: -y };
    case 270:
      return { x: y, y: -x };
    default:
      return { x, y };
  }
}

/** Local → world transform for a component instance. */
export function localToWorld(
  inst: Pick<ComponentInstance, 'x' | 'y' | 'rot'>,
  def: Pick<ComponentDef, 'w' | 'h'>,
  lx: number,
  ly: number,
): Point {
  const pv = pivotOf(def);
  const r = rotateVec(lx - pv.x, ly - pv.y, inst.rot);
  return { x: inst.x + pv.x + r.x, y: inst.y + pv.y + r.y };
}

/** World → local transform (inverse). */
export function worldToLocal(
  inst: Pick<ComponentInstance, 'x' | 'y' | 'rot'>,
  def: Pick<ComponentDef, 'w' | 'h'>,
  wx: number,
  wy: number,
): Point {
  const pv = pivotOf(def);
  const inv = ((360 - inst.rot) % 360) as Rotation;
  const r = rotateVec(wx - inst.x - pv.x, wy - inst.y - pv.y, inv);
  return { x: r.x + pv.x, y: r.y + pv.y };
}

/** SVG transform attribute for an instance. */
export function svgTransform(inst: Pick<ComponentInstance, 'x' | 'y' | 'rot'>, def: Pick<ComponentDef, 'w' | 'h'>): string {
  if (!inst.rot) return `translate(${inst.x} ${inst.y})`;
  const pv = pivotOf(def);
  return `translate(${inst.x + pv.x} ${inst.y + pv.y}) rotate(${inst.rot}) translate(${-pv.x} ${-pv.y})`;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function instanceBounds(inst: Pick<ComponentInstance, 'x' | 'y' | 'rot'>, def: Pick<ComponentDef, 'w' | 'h'>): Rect {
  const corners = [
    localToWorld(inst, def, 0, 0),
    localToWorld(inst, def, def.w, 0),
    localToWorld(inst, def, 0, def.h),
    localToWorld(inst, def, def.w, def.h),
  ];
  const xs = corners.map((c) => c.x);
  const ys = corners.map((c) => c.y);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}

export function unionRect(a: Rect | null, b: Rect): Rect {
  if (!a) return { ...b };
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y };
}

export function rectContains(r: Rect, p: Point): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function rectsIntersect(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function normRect(a: Point, b: Point): Rect {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

export function resolvePins(def: ComponentDef, props: Record<string, PropValue>): PinDef[] {
  return typeof def.pins === 'function' ? def.pins(props) : def.pins;
}

export function resolveInternalNets(def: ComponentDef, props: Record<string, PropValue>): string[][] {
  if (!def.internalNets) return [];
  return typeof def.internalNets === 'function' ? def.internalNets(props) : def.internalNets;
}

export function nextRotation(rot: Rotation, dir: 1 | -1): Rotation {
  return (((rot + dir * 90) % 360) + 360) % 360 as Rotation;
}

export function dist2(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

/** Distance from point to segment (for wire hit testing). */
export function distToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len2 = dx * dx + dy * dy;
  let t = len2 === 0 ? 0 : ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2;
  t = Math.max(0, Math.min(1, t));
  const cx = a.x + t * dx;
  const cy = a.y + t * dy;
  return Math.hypot(p.x - cx, p.y - cy);
}
