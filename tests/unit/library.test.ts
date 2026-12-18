import { describe, expect, it } from 'vitest';
import { ALL_DEFS, LIBRARY, defaultProps, getDef, pinsOf } from '../../src/library/registry';
import { BB_COLS, breadboardNets, breadboardPins } from '../../src/library/breadboard';
import { resolvePins } from '../../src/utils/geometry';

describe('component library', () => {
  it('covers all 35 kit entries', () => {
    const nos = new Set(LIBRARY.map((e) => e.kitNo));
    expect(nos.size).toBe(35);
    for (let i = 1; i <= 35; i++) expect(nos.has(i)).toBe(true);
  });

  it('every library entry resolves to a definition or a jumper wire kind', () => {
    for (const e of LIBRARY) expect(!!(e.wireKind || (e.type && getDef(e.type)))).toBe(true);
    // jumper wires are drawn with the wire tool, not taken from the library
    expect(LIBRARY.filter((e) => e.wireKind).length).toBe(0);
    for (const t of ['rfid_card', 'rfid_fob', 'tm1637_4digit', 'seg7_1digit_595', 'rtc_ds3231']) expect(LIBRARY.some((e) => e.type === t)).toBe(false);
  });

  it('every definition renders and has unique, in-bounds pins', () => {
    for (const def of ALL_DEFS) {
      const props = defaultProps(def);
      const svg = def.render(props);
      expect(svg.length).toBeGreaterThan(50);
      expect(svg.includes('<script')).toBe(false);
      const pins = resolvePins(def, props);
      const ids = new Set(pins.map((p) => p.id));
      expect(ids.size).toBe(pins.length);
      for (const p of pins) {
        expect(p.x >= -1 && p.x <= def.w + 1).toBe(true);
        expect(p.y >= -1 && p.y <= def.h + 1).toBe(true);
        expect(p.label.length > 0).toBe(true);
      }
      expect(def.source.length).toBeGreaterThan(10);
      expect(def.variant.length).toBeGreaterThan(5);
    }
  });

  it('accessories have no pins, everything else has pins', () => {
    for (const def of ALL_DEFS) {
      const n = resolvePins(def, defaultProps(def)).length;
      if (def.accessory) expect(n).toBe(0);
      else expect(n).toBeGreaterThan(0);
    }
  });
});

const labels = (type: string, props: Record<string, string> = {}) => {
  const def = getDef(type)!;
  return resolvePins(def, { ...defaultProps(def), ...props }).map((p) => p.label);
};

describe('verified pin maps', () => {
  it('Arduino UNO R3 exposes every header pin', () => {
    const l = labels('arduino_uno_r3');
    for (const x of ['D0/RX', 'D1/TX', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', '3.3V', '5V', 'GND', 'VIN', 'RESET', 'AREF', 'SDA', 'SCL']) expect(l).toContain(x);
    expect(l.filter((x) => x === 'GND').length).toBe(3);
    // default SMD board: two 5 V pins (IOREF position); the classic DIP board keeps IOREF
    expect(l.filter((x) => x === '5V').length).toBe(2);
  });
  it('Arduino D7→D8 header gap is 0.16"', () => {
    const def = getDef('arduino_uno_r3')!;
    const pins = resolvePins(def, {});
    const x = (id: string) => pins.find((p) => p.id === id)!.x;
    expect(x('D7') - x('D8')).toBe(16);
    expect(x('D0') - x('D7')).toBe(70);
  });
  it('module header orders match the boards', () => {
    expect(labels('hc_sr04')).toEqual(['VCC', 'TRIG', 'ECHO', 'GND']);
    expect(labels('lcd1602_i2c')).toEqual(['GND', 'VCC', 'SDA', 'SCL']);
    expect(labels('tm1637_4digit')).toEqual(['CLK', 'DIO', 'VCC', 'GND']);
    expect(labels('max7219_matrix').slice(0, 5)).toEqual(['VCC', 'GND', 'DIN', 'CS (LOAD)', 'CLK']);
    expect(labels('pir_hcsr501').map((x) => x.split(' ')[0])).toEqual(['VCC', 'OUT', 'GND']);
    expect(labels('hc05_bluetooth').map((x) => x.split(' ')[0])).toEqual(['STATE', 'RXD', 'TXD', 'GND', 'VCC', 'EN']);
    expect(labels('rtc_ds1302').map((x) => x.split(' ')[0])).toEqual(['VCC', 'GND', 'CLK', 'DAT', 'RST']);
    expect(labels('mq2_gas').map((x) => x.split(' ')[0])).toEqual(['A0', 'D0', 'GND', 'VCC']);
    expect(labels('soil_moisture').map((x) => x.split(' ')[0])).toEqual(['A0', 'D0', 'GND', 'VCC']);
    expect(labels('dht22_module').map((x) => x.split(' ')[0])).toEqual(['GND', 'VCC', 'DAT']);
    expect(labels('relay_4ch').slice(0, 6).map((x) => x.split(' ')[0])).toEqual(['GND', 'IN1', 'IN2', 'IN3', 'IN4', 'VCC']);
    expect(labels('uln2003_driver').map((x) => x.split(' ')[0])).toEqual(['IN1', 'IN2', 'IN3', 'IN4', '−', '+']);
    expect(labels('rfid_rc522').slice().reverse()).toEqual(['SDA/SS', 'SCK', 'MOSI', 'MISO', 'IRQ', 'GND', 'RST', '3.3V']);
    expect(labels('joystick_ky023')).toEqual(['GND', '+5V', 'VRx', 'VRy', 'SW']);
    expect(labels('rtc_ds3231').slice(0, 6)).toEqual(['32K', 'SQW', 'SCL', 'SDA', 'VCC', 'GND']);
    expect(labels('keypad_4x4_membrane').map((x) => x.split(' · ')[1])).toEqual(['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4']);
    expect(labels('keypad_4x4_pcb')).toEqual(['C4', 'C3', 'C2', 'C1', 'R1', 'R2', 'R3', 'R4']);
    expect(labels('ir_vs1838b')).toEqual(['OUT', 'GND', 'VCC']);
    expect(labels('dht11_module').map((x) => x.split(' ')[0])).toEqual(['VCC', 'GND', 'DATA']);
    expect(labels('servo_sg90')).toEqual(['GND (brown)', 'VCC (red, 4.8–6 V)', 'SIGNAL (orange)']);
    expect(labels('led_5mm')).toEqual(['Anode (+)', 'Cathode (−)']);
    expect(labels('rgb_led')).toEqual(['R', 'Common (−)', 'G', 'B']);
    expect(labels('rgb_led', { common: 'anode' })[1]).toBe('Common (+)');
  });
  it('5161AS / 5641AS / 1088AS pin numbering', () => {
    const s = labels('seg7_5161as');
    for (const x of ['1 · e', '2 · d', '4 · c', '5 · DP', '6 · b', '7 · a', '9 · f', '10 · g', '3 · COM (−)', '8 · COM (−)']) expect(s).toContain(x);
    const q = labels('seg7_5641as');
    for (const x of ['1 · E', '2 · D', '3 · DP', '4 · C', '5 · G', '6 · D4', '7 · B', '8 · D3', '9 · D2', '10 · F', '11 · A', '12 · D1']) expect(q).toContain(x);
    const m = labels('matrix_1088as');
    for (const x of ['1 · R5', '9 · R1', '13 · C1', '16 · C8']) expect(m).toContain(x);
  });
  it('the 74HC595 1-digit module is flagged as unverified pin order', () => {
    expect(getDef('seg7_1digit_595')!.pinOrderVerified).toBe(false);
  });
});

describe('MB102 breadboard', () => {
  it('has 830 unique holes', () => {
    const pins = breadboardPins();
    expect(pins.length).toBe(830);
    expect(new Set(pins.map((p) => p.id)).size).toBe(830);
    expect(new Set(pins.map((p) => `${p.x},${p.y}`)).size).toBe(830);
    expect(pins.filter((p) => p.tags?.includes('terminal')).length).toBe(630);
  });
  it('rows A–E and F–J are connected per column', () => {
    const nets = breadboardNets({ rails: 'split' });
    expect(nets).toContainEqual(['A12', 'B12', 'C12', 'D12', 'E12']);
    expect(nets).toContainEqual(['F12', 'G12', 'H12', 'I12', 'J12']);
    expect(nets.filter((n) => n.length === 5).length).toBe(BB_COLS * 2);
  });
  it('rails are split (25 + 25) or continuous (50)', () => {
    expect(breadboardNets({ rails: 'split' }).filter((n) => n[0].startsWith('TP')).map((n) => n.length)).toEqual([25, 25]);
    expect(breadboardNets({ rails: 'continuous' }).filter((n) => n[0].startsWith('BN')).map((n) => n.length)).toEqual([50]);
  });
});

describe('Arduino UNO variants', () => {
  it('the SMD (CH340) board has a second 5 V pin; the classic board keeps IOREF', () => {
    const smd = pinsOf('arduino_uno_r3', { board: 'smd' }).find((p) => p.id === 'IOREF')!;
    const dip = pinsOf('arduino_uno_r3', { board: 'dip' }).find((p) => p.id === 'IOREF')!;
    expect(smd.label).toBe('5V');
    expect(smd.kind).toBe('power_out');
    expect(dip.label).toBe('IOREF');
  });
});
