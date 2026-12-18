import { describe, expect, it } from 'vitest';
import { CircuitBuilder as B } from '../../src/templates/builder';
import { PinIndex } from '../../src/wiring/pinIndex';
import { socketFit } from '../../src/wiring/socketFit';
import { worldPins } from '../../src/wiring/netlist';
import type { ComponentInstance } from '../../src/types';

const board = () => {
  const b = new B();
  b.add('breadboard_mb102', 0, 0);
  return new PinIndex(b.data().components);
};
const res = (x: number, y: number, rot: 0 | 90 = 0, span = 40): ComponentInstance => ({ id: 'r', type: 'resistor', x, y, rot, name: 'R1', props: { resistance: 220, tolerance: '5', span } });
const pinAt = (c: ComponentInstance, id: string) => worldPins(c).find((p) => p.pin.id === id)!;

describe('leg seating', () => {
  it('a horizontal resistor near a row drops both legs into holes', () => {
    const fit = socketFit(res(B.colX(10) + 3, 100 - 10 + 2), board(), 7)!;
    expect(fit.keys.length).toBe(2);
    expect(fit.props === undefined).toBe(true);
  });
  it('a vertical resistor from row a bends its leads to reach the power rail', () => {
    // pin 1 near hole a23 (y 170), pin 2 hangs 40 below — between the two bottom rails
    const r0 = res(0, 0, 90);
    const p1 = pinAt(r0, '1');
    const c = { ...r0, x: B.colX(23) - p1.x + 1, y: 170 - p1.y + 1 };
    const fit = socketFit(c, board(), 7)!;
    expect(fit.keys.length).toBe(2);
    const span = fit.props?.span as number;
    expect([32.5, 45]).toContain(span);
    const seated = { ...c, x: c.x + fit.dx, y: c.y + fit.dy, props: { ...c.props, span } };
    const a = pinAt(seated, '1');
    const b = pinAt(seated, '2');
    expect(Math.round(a.x * 100) / 100).toBe(B.colX(23));
    expect(Math.round(a.y * 100) / 100).toBe(170);
    expect(Math.round(b.x * 100) / 100).toBe(B.colX(23));
    expect([202.5, 215]).toContain(Math.round(b.y * 10) / 10);
  });
});
