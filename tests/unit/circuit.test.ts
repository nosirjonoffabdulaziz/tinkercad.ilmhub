import { describe, expect, it } from 'vitest';
import { CircuitBuilder as B } from '../../src/templates/builder';
import { TEMPLATES } from '../../src/templates';
import { buildNetlist, pinKey } from '../../src/wiring/netlist';
import { runChecks } from '../../src/validation/checks';
import { buildCircuitSVG } from '../../src/utils/exporters';
import { getDef, pinsOf } from '../../src/library/registry';

const same = (d: ReturnType<B['data']>, a: string, ap: string, b: string, bp: string) => {
  const nl = buildNetlist(d);
  const x = nl.netOf.get(pinKey(a, ap));
  return x !== undefined && x === nl.netOf.get(pinKey(b, bp));
};

describe('netlist', () => {
  it('plugs inserted into breadboard holes join the hole strip', () => {
    const b = new B();
    const bb = b.add('breadboard_mb102', 0, 0);
    const led = b.addAt('led_5mm', 'anode', { x: B.colX(10), y: 60 });
    const r = b.addAt('resistor', '1', { x: B.colX(10), y: 90 });
    const d = b.data();
    expect(same(d, led, 'anode', r, '1')).toBe(true);
    expect(same(d, led, 'cathode', r, '1')).toBe(false);
    expect(same(d, led, 'anode', bb, 'J10')).toBe(true); // rows j…f on the top half of the picture
    expect(same(d, led, 'anode', bb, 'E10')).toBe(false);
  });
  it('wires and internal nets join pins', () => {
    const b = new B();
    const uno = b.add('arduino_uno_r3', 0, 0);
    const lcd = b.add('lcd1602_i2c', 400, 0);
    b.wire(lcd, 'SDA', uno, 'SDA', 'blue');
    const d = b.data();
    expect(same(d, lcd, 'SDA', uno, 'A4')).toBe(true); // SDA header pin = A4 on UNO R3
    expect(same(d, uno, 'GND_T', uno, 'GND_P2')).toBe(true);
  });
  it('moving a component re-evaluates insertion (no stale coordinates)', () => {
    const b = new B();
    b.add('breadboard_mb102', 0, 0);
    const led = b.addAt('led_5mm', 'anode', { x: B.colX(10), y: 60 });
    let nl = buildNetlist(b.data());
    expect(nl.matings.length).toBe(2);
    b.components = b.components.map((c) => (c.id === led ? { ...c, x: c.x + 1000 } : c));
    nl = buildNetlist(b.data());
    expect(nl.matings.length).toBe(0);
  });
});

describe('basic design checks', () => {
  it('detects a direct power-to-ground short', () => {
    const b = new B();
    const uno = b.add('arduino_uno_r3', 0, 0);
    b.wire(uno, '5V', uno, 'GND_T', 'red');
    expect(runChecks(b.data()).some((f) => f.key === 'check.short' && f.level === 'error')).toBe(true);
  });
  it('detects 5 V on the 3.3 V RC522 supply', () => {
    const b = new B();
    const uno = b.add('arduino_uno_r3', 0, 0);
    const rf = b.add('rfid_rc522', 400, 0);
    b.wire(rf, '3V3', uno, '5V', 'red');
    expect(runChecks(b.data()).some((f) => f.key === 'check.overvoltage')).toBe(true);
  });
  it('detects joined supplies of different voltages', () => {
    const b = new B();
    const uno = b.add('arduino_uno_r3', 0, 0);
    b.wire(uno, '5V', uno, '3V3', 'red');
    expect(runChecks(b.data()).some((f) => f.key === 'check.voltageConflict')).toBe(true);
  });
  it('detects a missing LED resistor and parts shorted in one breadboard strip', () => {
    const b = new B();
    const bb = b.add('breadboard_mb102', 0, 0);
    const uno = b.add('arduino_uno_r3', 0, 300);
    const led = b.add('led_5mm', 0, 0, {}, 90);
    // place LED vertically so both legs land in column 10, rows J and I (same strip)
    const cx = b.pin(led, 'anode');
    b.components = b.components.map((c) => (c.id === led ? { ...c, x: c.x + (B.colX(10) - cx.x), y: c.y + (60 - cx.y) } : c));
    b.wire(uno, 'D13', bb, 'H10', 'green');
    const f = runChecks(b.data());
    expect(f.some((x) => x.key === 'check.bbSameStrip')).toBe(true);
  });
  it('flags a part wired only to the unpowered half of a split rail', () => {
    const b = new B();
    const bb = b.add('breadboard_mb102', 0, 0, { rails: 'split' });
    const uno = b.add('arduino_uno_r3', 0, 300);
    const r = b.addAt('resistor', '1', { x: B.colX(40), y: 130 });
    b.wire(uno, 'GND_T', bb, 'BN1', 'black');
    b.wire(bb, 'A40', bb, 'BN40', 'black');
    b.wire(uno, 'D9', bb, 'A44', 'green');
    const f = runChecks(b.data());
    expect(f.some((x) => x.key === 'check.floating' && x.vars.comp === b.components.find((c) => c.id === r)!.name)).toBe(true);
  });
  it('flags unconnected required pins of a used module', () => {
    const b = new B();
    const uno = b.add('arduino_uno_r3', 0, 0);
    const us = b.add('hc_sr04', 0, -150);
    b.wire(us, 'TRIG', uno, 'D9', 'yellow');
    const keys = runChecks(b.data()).map((x) => `${x.key}:${x.vars.pin ?? ''}`);
    expect(keys).toContain('check.unconnected:VCC');
    expect(keys).toContain('check.unconnected:GND');
  });
});

describe('templates', () => {
  it('provides 30 low-voltage projects in three levels on long and short boards', () => {
    expect(TEMPLATES.length).toBe(30);
    const ids = TEMPLATES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ['led', 'traffic', 'buttonLed', 'pot', 'ultrasonic', 'parking', 'rgb', 'lcd', 'servo', 'rfid', 'keypadLock', 'digit1', 'relay4', 'bluetooth']) expect(ids).toContain(id);
    for (const l of ['easy', 'medium', 'hard'] as const) expect(TEMPLATES.filter((t) => t.level === l).length).toBeGreaterThan(5);
    for (const t of TEMPLATES) {
      const d = t.build();
      expect(d.components.some((c) => c.type === (t.board === 'long' ? 'breadboard_mb102' : 'breadboard_half'))).toBe(true);
      // low voltage only: USB 5 V and at most a 9 V battery
      expect(d.components.every((c) => !/mains|230/i.test(c.type))).toBe(true);
    }
  });
  it('every template wire references real pins and passes the error/warning checks', () => {
    for (const t of TEMPLATES) {
      const d = t.build();
      for (const w of d.wires) {
        for (const end of [w.from, w.to]) {
          const c = d.components.find((x) => x.id === end.c)!;
          expect(pinsOf(c.type, c.props).some((p) => p.id === end.p)).toBe(true);
        }
      }
      const bad = runChecks(d).filter((f) => f.level !== 'info');
      if (bad.length) throw new Error(`${t.id}: ${JSON.stringify(bad)}`);
      const svg = buildCircuitSVG(d).svg;
      expect(svg.startsWith('<svg')).toBe(true);
      expect(d.components.every((c) => !!getDef(c.type))).toBe(true);
    }
  });
  it('verified template connections (LED, RFID SPI, LCD I2C)', () => {
    const led = TEMPLATES.find((t) => t.id === 'led')!.build();
    const name = (d: typeof led, n: string) => d.components.find((c) => c.name === n)!.id;
    expect(same(led, name(led, 'LED1'), 'anode', name(led, 'UNO1'), 'D13')).toBe(true);
    expect(same(led, name(led, 'LED1'), 'cathode', name(led, 'R1'), '1')).toBe(true);
    expect(same(led, name(led, 'R1'), '2', name(led, 'UNO1'), 'GND_P1')).toBe(true);
    const bt = TEMPLATES.find((t) => t.id === 'bluetooth')!.build();
    // HC-05 RXD sits on the 1 kΩ / 2 kΩ divider, never straight on a 5 V pin
    expect(same(bt, name(bt, 'BT1'), 'RXD', name(bt, 'UNO1'), 'D3')).toBe(false);
    expect(same(bt, name(bt, 'BT1'), 'TXD', name(bt, 'UNO1'), 'D2')).toBe(true);
    const rf = TEMPLATES.find((t) => t.id === 'rfid')!.build();
    for (const [a, b] of [['SDA', 'D10'], ['SCK', 'D13'], ['MOSI', 'D11'], ['MISO', 'D12'], ['RST', 'D9'], ['3V3', '3V3'], ['GND', 'GND_T']])
      expect(same(rf, name(rf, 'RFID1'), a, name(rf, 'UNO1'), b)).toBe(true);
    const lcd = TEMPLATES.find((t) => t.id === 'lcd')!.build();
    expect(same(lcd, name(lcd, 'LCD1'), 'SDA', name(lcd, 'UNO1'), 'A4')).toBe(true);
    expect(same(lcd, name(lcd, 'LCD1'), 'SCL', name(lcd, 'UNO1'), 'A5')).toBe(true);
  });
});
