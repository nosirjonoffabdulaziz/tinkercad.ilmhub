import type { ComponentDef, PinDef, PropValue } from '../../types';
import { chip, circle, ellipse, femaleHeader, line, malePin, maleRowSide, path, pcb, rect, screwTerminal, smd, smdLed, text } from '../art/kit';
import { pin } from './basic';

const str = (v: PropValue | undefined, d: string) => (typeof v === 'string' ? v : d);

/* --------------------------------------------- Servo SG90 */
export const servoDef: ComponentDef = {
  type: 'servo_sg90',
  i18n: 'servo',
  category: 'actuators',
  w: 210,
  h: 80,
  variant: 'TowerPro SG90 9 g micro servo, 3-wire female connector: brown GND, red +5 V, orange signal (PWM 50 Hz)',
  pins: [
    pin('GND', 'GND (brown)', 20, 30, 'ground', 'socket', { required: true }),
    pin('VCC', 'VCC (red, 4.8–6 V)', 20, 40, 'power_in', 'socket', { required: true, vmax: 6 }),
    pin('SIG', 'SIGNAL (orange)', 20, 50, 'input', 'socket', { required: true, tags: ['PWM 50 Hz, 1–2 ms'] }),
  ],
  render: () => {
    let s = '';
    s += path('M30 30 C 60 30 60 36 92 36', { stroke: '#6b3d1f', sw: 3.2 });
    s += path('M30 40 C 60 40 60 40 92 40', { stroke: '#d9272e', sw: 3.2 });
    s += path('M30 50 C 60 50 60 44 92 44', { stroke: '#f08a1c', sw: 3.2 });
    s += femaleHeader([30, 40, 50], 20, false);
    s += rect(14, 24, 12, 32, { fill: '#1b1b1d', rx: 1.5 });
    for (const y of [30, 40, 50]) s += rect(17.8, y - 2.2, 4.4, 4.4, { fill: '#050506', stroke: '#c9a43a', sw: 0.6 });
    // body (top view) with ears
    s += rect(84, 14, 124, 56, { fill: '#000', opacity: 0.18, rx: 3 });
    s += rect(82, 18, 126, 44, { fill: 'url(#ih-servo)', rx: 3, opacity: 0.95, stroke: '#16288a', sw: 0.8 });
    s += rect(98, 12, 92, 56, { fill: 'url(#ih-servo)', rx: 3, stroke: '#16288a', sw: 0.8 });
    s += circle(89, 40, 3.2, { fill: '#e8eefc' }) + circle(201, 40, 3.2, { fill: '#e8eefc' });
    s += circle(168, 40, 20, { fill: '#2b48c2', stroke: '#16288a', sw: 0.8 });
    // horn
    s += path('M168 16 l6 22 l-6 26 l-6 -26 z', { fill: '#f7f7f5', stroke: '#c9ccd1', sw: 0.6 });
    s += circle(168, 40, 8, { fill: '#f7f7f5', stroke: '#c9ccd1', sw: 0.6 }) + circle(168, 40, 2.6, { fill: '#9ca3af' });
    for (const y of [22, 28, 52, 58]) s += circle(168, y, 1.3, { fill: '#c9ccd1' });
    s += rect(104, 26, 44, 28, { fill: '#111', rx: 1 }) + rect(106, 28, 40, 24, { fill: 'none', stroke: '#d4b25a', sw: 0.6 });
    s += text(126, 36, 'TOWER PRO', { size: 4.2, fill: '#e9d38f', weight: 700 }) + text(126, 43, 'Micro Servo 9g', { size: 3.6, fill: '#e9d38f' }) + text(126, 50, 'SG90', { size: 4.4, fill: '#e9d38f', weight: 800 });
    return s;
  },
  source: 'TowerPro SG90 datasheet: brown = GND, red = +5 V, orange = PWM.',
  pinOrderVerified: true,
};

/* --------------------------------------------- ULN2003 driver board */
const ulnPins: PinDef[] = [
  pin('IN1', 'IN1', 60, 10, 'input', 'plug', { required: true }),
  pin('IN2', 'IN2', 70, 10, 'input', 'plug', { required: true }),
  pin('IN3', 'IN3', 80, 10, 'input', 'plug', { required: true }),
  pin('IN4', 'IN4', 90, 10, 'input', 'plug', { required: true }),
  pin('GND', '− (GND)', 10, 60, 'ground', 'plug', { required: true }),
  pin('VCC', '+ (5–12 V)', 10, 70, 'power_in', 'plug', { required: true, vmax: 12 }),
  pin('OUT1', 'OUT1 · A (blue)', 40, 110, 'output', 'plug'),
  pin('OUT2', 'OUT2 · B (pink)', 50, 110, 'output', 'plug'),
  pin('OUT3', 'OUT3 · C (yellow)', 60, 110, 'output', 'plug'),
  pin('OUT4', 'OUT4 · D (orange)', 70, 110, 'output', 'plug'),
  pin('COM', 'COM (red, +)', 80, 110, 'power_out', 'plug', { tags: ['= + supply'] }),
];

export const uln2003Def: ComponentDef = {
  type: 'uln2003_driver',
  i18n: 'uln2003',
  category: 'actuators',
  w: 140,
  h: 130,
  variant: 'ULN2003A stepper driver board: IN1–IN4, − / + (5–12 V) with ON/OFF jumper, 5-pin motor socket, LEDs A–D',
  pins: ulnPins,
  internalNets: [['VCC', 'COM']],
  render: () => {
    let s = pcb(0, 0, 140, 130, { color: '#1f9b48', holes: [[9, 9, 3.6], [131, 9, 3.6], [9, 121, 3.6], [131, 121, 3.6]] });
    for (const p of ulnPins.slice(0, 4)) s += malePin(p.x, p.y);
    ['IN1', 'IN2', 'IN3', 'IN4'].forEach((l, i) => (s += text(61.4 + i * 10, 18, l, { size: 3.2, fill: '#fff', rot: -90, anchor: 'end' })));
    s += malePin(10, 60) + malePin(10, 70) + malePin(20, 60) + malePin(20, 70);
    s += rect(15, 55, 10, 20, { fill: '#202124', rx: 1, opacity: 0.95 }) + text(30, 48, '5–12V', { size: 3.6, fill: '#fff', anchor: 'start' });
    s += text(4, 62, '−', { size: 5, fill: '#fff', anchor: 'start' }) + text(4, 72, '+', { size: 5, fill: '#fff', anchor: 'start' });
    s += chip(46, 30, 76, 20, 8, 'ULN2003AN', false, true);
    // motor socket (white shroud) around OUT pins
    s += rect(32, 100, 56, 18, { fill: '#f3f3f0', rx: 1.5, stroke: '#c9cbcf', sw: 0.6 });
    s += rect(35, 103, 50, 8, { fill: '#e3e4e1' });
    for (const p of ulnPins.slice(6)) s += rect(p.x - 1.4, p.y - 1.4, 2.8, 2.8, { fill: 'url(#ih-gold)' });
    for (let i = 0; i < 4; i++) {
      s += circle(100 + (i % 2) * 18, 70 + Math.floor(i / 2) * 18, 6.5, { fill: '#f3f5f8', stroke: '#c9ccd1', sw: 0.6, opacity: 0.85 });
      s += circle(100 + (i % 2) * 18, 70 + Math.floor(i / 2) * 18, 2.4, { fill: '#ef4444', opacity: 0.8 });
      s += text(92 + (i % 2) * 18, 64 + Math.floor(i / 2) * 18, 'ABCD'[i], { size: 3.6, fill: '#fff' });
    }
    for (let i = 0; i < 4; i++) s += smd(34 + i * 8, 62, 5, 10, '#d8c49a', true);
    s += ellipse(36, 88, 6, 4, { fill: '#e0a82e', stroke: '#9c721a', sw: 0.5 });
    return s;
  },
  source: 'ULN2003 driver board documentation: IN1→blue, IN2→pink, IN3→yellow, IN4→orange, red = + common.',
  pinOrderVerified: true,
};

/* --------------------------------------------- 28BYJ-48 stepper motor */
const motorWires: [string, string, string][] = [
  ['BLUE', 'Blue · coil A', '#2563eb'],
  ['PINK', 'Pink · coil B', '#f472b6'],
  ['YELLOW', 'Yellow · coil C', '#facc15'],
  ['ORANGE', 'Orange · coil D', '#f97316'],
  ['RED', 'Red · common (+5 V)', '#dc2626'],
];

export const stepperDef: ComponentDef = {
  type: 'stepper_28byj48',
  i18n: 'stepper',
  category: 'actuators',
  w: 245,
  h: 150,
  variant: '28BYJ-48 5 V unipolar geared stepper (64:1), 5-wire JST-XH plug: blue, pink, yellow, orange, red',
  pins: motorWires.map(([id, label], i) =>
    pin(id, label, 20 + i * 10, 140, id === 'RED' ? 'power_in' : 'passive', 'socket', { required: true, vmax: id === 'RED' ? 5.5 : undefined }),
  ),
  render: () => {
    let s = '';
    motorWires.forEach(([, , c], i) => {
      s += path(`M${20 + i * 10} 132 C ${20 + i * 10} 100 ${100} ${92 + i * 2} ${118} ${70 + i * 3}`, { stroke: c, sw: 2.6 });
    });
    s += rect(12, 126, 56, 20, { fill: '#f3f3f0', rx: 1.5, stroke: '#c9cbcf', sw: 0.6 });
    for (let i = 0; i < 5; i++) s += rect(17.8 + i * 10, 137.8, 4.4, 4.4, { fill: '#2a2b2f' });
    // ears
    s += path('M108 75 h132', { stroke: 'url(#ih-metal)', sw: 18, extra: 'stroke-linecap="round"' });
    s += circle(108 - 0, 75, 3.4, { fill: '#e8ecf1', stroke: '#6b7280', sw: 0.6 });
    s += circle(240 - 8, 75, 3.4, { fill: '#e8ecf1', stroke: '#6b7280', sw: 0.6 });
    s += circle(171, 77, 55, { fill: '#000', opacity: 0.2 });
    s += circle(170, 75, 55, { fill: 'url(#ih-stepper)', stroke: '#7f8791', sw: 1 });
    s += circle(170, 75, 46, { fill: 'none', stroke: 'rgba(0,0,0,.12)', sw: 1 });
    s += rect(108, 58, 24, 34, { fill: '#2550c9', rx: 3 });
    s += circle(170, 46, 9, { fill: '#c9ced6', stroke: '#7f8791', sw: 0.8 }) + rect(167, 39, 6, 14, { fill: '#a3aab4', rx: 1 });
    s += text(172, 76, 'STEP MOTOR', { size: 7, fill: '#2b6a35', weight: 700 }) + text(172, 87, '28BYJ-48', { size: 7, fill: '#2b6a35', weight: 700 });
    s += text(172, 98, '5V DC', { size: 6, fill: '#2b6a35', weight: 700 });
    return s;
  },
  source: '28BYJ-48 datasheet / ULN2003 board docs: blue, pink, yellow, orange coils; red common +5 V.',
  pinOrderVerified: true,
};

/* --------------------------------------------- Relay module (KY-019 style) */
export const relayDef: ComponentDef = {
  type: 'relay_ky019',
  i18n: 'relay',
  category: 'actuators',
  w: 160,
  h: 110,
  variant: 'KY-019 style 1-channel 5 V relay (SRD-05VDC-SL-C), control header S · + · −; contacts NC/COM/NO',
  pins: [
    pin('S', 'S (signal)', 10, 40, 'input', 'plug', { required: true, tags: ['HIGH = relay on (KY-019)'] }),
    pin('VCC', '+ (5 V)', 10, 50, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('GND', '− (GND)', 10, 60, 'ground', 'plug', { required: true }),
    pin('NC', 'NC', 150, 30, 'passive', 'none', { tags: ['low-voltage use only in this app'] }),
    pin('COM', 'COM', 150, 50, 'passive', 'none', { tags: ['low-voltage use only in this app'] }),
    pin('NO', 'NO', 150, 70, 'passive', 'none', { tags: ['low-voltage use only in this app'] }),
  ],
  render: () => {
    let s = pcb(16, 0, 144, 110, { color: '#17181b', holes: [[28, 12, 5], [28, 98, 5], [146, 98, 5]] });
    s += maleRowSide(10, [40, 50, 60], 'left', 12);
    s += text(22, 41.6, 'S', { size: 4.4, fill: '#fff', anchor: 'start' }) + text(22, 51.6, '+', { size: 4.4, fill: '#fff', anchor: 'start' }) + text(22, 61.6, '−', { size: 4.4, fill: '#fff', anchor: 'start' });
    s += rect(52, 8, 76, 64, { fill: '#000', opacity: 0.2, rx: 2 });
    s += rect(50, 6, 76, 64, { fill: '#2a6fd6', rx: 2, stroke: '#1b4fa3', sw: 0.8 });
    s += text(88, 24, 'SONGLE', { size: 5.4, fill: '#e6efff', weight: 700 });
    s += text(88, 38, 'SRD-05VDC-SL-C', { size: 5, fill: '#e6efff', weight: 700 });
    s += text(88, 50, '10A 250VAC 10A 30VDC', { size: 3.4, fill: '#e6efff' });
    s += screwTerminal(134, 20, 3, 20, true);
    s += text(130, 31.5, 'NC', { size: 3.6, fill: '#fff', anchor: 'end' }) + text(130, 51.5, 'COM', { size: 3.6, fill: '#fff', anchor: 'end' }) + text(130, 71.5, 'NO', { size: 3.6, fill: '#fff', anchor: 'end' });
    s += smdLed(40, 78, '#ef4444') + smd(56, 80, 8, 4) + rect(74, 78, 18, 7, { fill: '#232326', rx: 1 });
    s += rect(98, 80, 22, 7, { fill: '#3b3b3f', rx: 3.5 }) + line(104, 80, 104, 87, '#c9ccd1', 1.4);
    s += text(88, 104, 'KY-019 · 5V', { size: 4, fill: '#9ca3af' });
    return s;
  },
  source: 'KY-019 documentation (S, +, −) and Songle SRD-05VDC-SL-C datasheet. Screw-terminal order differs between boards — follow the silkscreen.',
  pinOrderVerified: true,
};

/* --------------------------------------------- 9 V battery + snap connector */
const battPins = (p: Record<string, PropValue>): PinDef[] => {
  const barrel = str(p.end, 'barrel') === 'barrel';
  return barrel
    ? [
        pin('POS', '+9 V (plug centre)', 270, 40, 'power_out', 'plug', { voltage: 9, tags: ['5.5 × 2.1 mm, centre positive'] }),
        pin('NEG', '− (plug sleeve)', 270, 54, 'ground', 'plug'),
      ]
    : [pin('POS', '+9 V (red lead)', 250, 30, 'power_out', 'plug', { voltage: 9 }), pin('NEG', '− (black lead)', 250, 60, 'ground', 'plug')];
};

export const batteryDef: ComponentDef = {
  type: 'battery_9v_connector',
  i18n: 'battery9v',
  category: 'power',
  w: 280,
  h: 90,
  variant: '6F22 9 V battery with snap clip; end: 5.5 × 2.1 mm DC barrel plug (centre +) or bare leads',
  pins: battPins,
  props: [
    {
      key: 'end',
      label: 'prop.cableEnd',
      type: 'select',
      default: 'barrel',
      options: [
        { value: 'barrel', label: 'prop.end.barrel' },
        { value: 'leads', label: 'prop.end.leads' },
      ],
    },
  ],
  render: (p) => {
    const barrel = str(p.end, 'barrel') === 'barrel';
    let s = rect(3, 14, 140, 70, { fill: '#000', opacity: 0.2, rx: 4 });
    s += rect(0, 10, 140, 70, { fill: 'url(#ih-battery)', rx: 4, stroke: '#000', sw: 0.8 });
    s += rect(8, 22, 92, 46, { fill: '#e8b322', rx: 2 });
    s += text(54, 52, '9V', { size: 20, fill: '#111', weight: 800 });
    s += rect(140, 18, 26, 54, { fill: '#1d1d1f', rx: 6 });
    s += circle(153, 34, 7, { fill: 'url(#ih-metal)', stroke: '#6b7280', sw: 0.6 }) + circle(153, 56, 7, { fill: 'url(#ih-metal)', stroke: '#6b7280', sw: 0.6 });
    s += text(153, 37, '+', { size: 7, fill: '#111' });
    if (barrel) {
      s += path('M166 40 C 200 40 210 40 236 42', { stroke: '#d9272e', sw: 3 }) + path('M166 50 C 200 50 210 50 236 52', { stroke: '#111', sw: 3 });
      s += rect(232, 36, 24, 22, { fill: '#18181a', rx: 3 });
      s += rect(256, 39, 14, 16, { fill: 'url(#ih-metal)', rx: 1, stroke: '#6b7280', sw: 0.6 });
      s += circle(270, 47, 2.2, { fill: '#333' });
    } else {
      s += path('M166 40 C 200 40 220 30 244 30', { stroke: '#d9272e', sw: 3 }) + path('M166 50 C 200 50 220 60 244 60', { stroke: '#111', sw: 3 });
      s += line(243, 30, 251, 30, 'url(#ih-metal)', 2.4, 'stroke-linecap="round"') + line(243, 60, 251, 60, 'url(#ih-metal)', 2.4, 'stroke-linecap="round"');
    }
    return s;
  },
  source: 'IEC 6F22 9 V battery; 5.5 × 2.1 mm plug, centre positive (Arduino UNO DC jack, 7–12 V recommended).',
  pinOrderVerified: true,
};
