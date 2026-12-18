import type { ComponentInstance, WorldPin } from '../types';
import { getDef } from '../library/registry';
import { worldPins } from './netlist';

const CELL = 20;

/** Spatial hash of all component pins for fast nearest-pin lookup (mouse and touch). */
export class PinIndex {
  private cells = new Map<string, WorldPin[]>();
  private breadboards = new Set<string>();

  constructor(components: ComponentInstance[]) {
    for (const c of components) {
      const def = getDef(c.type);
      if (!def || def.accessory) continue;
      if (def.isBreadboard) this.breadboards.add(c.id);
      for (const p of worldPins(c)) {
        const k = `${Math.floor(p.x / CELL)},${Math.floor(p.y / CELL)}`;
        const arr = this.cells.get(k);
        if (arr) arr.push(p);
        else this.cells.set(k, [p]);
      }
    }
  }

  /** Nearest pin within radius r (world units). Component pins win over breadboard holes at the same spot. */
  nearest(x: number, y: number, r: number, exclude?: (p: WorldPin) => boolean): WorldPin | null {
    const cx0 = Math.floor((x - r) / CELL);
    const cx1 = Math.floor((x + r) / CELL);
    const cy0 = Math.floor((y - r) / CELL);
    const cy1 = Math.floor((y + r) / CELL);
    let best: WorldPin | null = null;
    let bestD = Infinity;
    for (let cx = cx0; cx <= cx1; cx++)
      for (let cy = cy0; cy <= cy1; cy++) {
        const arr = this.cells.get(`${cx},${cy}`);
        if (!arr) continue;
        for (const p of arr) {
          if (exclude?.(p)) continue;
          const d = Math.hypot(p.x - x, p.y - y) + (this.breadboards.has(p.comp) ? 0.75 : 0);
          if (d <= r + 0.75 && d < bestD) {
            bestD = d;
            best = p;
          }
        }
      }
    return best;
  }

  /** All pins within radius r (world units). */
  within(x: number, y: number, r: number, exclude?: (p: WorldPin) => boolean): WorldPin[] {
    const out: WorldPin[] = [];
    for (let cx = Math.floor((x - r) / CELL); cx <= Math.floor((x + r) / CELL); cx++)
      for (let cy = Math.floor((y - r) / CELL); cy <= Math.floor((y + r) / CELL); cy++) {
        const arr = this.cells.get(`${cx},${cy}`);
        if (!arr) continue;
        for (const p of arr) if (!exclude?.(p) && Math.hypot(p.x - x, p.y - y) <= r) out.push(p);
      }
    return out;
  }
}
