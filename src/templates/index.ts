import type { CircuitData, Point } from '../types';
import { CircuitBuilder as B } from './builder';

export interface TemplateDef {
  id: string;
  /** i18n key prefix tpl.<id>.name / .desc */
  build: () => CircuitData;
}

const col = B.colX;
const ROW: Record<string, number> = { A: 60, B: 70, C: 80, D: 90, E: 100, F: 130, G: 140, H: 150, I: 160, J: 170 };
const hole = (r: keyof typeof ROW, c: number): Point => ({ x: col(c), y: ROW[r] });
/** orthogonal-looking route through a horizontal channel at y */
const via = (a: Point, b: Point, y: number): Point[] => [
  { x: a.x, y },
  { x: b.x, y },
];

/**
 * Breadboard at the origin, UNO below it, USB cable plugged in.
 * Power: UNO POWER header 5V → bottom + rail and GND → bottom − rail, both at the RIGHT end of the
 * breadboard (short, tidy route that does not cross the Arduino or the USB cable).
 * MB102 rails are split in the middle, so both halves are joined with short bridge wires.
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
  // join the two halves of the split rails
  b.wire(bb, 'BP25', bb, 'BP26', 'red');
  b.wire(bb, 'BN25', bb, 'BN26', 'black');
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
      b.addAt('led_5mm', 'anode', hole('F', 16), { color: 'red' });
      b.addAt('resistor', '1', hole('H', 16), { resistance: 220 });
      b.wire(uno, 'D13', bb, 'J20', 'green', via(b.pin(uno, 'D13'), hole('J', 20), 255));
      b.wire(bb, 'J17', bb, B.railHole('BN', col(17)), 'black');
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
        b.addAt('led_5mm', 'anode', hole('F', c + 1), { color });
        b.addAt('resistor', '1', hole('H', c + 1), { resistance: 220 });
        b.wire(uno, pin, bb, `J${c + 5}`, color === 'yellow' ? 'yellow' : color === 'red' ? 'orange' : 'green', via(b.pin(uno, pin), hole('J', c + 5), y));
        b.wire(bb, `J${c + 2}`, bb, B.railHole('BN', col(c + 2)), 'black');
      }
      return b.data();
    },
  },
  {
    id: 'button',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      b.addAt('push_button', '1a', hole('E', 10), { cap: 'blue' });
      b.addAt('resistor', '1', hole('I', 12), { resistance: 10000 });
      b.wire(bb, B.railHole('BP', col(10)), bb, 'J10', 'red');
      b.wire(bb, 'J16', bb, B.railHole('BN', col(16)), 'black');
      b.wire(uno, 'D2', bb, 'J12', 'yellow', via(b.pin(uno, 'D2'), hole('J', 12), 280));
      b.addAt('led_5mm', 'anode', hole('F', 26), { color: 'green' });
      b.addAt('resistor', '1', hole('H', 26), { resistance: 220 });
      b.wire(uno, 'D13', bb, 'J30', 'green', via(b.pin(uno, 'D13'), hole('J', 30), 255));
      b.wire(bb, 'J27', bb, B.railHole('BN', col(27)), 'black');
      return b.data();
    },
  },
  {
    id: 'pot',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      b.addAt('potentiometer', '1', hole('F', 20));
      b.wire(bb, 'J20', bb, B.railHole('BP', col(20)), 'red');
      b.wire(bb, 'J24', bb, B.railHole('BN', col(24)), 'black');
      const a0 = b.pin(uno, 'A0');
      b.wire(uno, 'A0', bb, 'J22', 'blue', [
        { x: a0.x, y: a0.y + 22 },
        { x: 380, y: a0.y + 22 },
        { x: 380, y: 250 },
        { x: col(22), y: 250 },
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
      const us = b.add('hc_sr04', 430, 360);
      const P = (id: string) => b.pin(us, id);
      b.wire(us, 'VCC', bb, B.railHole('BP', 420), 'red', [{ x: P('VCC').x, y: 485 }, { x: 420, y: 485 }], 'mf');
      b.wire(us, 'GND', bb, 'BN50', 'black', [{ x: P('GND').x, y: 470 }, { x: 620, y: 470 }], 'mf');
      b.wire(us, 'TRIG', uno, 'D9', 'yellow', [{ x: P('TRIG').x, y: 495 }, { x: 390, y: 495 }, { x: 390, y: 285 }, { x: b.pin(uno, 'D9').x, y: 285 }], 'mf');
      b.wire(us, 'ECHO', uno, 'D10', 'green', [{ x: P('ECHO').x, y: 505 }, { x: 380, y: 505 }, { x: 380, y: 275 }, { x: b.pin(uno, 'D10').x, y: 275 }], 'mf');
      b.addAt('buzzer', 'pos', hole('F', 36), { type: 'active' });
      b.wire(uno, 'D8', bb, 'J36', 'orange', via(b.pin(uno, 'D8'), hole('J', 36), 245));
      b.wire(bb, 'J39', bb, B.railHole('BN', col(39)), 'black');
      return b.data();
    },
  },
  {
    id: 'rgb',
    build: () => {
      const b = new B();
      const { bb, uno } = bbWithUno(b);
      b.addAt('rgb_led', 'r', hole('F', 20), { common: 'cathode' });
      b.addAt('resistor', '1', hole('H', 20), { resistance: 220 }, 180);
      b.addAt('resistor', '1', hole('I', 22), { resistance: 220 });
      b.addAt('resistor', '1', hole('J', 23), { resistance: 220 });
      b.wire(uno, 'D11', bb, 'J16', 'red', via(b.pin(uno, 'D11'), hole('J', 16), 245));
      b.wire(uno, 'D10', bb, 'J26', 'green', via(b.pin(uno, 'D10'), hole('J', 26), 258));
      b.wire(uno, 'D9', bb, 'G27', 'blue', [{ x: b.pin(uno, 'D9').x, y: 271 }, { x: 300, y: 271 }, { x: 300, y: 185 }, { x: col(27) + 5, y: 185 }, { x: col(27) + 5, y: 145 }]);
      b.wire(bb, 'J21', bb, B.railHole('BN', col(21)), 'black');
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
      const rf = b.add('rfid_rc522', 30, -40);
      const map: [string, string, string, number][] = [
        ['SDA', 'D10', 'yellow', 40],
        ['SCK', 'D13', 'blue', 70],
        ['MOSI', 'D11', 'green', 60],
        ['MISO', 'D12', 'purple', 50],
        ['RST', 'D9', 'white', 30],
      ];
      for (const [rp, ap, color, off] of map) {
        const a = b.pin(rf, rp);
        const t = b.pin(uno, ap);
        b.wire(rf, rp, uno, ap, color as 'yellow', [{ x: a.x + off, y: a.y }, { x: a.x + off, y: 150 + off / 2 }, { x: t.x, y: 150 + off / 2 }], 'mf');
      }
      const g = b.pin(rf, 'GND');
      b.wire(rf, 'GND', uno, 'GND_T', 'black', [{ x: g.x + 20, y: g.y }, { x: g.x + 20, y: 135 }, { x: b.pin(uno, 'GND_T').x, y: 135 }], 'mf');
      const v = b.pin(rf, '3V3');
      const v3 = b.pin(uno, '3V3');
      b.wire(rf, '3V3', uno, '3V3', 'red', [{ x: v.x + 80, y: v.y }, { x: v.x + 80, y: v3.y + 30 }, { x: v3.x, y: v3.y + 30 }], 'mf');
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
