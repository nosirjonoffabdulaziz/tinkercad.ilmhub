import { describe, expect, it } from 'vitest';
import { instanceBounds, localToWorld, pivotOf, snap, worldToLocal } from '../../src/utils/geometry';
import { resistorBands } from '../../src/utils/format';
import type { Rotation } from '../../src/types';

describe('coordinate transforms', () => {
  const def = { w: 40, h: 20 };
  it('pivot is on the 0.1" grid', () => {
    expect(pivotOf(def)).toEqual({ x: 20, y: 10 });
    expect(pivotOf({ w: 30, h: 44 })).toEqual({ x: 20, y: 20 });
  });
  it('rotation keeps on-grid pins on the grid and is invertible', () => {
    for (const rot of [0, 90, 180, 270] as Rotation[]) {
      const inst = { x: 100, y: 200, rot };
      for (const [lx, ly] of [
        [0, 10],
        [40, 10],
      ]) {
        const w = localToWorld(inst, def, lx, ly);
        expect(w.x % 10).toBe(0);
        expect(w.y % 10).toBe(0);
        const back = worldToLocal(inst, def, w.x, w.y);
        expect(Math.abs(back.x - lx) + Math.abs(back.y - ly)).toBeLessThan(1e-9);
      }
    }
  });
  it('90° rotation turns a horizontal part vertical', () => {
    const a = localToWorld({ x: 0, y: 0, rot: 90 }, def, 0, 10);
    const b = localToWorld({ x: 0, y: 0, rot: 90 }, def, 40, 10);
    expect(a.x).toBe(b.x);
    expect(Math.abs(a.y - b.y)).toBe(40);
    const box = instanceBounds({ x: 0, y: 0, rot: 90 }, def);
    expect(box.w).toBe(20);
    expect(box.h).toBe(40);
  });
  it('snaps to the pitch', () => {
    expect(snap(14)).toBe(10);
    expect(snap(15.1)).toBe(20);
  });
});

describe('resistor colour code', () => {
  it('220 Ω ±5 % → red red brown gold', () => {
    expect(resistorBands(220, '5')).toEqual(['#d42020', '#d42020', '#7b4a1e', '#c9a43a']);
  });
  it('10 kΩ ±1 % → brown black black red brown (5 bands)', () => {
    expect(resistorBands(10000, '1')).toEqual(['#7b4a1e', '#1b1b1b', '#1b1b1b', '#d42020', '#7b4a1e']);
  });
});
