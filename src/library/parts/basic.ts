import type { ComponentDef, PinDef, PinKind, PinMate, PropValue } from '../../types';
import { DIGIT_SEGMENTS, circle, ellipse, lead, leadPath, line, path, rect, sevenSegDigit, text } from '../art/kit';
import { CAP_COLORS, LED_COLORS } from '../art/defs';
import { resistorBands } from '../../utils/format';

export function pin(id: string, label: string, x: number, y: number, kind: PinKind, mate: PinMate, extra: Partial<PinDef> = {}): PinDef {
  return { id, label, x, y, kind, mate, ...extra };
}

const str = (v: PropValue | undefined, d: string) => (typeof v === 'string' ? v : d);
const num = (v: PropValue | undefined, d: number) => (typeof v === 'number' && Number.isFinite(v) ? v : d);

/* ------------------------------------------------------------------ LED 5 mm */
export const ledDef: ComponentDef = {
  type: 'led_5mm',
  i18n: 'led',
  category: 'basic',
  w: 30,
  h: 44,
  variant: '5 mm THT LED · anode (+) = longer leg (left), cathode (−) = shorter leg (right)',
  pins: [
    pin('anode', 'Anode (+)', 10, 40, 'passive', 'plug', { required: true }),
    pin('cathode', 'Cathode (−)', 20, 40, 'passive', 'plug', { required: true }),
  ],
  props: [
    {
      key: 'color',
      label: 'prop.color',
      type: 'select',
      default: 'red',
      options: ['red', 'green', 'yellow', 'blue', 'white'].map((c) => ({ value: c, label: `color.${c}` })),
    },
  ],
  render: (p) => {
    const c = LED_COLORS[str(p.color, 'red')] ? str(p.color, 'red') : 'red';
    const col = LED_COLORS[c];
    let s = '';
    // legs: anode (+, longer, bent) on the left, cathode (−) on the right
    const leg = (x: number) =>
      line(x, 28, x, 40, '#80868f', 2.9, 'stroke-linecap="round"') +
      line(x, 28, x, 40, '#dfe3e8', 2.1, 'stroke-linecap="round"') +
      line(x - 0.45, 28, x - 0.45, 39.6, '#ffffff', 0.7, 'stroke-linecap="round"');
    s += leg(10) + leg(20);
    // flange (rim)
    s += rect(2.6, 24.6, 24.8, 5.6, { fill: `url(#ih-ledf-${c})`, rx: 2.4, stroke: col.dark, sw: 0.5 });
    s += rect(4, 25.2, 22, 1.3, { fill: '#fff', rx: 0.6, opacity: 0.3 });
    // dome
    s += path('M5 25.4 V11 A10 10 0 0 1 25 11 V25.4 Z', { fill: `url(#ih-ledb-${c})`, stroke: col.dark, sw: 0.55 });
    // reflector cup and anvil seen through the epoxy
    s += path('M8.6 25.2 L9.6 17.6 H20.4 L21.4 25.2 Z', { fill: col.dark, opacity: 0.42 });
    s += path('M9.6 17.6 H20.4 L20.1 19.4 H9.9 Z', { fill: col.light, opacity: 0.55 });
    s += path('M11.6 19.4 L15 23 L18.4 19.4', { stroke: col.dark, sw: 0.8, opacity: 0.7, extra: 'stroke-linejoin="round"' });
    // gloss
    s += path('M7.6 10.6 Q8.6 4.6 14.4 3.4', { stroke: '#fff', sw: 1.7, opacity: 0.8, extra: 'stroke-linecap="round"' });
    s += rect(6.4, 11.5, 1.6, 11, { fill: '#fff', rx: 0.8, opacity: 0.28 });
    return s;
  },
  source: 'Standard 5 mm LED: anode = longer lead, cathode = flat side of flange.',
  pinOrderVerified: true,
  ledLike: true,
};

/* ------------------------------------------------------------------ Resistor */
export const resistorDef: ComponentDef = {
  type: 'resistor',
  i18n: 'resistor',
  category: 'basic',
  w: 40,
  h: 20,
  variant: 'Axial 1/4 W THT resistor, 4 × 0.1" lead spacing',
  pins: (p) => [
    pin('1', 'Terminal 1', 0, 10, 'passive', 'plug', { required: true }),
    pin('2', 'Terminal 2', num(p.span, 40), 10, 'passive', 'plug', { required: true }),
  ],
  stretch: { pin: '2', key: 'span', min: 25, max: 90, natural: 40 },
  props: [
    { key: 'resistance', label: 'prop.resistance', type: 'number', default: 220, min: 1, max: 10_000_000, step: 1, unit: 'Ω' },
    // distance between the lead ends (10 = one hole); set by the editor when the leads are bent into holes
    { key: 'span', label: 'prop.span', type: 'number', default: 40, min: 25, max: 90, step: 0.5, hidden: true },
    {
      key: 'tolerance',
      label: 'prop.tolerance',
      type: 'select',
      default: '5',
      options: [
        { value: '1', label: '±1 %' },
        { value: '2', label: '±2 %' },
        { value: '5', label: '±5 %' },
        { value: '10', label: '±10 %' },
      ],
    },
  ],
  render: (p) => {
    const ohms = num(p.resistance, 220);
    const tol = str(p.tolerance, '5');
    const precision = tol === '1' || tol === '2';
    const bands = resistorBands(ohms, tol);
    let s = lead(0, 10, 11, 10, 1.8) + lead(29, 10, 40, 10, 1.8);
    const body = precision ? '#6fa3d8' : '#e3cb98';
    const dark = precision ? '#3f6d9e' : '#b4935a';
    s += path('M9.5 6.2 q0 -1.6 1.8 -1.6 h2.4 q1.2 0 1.6 .8 h9.4 q.4 -.8 1.6 -.8 h2.4 q1.8 0 1.8 1.6 v7.6 q0 1.6 -1.8 1.6 h-2.4 q-1.2 0 -1.6 -.8 h-9.4 q-.4 .8 -1.6 .8 h-2.4 q-1.8 0 -1.8 -1.6 z', {
      fill: body,
      stroke: dark,
      sw: 0.6,
    });
    const xs = bands.length === 5 ? [12, 15, 18, 21, 27] : [12.5, 15.5, 18.5, 26.5];
    bands.forEach((c, i) => {
      const xx = xs[i];
      const inWaist = xx > 15.2 && xx < 25;
      s += rect(xx - 0.9, inWaist ? 5.5 : 4.7, 1.8, inWaist ? 9 : 10.6, { fill: c });
    });
    s += rect(10.5, 6, 19, 1.6, { fill: '#fff', opacity: 0.35, rx: 0.8 });
    return s;
  },
  source: 'Generic axial resistor; IEC 60062 colour code.',
  pinOrderVerified: true,
  resistive: true,
};

/* ------------------------------------------------------------------ Push button */
export const pushButtonDef: ComponentDef = {
  type: 'push_button',
  i18n: 'pushbutton',
  category: 'input',
  w: 40,
  h: 50,
  variant: '12 × 12 mm 4-pin tactile switch with round cap (pins 1a–1b and 2a–2b internally connected)',
  pins: [
    pin('1a', '1a', 10, 10, 'passive', 'plug', { required: true }),
    pin('2a', '2a', 30, 10, 'passive', 'plug'),
    pin('1b', '1b', 10, 40, 'passive', 'plug'),
    pin('2b', '2b', 30, 40, 'passive', 'plug', { required: true }),
  ],
  internalNets: [
    ['1a', '1b'],
    ['2a', '2b'],
  ],
  props: [
    {
      key: 'cap',
      label: 'prop.capColor',
      type: 'select',
      default: 'blue',
      options: Object.keys(CAP_COLORS).map((c) => ({ value: c, label: `color.${c}` })),
    },
  ],
  render: (p) => {
    const cap = str(p.cap, 'blue');
    let s = '';
    for (const [x, y1, y2] of [
      [10, 10, 15],
      [30, 10, 15],
      [10, 35, 40],
      [30, 35, 40],
    ]) {
      s += rect(x - 1.6, y1 - 1, 3.2, y2 - y1 + 2, { fill: 'url(#ih-metal)', stroke: '#7d838c', sw: 0.4, rx: 0.6 });
    }
    s += rect(1.5, 14.5, 40, 22, { fill: '#000', opacity: 0.18, rx: 2 });
    s += rect(0, 13, 40, 24, { fill: 'url(#ih-plastic)', rx: 2, stroke: '#0b0b0c', sw: 0.6 });
    for (const [x, y] of [
      [4, 17],
      [36, 17],
      [4, 33],
      [36, 33],
    ])
      s += circle(x, y, 1.6, { fill: '#0c0c0d' });
    s += circle(20, 25, 11.5, { fill: '#000', opacity: 0.25 });
    s += circle(20, 24.3, 11, { fill: `url(#ih-cap-${cap})`, stroke: 'rgba(0,0,0,.35)', sw: 0.6 });
    s += circle(20, 24.3, 8.2, { fill: 'none', stroke: 'rgba(255,255,255,.18)', sw: 0.8 });
    return s;
  },
  source: 'Tactile switch datasheets (e.g. Omron B3F): pins on the long side are permanently connected; pressing joins the two pairs.',
  pinOrderVerified: true,
};

/* ------------------------------------------------------------------ Potentiometer */
export const potentiometerDef: ComponentDef = {
  type: 'potentiometer',
  i18n: 'potentiometer',
  category: 'input',
  w: 60,
  h: 64,
  variant: 'Rotary 16 mm, linear taper (B), 3 pins @ 5.08 mm',
  pins: [
    pin('1', 'Terminal 1', 10, 60, 'passive', 'plug', { required: true }),
    pin('w', 'Wiper', 30, 60, 'analog', 'plug', { required: true }),
    pin('3', 'Terminal 3', 50, 60, 'passive', 'plug', { required: true }),
  ],
  props: [
    {
      key: 'resistance',
      label: 'prop.resistance',
      type: 'select',
      default: '10000',
      options: [
        { value: '1000', label: 'B1K · 1 kΩ' },
        { value: '5000', label: 'B5K · 5 kΩ' },
        { value: '10000', label: 'B10K · 10 kΩ' },
        { value: '50000', label: 'B50K · 50 kΩ' },
        { value: '100000', label: 'B100K · 100 kΩ' },
      ],
    },
  ],
  render: (p) => {
    const r = Number(str(p.resistance, '10000'));
    const code = r >= 1000 ? `B${r / 1000}K` : `B${r}`;
    let s = '';
    s += lead(10, 46, 10, 60, 2.6) + lead(30, 48, 30, 60, 2.6) + lead(50, 46, 50, 60, 2.6);
    s += rect(4, 40, 52, 9, { fill: '#7a4a24', rx: 1.4, stroke: '#4c2c12', sw: 0.5 });
    s += circle(31, 28, 26, { fill: '#000', opacity: 0.18 });
    s += circle(30, 26.5, 26, { fill: '#c9b06a', stroke: '#8f7a3e', sw: 0.8 });
    s += circle(30, 26.5, 22, { fill: 'url(#ih-metal)', stroke: '#8d939b', sw: 0.6 });
    s += path('M30 4.5 l3 3 h-6z', { fill: '#b8bec6' });
    // nut (hex)
    s += path('M30 12.5 l12 7 v14 l-12 7 l-12 -7 v-14 z', { fill: '#cfd4da', stroke: '#868c95', sw: 0.6 });
    s += circle(30, 26.5, 9.5, { fill: 'url(#ih-knurl)', stroke: '#7c838d', sw: 0.6 });
    s += line(30, 18.5, 30, 34.5, '#5d636c', 1.8, 'stroke-linecap="round"');
    s += text(30, 52.8, code, { size: 4, fill: '#ffe7b0', weight: 700 });
    return s;
  },
  source: 'Generic panel potentiometer: outer pins = track ends, middle = wiper.',
  pinOrderVerified: true,
  resistive: true,
};

/* ------------------------------------------------------------------ Photoresistor */
export const ldrDef: ComponentDef = {
  type: 'ldr_gl5528',
  i18n: 'ldr',
  category: 'sensors',
  w: 30,
  h: 44,
  variant: 'GL5528 5 mm CdS photoresistor (non-polar)',
  pins: [pin('1', 'Terminal 1', 10, 40, 'passive', 'plug', { required: true }), pin('2', 'Terminal 2', 20, 40, 'passive', 'plug', { required: true })],
  render: () => {
    let s = leadPath('M12 21 L10 40', 1.6) + leadPath('M18 21 L20 40', 1.6);
    s += ellipse(15.6, 13, 11, 10, { fill: '#000', opacity: 0.18 });
    s += ellipse(15, 12, 11, 10, { fill: '#8c2c2a', stroke: '#5c1715', sw: 0.6 });
    s += ellipse(15, 12, 9.3, 8.4, { fill: '#e8e0d0', stroke: '#c9bfae', sw: 0.4 });
    s += path('M8.5 8 H20 a1.6 1.6 0 0 1 0 3.2 H10 a1.6 1.6 0 0 0 0 3.2 H20 a1.6 1.6 0 0 1 0 3.2 H9', { stroke: '#7a1d1b', sw: 1.1 });
    s += circle(8.8, 12, 1.2, { fill: 'url(#ih-metal)' }) + circle(21.2, 12, 1.2, { fill: 'url(#ih-metal)' });
    return s;
  },
  source: 'GL5528 datasheet (two-terminal, non-polarised).',
  pinOrderVerified: true,
  resistive: true,
};

/* ------------------------------------------------------------------ Buzzer */
export const buzzerDef: ComponentDef = {
  type: 'buzzer',
  i18n: 'buzzer',
  category: 'actuators',
  w: 50,
  h: 54,
  variant: '12 mm 5 V buzzer, pin pitch 7.6 mm; active = built-in oscillator, passive = needs tone signal',
  pins: [pin('pos', '+', 10, 50, 'passive', 'plug', { required: true }), pin('neg', '−', 40, 50, 'passive', 'plug', { required: true })],
  props: [
    {
      key: 'type',
      label: 'prop.buzzerType',
      type: 'select',
      default: 'active',
      options: [
        { value: 'active', label: 'prop.buzzer.active' },
        { value: 'passive', label: 'prop.buzzer.passive' },
      ],
    },
  ],
  render: (p) => {
    const active = str(p.type, 'active') === 'active';
    let s = lead(10, 38, 10, 50, 1.8) + lead(40, 38, 40, 50, 1.8);
    s += circle(26, 23, 23, { fill: '#000', opacity: 0.2 });
    s += circle(25, 22, 23, { fill: '#202124', stroke: '#050505', sw: 0.8 });
    s += circle(25, 22, 19, { fill: '#2b2c30', stroke: 'rgba(255,255,255,.07)', sw: 1 });
    if (active) {
      s += path('M8 22 a17 17 0 0 1 34 0 a17 17 0 0 1 -34 0', { fill: '#f4f4f1' });
      s += circle(25, 22, 3, { fill: '#202124' });
      s += text(25, 14.5, 'REMOVE SEAL', { size: 2.6, fill: '#2563eb', weight: 700 });
      s += text(25, 31.5, 'AFTER WASHING', { size: 2.6, fill: '#2563eb', weight: 700 });
      s += circle(37, 11, 3.4, { fill: 'none', stroke: '#2563eb', sw: 0.6 }) + text(37, 12.6, '+', { size: 5, fill: '#2563eb' });
    } else {
      s += circle(25, 22, 4.6, { fill: '#0a0a0b', stroke: '#3c3d42', sw: 0.6 });
      s += text(13, 12, '+', { size: 6, fill: '#9ca3af' });
    }
    s += text(10, 45, '+', { size: 5.5, fill: '#ef4444', weight: 800 });
    s += text(25, 49, active ? 'ACTIVE' : 'PASSIVE', { size: 3.2, fill: '#6b7280', weight: 700 });
    return s;
  },
  source: 'Generic 12 mm magnetic buzzer; "+" marked on case / longer lead.',
  pinOrderVerified: true,
};

/* ------------------------------------------------------------------ RGB LED */
export const rgbLedDef: ComponentDef = {
  type: 'rgb_led',
  i18n: 'rgbled',
  category: 'basic',
  w: 50,
  h: 54,
  variant: '5 mm 4-lead RGB LED, order R · COMMON (longest) · G · B',
  pins: (p) => {
    const ca = str(p.common, 'cathode') === 'anode';
    return [
      pin('r', 'R', 10, 50, 'passive', 'plug', { required: true }),
      pin('com', ca ? 'Common (+)' : 'Common (−)', 20, 50, 'passive', 'plug', { required: true, tags: [ca ? 'common-anode' : 'common-cathode'] }),
      pin('g', 'G', 30, 50, 'passive', 'plug'),
      pin('b', 'B', 40, 50, 'passive', 'plug'),
    ];
  },
  props: [
    {
      key: 'common',
      label: 'prop.rgbCommon',
      type: 'select',
      default: 'cathode',
      options: [
        { value: 'cathode', label: 'prop.common.cathode' },
        { value: 'anode', label: 'prop.common.anode' },
      ],
    },
  ],
  render: () => {
    let s = '';
    s += leadPath('M21 28 L10 42 L10 50', 1.6);
    s += leadPath('M23.5 28 L20 38 L20 50', 1.6);
    s += leadPath('M26.5 28 L30 42 L30 50', 1.6);
    s += leadPath('M29 28 L40 42 L40 50', 1.6);
    s += path('M14 23.5 H36 a1.5 1.5 0 0 1 1.5 1.5 V27 a1.5 1.5 0 0 1 -1.5 1.5 H14 Z', { fill: '#e9eef4', stroke: '#9aa6b5', sw: 0.6 });
    s += path('M15 24 V12 A10 10 0 0 1 35 12 V24 Z', { fill: 'url(#ih-dome-clear)', stroke: '#9aa6b5', sw: 0.7 });
    s += path('M18 9 Q21 4.6 25 4.3', { stroke: '#fff', sw: 1.5, opacity: 0.9, extra: 'stroke-linecap="round"' });
    s += circle(21, 18, 1.6, { fill: '#ef4444', opacity: 0.8 }) + circle(25, 16, 1.6, { fill: '#22c55e', opacity: 0.8 }) + circle(29, 18, 1.6, { fill: '#3b82f6', opacity: 0.8 });
    s += text(10, 45.5, 'R', { size: 3.6, fill: '#ef4444', weight: 800 }) + text(30, 45.5, 'G', { size: 3.6, fill: '#16a34a', weight: 800 }) + text(40, 45.5, 'B', { size: 3.6, fill: '#2563eb', weight: 800 });
    return s;
  },
  source: 'Common 5 mm RGB LED datasheets: lead order R, common (longest), G, B.',
  pinOrderVerified: true,
  ledLike: true,
};

/* ------------------------------------------------------------------ VS1838B */
export const vs1838bDef: ComponentDef = {
  type: 'ir_vs1838b',
  i18n: 'vs1838b',
  category: 'sensors',
  w: 40,
  h: 64,
  variant: 'VS1838B bare 3-pin IR receiver, facing the dome: OUT · GND · VCC',
  pins: [
    pin('out', 'OUT', 10, 60, 'output', 'plug', { required: true }),
    pin('gnd', 'GND', 20, 60, 'ground', 'plug', { required: true }),
    pin('vcc', 'VCC', 30, 60, 'power_in', 'plug', { required: true, vmax: 5.5 }),
  ],
  render: () => {
    let s = lead(13, 30, 10, 60, 1.6) + lead(20, 30, 20, 60, 1.6) + lead(27, 30, 30, 60, 1.6);
    s += rect(6, 4, 30, 28, { fill: '#000', opacity: 0.18, rx: 2 });
    s += rect(5, 2.5, 30, 28, { fill: 'url(#ih-metal)', rx: 2, stroke: '#6b7280', sw: 0.6 });
    s += rect(8.5, 6, 23, 21, { fill: '#17181b', rx: 1.5 });
    s += circle(20, 16.5, 8.2, { fill: '#2a2c31', stroke: '#4b5563', sw: 0.6 });
    s += path('M13.5 11 L26.5 22 M26.5 11 L13.5 22', { stroke: 'url(#ih-metal)', sw: 1.3 });
    s += path('M15.5 13.5 Q18 11 21.5 11.5', { stroke: '#fff', sw: 0.8, opacity: 0.5 });
    s += text(10, 38, 'OUT', { size: 3, fill: '#6b7280' }) + text(20, 38, 'G', { size: 3, fill: '#6b7280' }) + text(30, 38, 'V', { size: 3, fill: '#6b7280' });
    return s;
  },
  source: 'VS1838B datasheet: pin 1 OUT, pin 2 GND, pin 3 VCC (facing the receiving dome).',
  pinOrderVerified: true,
};

/* ------------------------------------------------------------------ 7-segment displays (no driver) */
const SEG_ON = '#ff3b30';
const SEG_OFF = '#3a3a3a';

function sevenSegBody(w: number, h: number, inner: string, label: string): string {
  let s = rect(1.5, 2.5, w, h, { fill: '#000', opacity: 0.18, rx: 1.5 });
  s += rect(0, 0, w, h, { fill: '#f1f1ef', rx: 1.5, stroke: '#c9cacc', sw: 0.6 });
  s += rect(3, 13.5, w - 6, h - 27, { fill: '#18191b', rx: 1 });
  s += inner;
  s += text(w / 2, h - 3.2, label, { size: 4.2, fill: '#8a8d93', weight: 600, ls: 0.4 });
  return s;
}

function pinPads(pins: PinDef[]): string {
  return pins.map((p) => rect(p.x - 2.6, p.y - 2.6, 5.2, 5.2, { fill: '#bfc4cb', stroke: '#7b818a', sw: 0.5, rx: 0.8 })).join('');
}

const seg5161Pins = (p: Record<string, PropValue>): PinDef[] => {
  const ca = str(p.common, 'cathode') === 'anode';
  const com: PinKind = 'passive';
  const segs: [string, string, number, number][] = [
    ['1', 'e', 10, 70],
    ['2', 'd', 20, 70],
    ['4', 'c', 40, 70],
    ['5', 'DP', 50, 70],
    ['6', 'b', 50, 10],
    ['7', 'a', 40, 10],
    ['9', 'f', 20, 10],
    ['10', 'g', 10, 10],
  ];
  return [
    ...segs.map(([n, s, x, y]) => pin(`p${n}`, `${n} · ${s}`, x, y, 'passive', 'plug')),
    pin('p3', `3 · COM ${ca ? '(+)' : '(−)'}`, 30, 70, com, 'plug', { required: true, tags: [ca ? 'common-anode' : 'common-cathode'] }),
    pin('p8', `8 · COM ${ca ? '(+)' : '(−)'}`, 30, 10, com, 'plug', { tags: [ca ? 'common-anode' : 'common-cathode'] }),
  ];
};

export const seg5161Def: ComponentDef = {
  type: 'seg7_5161as',
  i18n: 'seg5161',
  category: 'displays',
  w: 60,
  h: 80,
  variant: '5161AS 0.56" single digit, common cathode (5161BS = common anode), 10-pin DIP 0.6" rows',
  pins: seg5161Pins,
  internalNets: [['p3', 'p8']],
  props: [
    {
      key: 'common',
      label: 'prop.segVariant',
      type: 'select',
      default: 'cathode',
      options: [
        { value: 'cathode', label: '5161AS · common cathode' },
        { value: 'anode', label: '5161BS · common anode' },
      ],
    },
  ],
  render: (p) => {
    const pins = seg5161Pins(p);
    const label = str(p.common, 'cathode') === 'anode' ? '5161BS' : '5161AS';
    let inner = '';
    inner += circle(8, 20, 1.6, { fill: '#e5e7eb' });
    inner += sevenSegDigitWrapper(16, 19, 26, 42);
    return sevenSegBody(60, 80, inner, label) + pinPads(pins);
  },
  source: 'TOS5161 / 5161AS datasheet: a=7 b=6 c=4 d=2 e=1 f=9 g=10 DP=5, COM=3,8.',
  pinOrderVerified: true,
};

function sevenSegDigitWrapper(x: number, y: number, w: number, h: number, digit = '8'): string {
  return sevenSegDigit(x, y, w, h, SEG_ON, SEG_OFF, DIGIT_SEGMENTS[digit] ?? []);
}

const seg5641Pins = (): PinDef[] => {
  const bottom: [string, string][] = [
    ['1', 'E'],
    ['2', 'D'],
    ['3', 'DP'],
    ['4', 'C'],
    ['5', 'G'],
    ['6', 'D4'],
  ];
  const top: [string, string][] = [
    ['12', 'D1'],
    ['11', 'A'],
    ['10', 'F'],
    ['9', 'D2'],
    ['8', 'D3'],
    ['7', 'B'],
  ];
  return [
    ...bottom.map(([n, l], i) => pin(`p${n}`, `${n} · ${l}`, 70 + i * 10, 70, 'passive', 'plug', l.startsWith('D') && l.length === 2 && l !== 'DP' ? { tags: ['digit-common'] } : {})),
    ...top.map(([n, l], i) => pin(`p${n}`, `${n} · ${l}`, 70 + i * 10, 10, 'passive', 'plug', l.startsWith('D') && l.length === 2 ? { tags: ['digit-common'] } : {})),
  ];
};

export const seg5641Def: ComponentDef = {
  type: 'seg7_5641as',
  i18n: 'seg5641',
  category: 'displays',
  w: 190,
  h: 80,
  variant: '5641AS / 5461AS 0.56" 4-digit, common cathode, 12-pin DIP 0.6" rows (D1–D4 = digit cathodes)',
  pins: seg5641Pins,
  render: () => {
    let inner = '';
    for (let i = 0; i < 4; i++) inner += sevenSegDigitWrapper(22 + i * 40, 19, 24, 42);
    return sevenSegBody(190, 80, inner, '5461AS') + pinPads(seg5641Pins());
  },
  source: 'KYX-5461AS / 5461AS pin table: 1 E, 2 D, 3 DP, 4 C, 5 G, 6 D4, 7 B, 8 D3, 9 D2, 10 F, 11 A, 12 D1.',
  pinOrderVerified: true,
};

/* ------------------------------------------------------------------ 1088AS 8x8 matrix */
/** Matrix pin → row/column (Arduino RowColumnScanning table; row cathode / column anode). */
export const MATRIX_1088_MAP: Record<number, string> = {
  1: 'R5',
  2: 'R7',
  3: 'C2',
  4: 'C3',
  5: 'R8',
  6: 'C5',
  7: 'R6',
  8: 'R3',
  9: 'R1',
  10: 'C4',
  11: 'C6',
  12: 'R4',
  13: 'C1',
  14: 'R2',
  15: 'C7',
  16: 'C8',
};

const matrixPins = (): PinDef[] => {
  const pins: PinDef[] = [];
  for (let i = 1; i <= 8; i++) pins.push(pin(`p${i}`, `${i} · ${MATRIX_1088_MAP[i]}`, 30 + (i - 1) * 10, 120, 'passive', 'plug'));
  for (let i = 9; i <= 16; i++) pins.push(pin(`p${i}`, `${i} · ${MATRIX_1088_MAP[i]}`, 100 - (i - 9) * 10, 10, 'passive', 'plug'));
  return pins;
};

export const matrix1088Def: ComponentDef = {
  type: 'matrix_1088as',
  i18n: 'matrix1088',
  category: 'displays',
  w: 130,
  h: 130,
  variant: '1088AS 32 × 32 mm 8×8, 3 mm dots, row cathode / column anode, 16 pins (pin 1 on the marked side)',
  pins: matrixPins,
  render: () => {
    let s = rect(1.5, 2.5, 130, 130, { fill: '#000', opacity: 0.18, rx: 1.5 });
    s += rect(0, 0, 130, 130, { fill: '#f1f1ef', rx: 1.5, stroke: '#c9cacc', sw: 0.6 });
    s += rect(3, 15, 124, 100, { fill: '#17181a', rx: 1 });
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) s += circle(13 + c * 14.8, 21.5 + r * 12.3, 5, { fill: '#e9e6dc', stroke: '#c8c3b5', sw: 0.4 });
    s += text(65, 126, '1088AS', { size: 4.5, fill: '#8a8d93', weight: 600, ls: 0.5 });
    s += text(22, 126, '1', { size: 4, fill: '#8a8d93' });
    return s + pinPads(matrixPins());
  },
  source: 'Arduino "Row-Column Scanning" matrix pin table and 1088AS datasheet (row cathode, column anode). Row spacing drawn approximately.',
  pinOrderVerified: true,
};
