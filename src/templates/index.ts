import type { CircuitData, Point, WireColor } from '../types';
import { CircuitBuilder as B } from './builder';

export interface TemplateDef {
  id: string;
  /** i18n key prefix tpl.<id>.name / .desc */
  build: () => CircuitData;
}

const col = B.colX;
/** Breadboard rows as printed on the MB102: j…f on the top half, e…a on the bottom half. */
const ROW: Record<string, number> = { J: 60, I: 70, H: 80, G: 90, F: 100, E: 130, D: 140, C: 150, B: 160, A: 170 };
const hole = (r: keyof typeof ROW, c: number): Point => ({ x: col(c), y: ROW[r] });
/** orthogonal-looking route through a horizontal channel at y */
const via = (a: Point, b: Point, y: number): Point[] => [
  { x: a.x, y },
  { x: b.x, y },
];

/** Wire from a breadboard hole down/up to the nearest hole of a power rail, with square bends. */
function toRail(b: B, bb: string, id: string, rail: 'BP' | 'BN' | 'TP' | 'TN', color: WireColor, fromRail = false) {
  const h = b.pin(bb, id);
  const rid = B.railHole(rail, h.x);
  const r = b.pin(bb, rid);
  const midY = rail[0] === 'B' ? 186 : 44; // channel between row a and the lower rails (or row j and the upper rails)
  const pts = Math.abs(r.x - h.x) < 0.5 ? [] : [{ x: h.x, y: midY }, { x: r.x, y: midY }];
  if (fromRail) b.wire(bb, rid, bb, id, color, [...pts].reverse());
  else b.wire(bb, id, bb, rid, color, pts);
}

/**
 * Breadboard at the origin, UNO below it, USB cable plugged in.
 * Power: UNO POWER header 5V → bottom + rail and GND → bottom − rail, both at the RIGHT end of the
 * breadboard (short, tidy route that does not cross the Arduino or the USB cable).
 * The MB102 power rails run the full length of the board (as on the picture).
 */
function bbWithUno(b: B) {
  const bb = b.add('breadboard_mb102', 0, 0);
  const uno = b.add('arduino_uno_r3', 40, 300);
  b.addAt('usb_ab_cable', 'USB_B', b.pin(uno, 'USB'));
  const v = b.pin(uno, '5V');
  const g = b.pin(uno, 'GND_P1');
  const bp = b.pin(bb, 'BP50');
  const bn = b.pin(bb, 'BN50');
  b.wire(uno, '5V', bb, 'BP50', 'red', [
    { x: v.x, y: v.y + 35 },
    { x: bp.x + 30, y: v.y + 35 },
    { x: bp.x + 30, y: bp.y },
  ]);
  b.wire(uno, 'GND_P1', bb, 'BN50', 'black', [
    { x: g.x, y: g.y + 22 },
    { x: bn.x + 20, y: g.y + 22 },
    { x: bn.x + 20, y: bn.y },
  ]);
  return { bb, uno };
}

function unoAlone(b: B, x = 0, y = 200) {
  const uno = b.add('arduino_uno_r3', x, y);
  b.addAt('usb_ab_cable', 'USB_B', b.pin(uno, 'USB'));
  return uno;
}

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'led',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      b.addAt('led_5mm', 'anode', hole('E', 16), { color: 'red' });
      b.addAt('resistor', '1', hole('C', 16), { resistance: 220 });
      b.wire(uno, 'D13', bb, 'A20', 'green', via(b.pin(uno, 'D13'), hole('A', 20), 255));
      toRail(b, bb, 'A17', 'BN', 'black');
      return b.data();
    },
  },
  {
    id: 'traffic',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      const sets: [number, string, string, number][] = [
        [15, 'red', 'D11', 270],
        [25, 'yellow', 'D10', 255],
        [35, 'green', 'D9', 240],
      ];
      for (const [c, color, pin, y] of sets) {
        b.addAt('led_5mm', 'anode', hole('E', c + 1), { color });
        b.addAt('resistor', '1', hole('C', c + 1), { resistance: 220 });
        b.wire(uno, pin, bb, `A${c + 5}`, color === 'yellow' ? 'yellow' : color === 'red' ? 'orange' : 'green', via(b.pin(uno, pin), hole('A', c + 5), y));
        toRail(b, bb, `A${c + 2}`, 'BN', 'black');
      }
      return b.data();
    },
  },
  {
    id: 'button',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      b.addAt('push_button', '1a', hole('F', 10), { cap: 'blue' });
      b.addAt('resistor', '1', hole('B', 12), { resistance: 10000 });
      toRail(b, bb, 'A10', 'BP', 'red', true);
      toRail(b, bb, 'A16', 'BN', 'black');
      b.wire(uno, 'D2', bb, 'A12', 'yellow', via(b.pin(uno, 'D2'), hole('A', 12), 280));
      b.addAt('led_5mm', 'anode', hole('E', 26), { color: 'green' });
      b.addAt('resistor', '1', hole('C', 26), { resistance: 220 });
      b.wire(uno, 'D13', bb, 'A30', 'green', via(b.pin(uno, 'D13'), hole('A', 30), 255));
      toRail(b, bb, 'A27', 'BN', 'black');
      return b.data();
    },
  },
  {
    id: 'pot',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      b.addAt('potentiometer', '1', hole('E', 20));
      toRail(b, bb, 'A20', 'BP', 'red');
      toRail(b, bb, 'A24', 'BN', 'black');
      const a0 = b.pin(uno, 'A0');
      b.wire(uno, 'A0', bb, 'A22', 'blue', [
        { x: a0.x, y: a0.y + 10 },
        { x: 380, y: a0.y + 10 },
        { x: 380, y: 252 },
        { x: col(22), y: 252 },
      ]);
      return b.data();
    },
  },
  {
    id: 'ultrasonic',
    build: () => {
      const b = new B();
      const uno = unoAlone(b);
      const us = b.add('hc_sr04', 60, 20);
      b.wire(us, 'TRIG', uno, 'D9', 'yellow', via(b.pin(us, 'TRIG'), b.pin(uno, 'D9'), 160), 'mf');
      b.wire(us, 'ECHO', uno, 'D10', 'green', via(b.pin(us, 'ECHO'), b.pin(uno, 'D10'), 145), 'mf');
      b.wire(us, 'GND', uno, 'GND_T', 'black', via(b.pin(us, 'GND'), b.pin(uno, 'GND_T'), 175), 'mf');
      const vcc = b.pin(us, 'VCC');
      const v5 = b.pin(uno, '5V');
      b.wire(us, 'VCC', uno, '5V', 'red', [{ x: vcc.x, y: 130 }, { x: -30, y: 130 }, { x: -30, y: v5.y + 30 }, { x: v5.x, y: v5.y + 30 }], 'mf');
      return b.data();
    },
  },
  {
    id: 'ultrasonicBuzzer',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      const us = b.add('hc_sr04', 420, 330);
      const P = (id: string) => b.pin(us, id);
      // VCC → + rail on the left of the sensor, GND → − rail on its right (no crossings)
      b.wire(us, 'VCC', bb, B.railHole('BP', 400), 'red', [{ x: P('VCC').x, y: P('VCC').y + 22 }, { x: 400, y: P('VCC').y + 22 }], 'mf');
      b.wire(us, 'GND', bb, B.railHole('BN', 620), 'black', [{ x: P('GND').x, y: P('GND').y + 12 }, { x: 620, y: P('GND').y + 12 }], 'mf');
      b.wire(us, 'TRIG', uno, 'D9', 'yellow', [{ x: P('TRIG').x, y: P('TRIG').y + 32 }, { x: 380, y: P('TRIG').y + 32 }, { x: 380, y: 285 }, { x: b.pin(uno, 'D9').x, y: 285 }], 'mf');
      b.wire(us, 'ECHO', uno, 'D10', 'green', [{ x: P('ECHO').x, y: P('ECHO').y + 42 }, { x: 370, y: P('ECHO').y + 42 }, { x: 370, y: 275 }, { x: b.pin(uno, 'D10').x, y: 275 }], 'mf');
      b.addAt('buzzer', 'pos', hole('E', 36), { type: 'active' });
      b.wire(uno, 'D8', bb, 'A36', 'orange', via(b.pin(uno, 'D8'), hole('A', 36), 245));
      toRail(b, bb, 'A39', 'BN', 'black');
      return b.data();
    },
  },
  {
    id: 'rgb',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      b.addAt('rgb_led', 'r', hole('E', 20), { common: 'cathode' });
      b.addAt('resistor', '1', hole('C', 20), { resistance: 220 }, 180);
      b.addAt('resistor', '1', hole('B', 22), { resistance: 220 });
      b.addAt('resistor', '1', hole('A', 23), { resistance: 220 });
      b.wire(uno, 'D11', bb, 'A16', 'red', via(b.pin(uno, 'D11'), hole('A', 16), 245));
      b.wire(uno, 'D10', bb, 'A26', 'green', via(b.pin(uno, 'D10'), hole('A', 26), 258));
      b.wire(uno, 'D9', bb, 'D27', 'blue', [{ x: b.pin(uno, 'D9').x, y: 271 }, { x: 300, y: 271 }, { x: 300, y: 185 }, { x: col(27) + 5, y: 185 }, { x: col(27) + 5, y: 145 }]);
      toRail(b, bb, 'A21', 'BN', 'black');
      return b.data();
    },
  },
  {
    id: 'lcd',
    build: () => {
      const b = new B();
      const uno = unoAlone(b);
      const lcd = b.add('lcd1602_i2c', 360, 400);
      const p = (id: string) => b.pin(lcd, id);
      b.wire(lcd, 'GND', uno, 'GND_P2', 'black', [{ x: 320, y: p('GND').y }, { x: 320, y: 440 }, { x: b.pin(uno, 'GND_P2').x, y: 440 }], 'mf');
      b.wire(lcd, 'VCC', uno, '5V', 'red', [{ x: 330, y: p('VCC').y }, { x: 330, y: 450 }, { x: b.pin(uno, '5V').x, y: 450 }], 'mf');
      b.wire(lcd, 'SDA', uno, 'A4', 'blue', [{ x: 340, y: p('SDA').y }, { x: 340, y: 460 }, { x: b.pin(uno, 'A4').x, y: 460 }], 'mf');
      b.wire(lcd, 'SCL', uno, 'A5', 'yellow', [{ x: 350, y: p('SCL').y }, { x: 350, y: 430 }, { x: b.pin(uno, 'A5').x, y: 430 }], 'mf');
      return b.data();
    },
  },
  {
    id: 'servo',
    build: () => {
      const b = new B();
      const uno = unoAlone(b);
      const sv = b.add('servo_sg90', 340, 230);
      b.wire(sv, 'GND', uno, 'GND_P1', 'black', [{ x: 330, y: b.pin(sv, 'GND').y }, { x: 330, y: 440 }, { x: b.pin(uno, 'GND_P1').x, y: 440 }], 'mm');
      b.wire(sv, 'VCC', uno, '5V', 'red', [{ x: 320, y: b.pin(sv, 'VCC').y }, { x: 320, y: 450 }, { x: b.pin(uno, '5V').x, y: 450 }], 'mm');
      b.wire(sv, 'SIG', uno, 'D9', 'orange', [{ x: 310, y: b.pin(sv, 'SIG').y }, { x: 310, y: 180 }, { x: b.pin(uno, 'D9').x, y: 180 }], 'mm');
      return b.data();
    },
  },
  {
    id: 'rfid',
    build: () => {
      const b = new B();
      const uno = unoAlone(b);
      const rf = b.add('rfid_rc522', 260, -10);
      // pins are on the module's left edge: nested L-shaped routes into the top header
      const map: [string, string, WireColor][] = [
        ['RST', 'D9', 'white'],
        ['GND', 'GND_T', 'black'],
        ['MISO', 'D12', 'purple'],
        ['MOSI', 'D11', 'green'],
        ['SCK', 'D13', 'blue'],
        ['SDA', 'D10', 'yellow'],
      ];
      map.forEach(([rp, ap, color], k) => {
        const a = b.pin(rf, rp);
        const t = b.pin(uno, ap);
        const xc = 252 - k * 7;
        const yh = 194 - k * 4;
        b.wire(rf, rp, uno, ap, color, [{ x: xc, y: a.y }, { x: xc, y: yh }, { x: t.x, y: yh }], 'mf');
      });
      // 3.3 V goes under the module and round the right side of the UNO to the POWER header
      const v = b.pin(rf, '3V3');
      const v3 = b.pin(uno, '3V3');
      b.wire(rf, '3V3', uno, '3V3', 'red', [{ x: v.x, y: v.y + 22 }, { x: 330, y: v.y + 22 }, { x: 330, y: v3.y + 24 }, { x: v3.x, y: v3.y + 24 }], 'mf');
      return b.data();
    },
  },
  {
    id: 'keypad',
    build: () => {
      const b = new B();
      const uno = unoAlone(b);
      const kp = b.add('keypad_4x4_membrane', 380, -260);
      const map: [string, string][] = [
        ['R1', 'D9'],
        ['R2', 'D8'],
        ['R3', 'D7'],
        ['R4', 'D6'],
        ['C1', 'D5'],
        ['C2', 'D4'],
        ['C3', 'D3'],
        ['C4', 'D2'],
      ];
      const colors = ['orange', 'yellow', 'green', 'blue', 'purple', 'gray', 'white', 'brown'] as const;
      map.forEach(([kpPin, ap], i) => {
        const k = b.pin(kp, kpPin);
        const t = b.pin(uno, ap);
        b.wire(kp, kpPin, uno, ap, colors[i], [{ x: k.x, y: 175 - i * 4 }, { x: t.x, y: 175 - i * 4 }], 'mm');
      });
      return b.data();
    },
  },
  {
    id: 'tm1637',
    build: () => {
      const b = new B();
      const uno = unoAlone(b);
      const d = b.add('tm1637_4digit', 340, 250);
      const p = (id: string) => b.pin(d, id);
      b.wire(d, 'CLK', uno, 'D2', 'yellow', [{ x: p('CLK').x + 30, y: p('CLK').y }, { x: p('CLK').x + 30, y: 175 }, { x: b.pin(uno, 'D2').x, y: 175 }], 'mf');
      b.wire(d, 'DIO', uno, 'D3', 'green', [{ x: p('DIO').x + 40, y: p('DIO').y }, { x: p('DIO').x + 40, y: 165 }, { x: b.pin(uno, 'D3').x, y: 165 }], 'mf');
      b.wire(d, 'VCC', uno, '5V', 'red', [{ x: p('VCC').x + 40, y: p('VCC').y }, { x: p('VCC').x + 40, y: 440 }, { x: b.pin(uno, '5V').x, y: 440 }], 'mf');
      b.wire(d, 'GND', uno, 'GND_P2', 'black', [{ x: p('GND').x + 30, y: p('GND').y }, { x: p('GND').x + 30, y: 430 }, { x: b.pin(uno, 'GND_P2').x, y: 430 }], 'mf');
      return b.data();
    },
  },
];

export function getTemplate(id: string): TemplateDef | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
