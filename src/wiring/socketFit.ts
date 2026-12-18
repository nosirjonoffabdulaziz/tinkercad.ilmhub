import type { ComponentInstance, PropValue, WorldPin } from '../types';
import { getDef } from '../library/registry';
import { worldPins } from './netlist';
import type { PinIndex } from './pinIndex';

export interface SocketFit {
  /** correction to apply to the part position */
  dx: number;
  dy: number;
  /** sockets (breadboard holes, female headers) that receive a plug */
  keys: string[];
  /** prop changes, e.g. a resistor's lead spacing after bending its leads into holes */
  props?: Record<string, PropValue>;
}

const notSocket = (q: WorldPin) => q.pin.mate !== 'socket';
const LAND = 0.8;

function landed(plugs: WorldPin[], idx: PinIndex, dx: number, dy: number): string[] {
  const keys: string[] = [];
  for (const wp of plugs) {
    const s = idx.nearest(wp.x + dx, wp.y + dy, LAND, notSocket);
    if (s) keys.push(s.key);
  }
  return keys;
}

/**
 * Pull a part so its plug pins (legs, header pins) drop exactly into nearby sockets. The position that seats
 * the most pins wins (then the smallest move). Parts with bendable leads (resistor) may lengthen or shorten
 * their leads so the second lead also reaches a hole, e.g. from a breadboard row into a power rail.
 */
export function socketFit(inst: ComponentInstance, idx: PinIndex, r: number): SocketFit | null {
  const def = getDef(inst.type);
  if (!def) return null;
  const st = def.stretch;
  const cur = st && typeof inst.props[st.key] === 'number' ? (inst.props[st.key] as number) : st?.natural;
  const spans: (number | undefined)[] = st ? [...new Set([cur, st.natural])] : [undefined];

  type Cand = SocketFit & { cost: number };
  let best: Cand | null = null;
  let total = 0;
  const consider = (c: Cand) => {
    if (!best || c.keys.length > best.keys.length || (c.keys.length === best.keys.length && c.cost < best.cost - 1e-6)) best = c;
  };
  const withSpan = (span: number | undefined): ComponentInstance =>
    st && span !== undefined && span !== inst.props[st.key] ? { ...inst, props: { ...inst.props, [st.key]: span } } : inst;

  for (const span of spans) {
    const cand = withSpan(span);
    const plugs = worldPins(cand).filter((p) => p.pin.mate === 'plug');
    total = Math.max(total, plugs.length);
    for (const wp of plugs) {
      const s = idx.nearest(wp.x, wp.y, r, notSocket);
      if (!s) continue;
      const dx = s.x - wp.x;
      const dy = s.y - wp.y;
      const keys = landed(plugs, idx, dx, dy);
      const changed = st && span !== undefined && span !== inst.props[st.key];
      consider({ dx, dy, keys, cost: Math.hypot(dx, dy) + (changed ? 0.01 : 0), props: changed ? { [st!.key]: span! } : undefined });
    }
  }
  if (!best) return null;
  const b: Cand = best;

  // bendable leads: keep one lead in its hole and bend the other into the hole on its line that needs the least change
  if (st && total === 2 && b.keys.length < 2) {
    const span0 = (b.props?.[st.key] as number | undefined) ?? cur ?? st.natural;
    const plugs = worldPins(withSpan(span0)).filter((p) => p.pin.mate === 'plug');
    const fixed = plugs.find((p) => p.pin.id !== st.pin);
    const moving = plugs.find((p) => p.pin.id === st.pin);
    if (fixed && moving && span0 > 0) {
      const ux = (moving.x - fixed.x) / span0;
      const uy = (moving.y - fixed.y) / span0;
      let alt: Cand | null = null;
      for (const anchorIsFixed of [true, false]) {
        const a = anchorIsFixed ? fixed : moving;
        const s = idx.nearest(a.x, a.y, r, notSocket);
        if (!s) continue;
        const sign = anchorIsFixed ? 1 : -1;
        const mid = (st.min + st.max) / 2;
        const around = idx.within(s.x + sign * ux * mid, s.y + sign * uy * mid, (st.max - st.min) / 2 + 1, notSocket);
        for (const q of around) {
          if (q.key === s.key) continue;
          const vx = q.x - s.x;
          const vy = q.y - s.y;
          const along = sign * (vx * ux + vy * uy);
          const perp = Math.abs(vx * uy - vy * ux);
          if (perp > LAND || along < st.min || along > st.max) continue;
          const L = Math.round(along * 100) / 100;
          // where the fixed lead (local origin) ends up
          const fx = anchorIsFixed ? s.x : q.x;
          const fy = anchorIsFixed ? s.y : q.y;
          const cost = Math.hypot(s.x - a.x, s.y - a.y) + Math.abs(L - span0) * 0.5;
          const c: Cand = { dx: fx - fixed.x, dy: fy - fixed.y, keys: anchorIsFixed ? [s.key, q.key] : [q.key, s.key], props: { [st.key]: L }, cost };
          if (!alt || c.cost < alt.cost) alt = c;
        }
      }
      if (alt) return { dx: alt.dx, dy: alt.dy, keys: alt.keys, props: alt.props };
    }
  }
  return { dx: b.dx, dy: b.dy, keys: b.keys, props: b.props };
}
