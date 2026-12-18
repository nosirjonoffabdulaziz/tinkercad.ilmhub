import type { ComponentDef, PinDef, PropValue } from '../../types';
import { chip, circle, crystal, ellipse, line, path, pcb, rect, smd, smdLed, text } from '../art/kit';
import { pin } from './basic';

/*
 * Original vector artwork for the modules of the IlmHub kit (drawn from the real boards, no copied images).
 * 10 units = 2.54 mm. Header pins that plug into a breadboard sit on a 10-unit pitch; the pin point is the
 * tip of the leg so the part drops straight into breadboard holes.
 */

const W = '#ffffff';
const GREEN = '#1d8a4a';

/** Male header along the bottom edge: plastic bar on the board, gold legs down to y = tip. */
function headerDown(xs: number[], board: number, tip: number): string {
  if (!xs.length) return '';
  const a = Math.min(...xs) - 5;
  const b = Math.max(...xs) + 5;
  let s = rect(a, board - 6, b - a, 9, { fill: '#1d1d20', rx: 1, stroke: '#000', sw: 0.4 });
  for (const x of xs) {
    s += rect(x - 1.4, board + 2, 2.8, tip - board - 2, { fill: 'url(#ih-gold)', rx: 0.7, stroke: '#9b7a35', sw: 0.3 });
    s += rect(x - 1.6, board - 3.2, 3.2, 3.2, { fill: 'url(#ih-gold)', stroke: 'rgba(0,0,0,.35)', sw: 0.3 });
  }
  return s;
}

/** Male header along the left edge: legs point left to x = tip. */
function headerLeft(ys: number[], board: number, tip: number): string {
  if (!ys.length) return '';
  const a = Math.min(...ys) - 5;
  const b = Math.max(...ys) + 5;
  let s = rect(board - 3, a, 9, b - a, { fill: '#1d1d20', rx: 1, stroke: '#000', sw: 0.4 });
  for (const y of ys) {
    s += rect(tip, y - 1.4, board - 3 - tip, 2.8, { fill: 'url(#ih-gold)', rx: 0.7, stroke: '#9b7a35', sw: 0.3 });
    s += rect(board, y - 1.6, 3.2, 3.2, { fill: 'url(#ih-gold)', stroke: 'rgba(0,0,0,.35)', sw: 0.3 });
  }
  return s;
}

/** Male header along the right edge: legs point right to x = tip. */
function headerRight(ys: number[], board: number, tip: number): string {
  if (!ys.length) return '';
  const a = Math.min(...ys) - 5;
  const b = Math.max(...ys) + 5;
  let s = rect(board - 6, a, 9, b - a, { fill: '#1d1d20', rx: 1, stroke: '#000', sw: 0.4 });
  for (const y of ys) {
    s += rect(board + 3, y - 1.4, tip - board - 3, 2.8, { fill: 'url(#ih-gold)', rx: 0.7, stroke: '#9b7a35', sw: 0.3 });
    s += rect(board - 3.2, y - 1.6, 3.2, 3.2, { fill: 'url(#ih-gold)', stroke: 'rgba(0,0,0,.35)', sw: 0.3 });
  }
  return s;
}

const labelsAbove = (items: [number, string][], y: number, fill = W, size = 3.6) =>
  items.map(([x, l]) => text(x + size * 0.35, y, l, { size, fill, rot: -90, anchor: 'start', weight: 700 })).join('');

const trimmer = (cx: number, cy: number, r = 7, body = '#2f6fdb') =>
  rect(cx - r, cy - r, r * 2, r * 2, { fill: body, rx: 1.2, stroke: 'rgba(0,0,0,.4)', sw: 0.5 }) +
  circle(cx, cy, r * 0.72, { fill: '#e8edf3', stroke: '#8b95a3', sw: 0.5 }) +
  path(`M${cx - r * 0.45} ${cy}h${r * 0.9}M${cx} ${cy - r * 0.45}v${r * 0.9}`, { stroke: '#5b6573', sw: 1.1 });

/* ====================================================================== PIR HC-SR501 */
const PIR_PINS = [50, 60, 70];
export const pirDef: ComponentDef = {
  type: 'pir_hcsr501',
  i18n: 'pir',
  category: 'sensors',
  w: 120,
  h: 112,
  variant: 'HC-SR501 PIR motion sensor (Fresnel dome), 4.5–20 V, OUT high = 3.3 V, pins VCC · OUT · GND',
  pins: [
    pin('VCC', 'VCC (5–20 V)', 50, 112, 'power_in', 'plug', { required: true, vmax: 20 }),
    pin('OUT', 'OUT (3.3 V when motion)', 60, 112, 'output', 'plug', { required: true }),
    pin('GND', 'GND', 70, 112, 'ground', 'plug', { required: true }),
  ],
  render: () => {
    let s = pcb(0, 0, 120, 98, { color: GREEN, holes: [[7, 49, 3.2], [113, 49, 3.2]] });
    // trimmers seen at the front edge (Sx sensitivity, Tx delay)
    s += trimmer(20, 86, 6.5, '#f08a1c') + trimmer(100, 86, 6.5, '#f08a1c');
    s += text(20, 77, 'Sx', { size: 3.4, fill: W }) + text(100, 77, 'Tx', { size: 3.4, fill: W });
    // square lens base + dome
    s += rect(15, 3, 90, 78, { fill: '#000', opacity: 0.18, rx: 6 });
    s += rect(14, 1, 90, 78, { fill: '#f4f5f2', rx: 6, stroke: '#d2d4cf', sw: 0.7 });
    s += circle(60, 41, 37, { fill: '#000', opacity: 0.08 });
    s += circle(59, 39, 37, { fill: 'url(#ih-dome-clear)', stroke: '#c9cfd6', sw: 0.8 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      s += line(59 + Math.cos(a) * 12, 39 + Math.sin(a) * 12, 59 + Math.cos(a) * 36, 39 + Math.sin(a) * 36, '#c3cad3', 0.7);
    }
    s += circle(59, 39, 24, { stroke: '#c3cad3', sw: 0.7 }) + circle(59, 39, 12, { fill: '#eef2f6', stroke: '#c3cad3', sw: 0.7 });
    s += ellipse(48, 27, 10, 6, { fill: W, opacity: 0.55 });
    s += headerDown(PIR_PINS, 98, 112);
    s += text(50, 93.5, 'VCC', { size: 3.2, fill: W, weight: 800 }) + text(60, 93.5, 'OUT', { size: 3.2, fill: W, weight: 800 }) + text(70, 93.5, 'GND', { size: 3.2, fill: W, weight: 800 });
    return s;
  },
  source: 'HC-SR501 datasheet / board silkscreen (dome up, pins at the bottom): VCC, OUT, GND; 4.5–20 V; OUT high level 3.3 V.',
  pinOrderVerified: true,
};

/* ====================================================================== MQ-2 gas sensor module */
export const mq2Def: ComponentDef = {
  type: 'mq2_gas',
  i18n: 'mq2',
  category: 'sensors',
  w: 90,
  h: 136,
  variant: 'MQ-2 smoke / LPG / gas sensor on FC-22 board (LM393 comparator), pins A0 · D0 · GND · VCC, 5 V',
  pins: [
    pin('AO', 'A0 (analog)', 30, 136, 'analog', 'plug', { required: true }),
    pin('DO', 'D0 (digital, LOW = gas)', 40, 136, 'output', 'plug'),
    pin('GND', 'GND', 50, 136, 'ground', 'plug', { required: true }),
    pin('VCC', 'VCC (5 V)', 60, 136, 'power_in', 'plug', { required: true, vmax: 5.5 }),
  ],
  render: () => {
    let s = pcb(0, 0, 90, 122, { color: '#1f5aa8', holes: [[8, 8, 3.4], [82, 8, 3.4], [8, 114, 3.4], [82, 114, 3.4]] });
    // sensor can: bakelite base, steel ring, mesh cap
    s += circle(46, 46, 40, { fill: '#000', opacity: 0.2 });
    s += circle(45, 44, 40, { fill: '#c5c9ce', stroke: '#8b9199', sw: 0.8 });
    s += circle(45, 44, 34, { fill: 'url(#ih-chrome)', stroke: '#6b7280', sw: 0.8 });
    s += circle(45, 44, 28, { fill: 'url(#ih-mesh)', stroke: '#4b5563', sw: 1 });
    s += circle(45, 44, 28, { fill: 'url(#ih-dome-clear)', opacity: 0.25 });
    s += text(45, 82, 'MQ-2', { size: 5, fill: '#1f2937', weight: 800 });
    // comparator, pot and LEDs
    s += chip(14, 92, 18, 12, 4, 'LM393');
    s += trimmer(68, 98, 6.5);
    s += smdLed(40, 93, '#ef4444') + smdLed(40, 101, '#22c55e');
    s += text(53, 96, 'PWR', { size: 2.8, fill: W, anchor: 'start' }) + text(53, 104, 'D0', { size: 2.8, fill: W, anchor: 'start' });
    s += headerDown([30, 40, 50, 60], 122, 136);
    s += text(30, 117.5, 'A0', { size: 3.2, fill: W, weight: 800 }) + text(40, 117.5, 'D0', { size: 3.2, fill: W, weight: 800 });
    s += text(50, 117.5, 'GND', { size: 3, fill: W, weight: 800 }) + text(60, 117.5, 'VCC', { size: 3, fill: W, weight: 800 });
    return s;
  },
  source: 'FC-22 / MQ-2 module silkscreen: A0, D0, GND, VCC (5 V); D0 from LM393 comparator, threshold set by the blue trimmer.',
  pinOrderVerified: true,
};

/* ====================================================================== Soil moisture sensor (module + probe) */
export const soilDef: ComponentDef = {
  type: 'soil_moisture',
  i18n: 'soil',
  category: 'sensors',
  w: 300,
  h: 112,
  variant: 'Soil moisture sensor: YL-69 / FC-28 fork probe + LM393 comparator board, pins A0 · D0 · GND · VCC',
  pins: [
    pin('AO', 'A0 (analog: wet → lower)', 25, 112, 'analog', 'plug', { required: true }),
    pin('DO', 'D0 (digital)', 35, 112, 'output', 'plug'),
    pin('GND', 'GND', 45, 112, 'ground', 'plug', { required: true }),
    pin('VCC', 'VCC (3.3–5 V)', 55, 112, 'power_in', 'plug', { required: true, vmax: 5.5 }),
  ],
  render: () => {
    // probe (fork) on the right
    let s = rect(148, 22, 40, 64, { fill: '#000', opacity: 0.15, rx: 3 });
    s += rect(146, 20, 40, 64, { fill: '#1e1f22', rx: 3 });
    s += rect(150, 36, 10, 16, { fill: '#f3f3f0', rx: 1 }) + rect(152, 40, 2.4, 2.4, { fill: 'url(#ih-gold)' }) + rect(156, 46, 2.4, 2.4, { fill: 'url(#ih-gold)' });
    s += text(176, 30, 'YL-69', { size: 4.2, fill: '#d1d5db', weight: 700 });
    for (const y of [26, 62]) {
      s += path(`M186 ${y} H284 L298 ${y + 8} L284 ${y + 16} H186 Z`, { fill: '#1d6b3c', stroke: '#0f3d22', sw: 0.6 });
      s += rect(188, y + 5.5, 92, 5, { fill: 'url(#ih-gold)', rx: 2.5 });
      for (let i = 0; i < 7; i++) s += circle(196 + i * 13, y + 8, 2.4, { fill: '#e7c66b', stroke: '#9b7a35', sw: 0.4 });
    }
    // module board
    s += pcb(0, 0, 80, 98, { color: '#1f5aa8', holes: [[8, 8, 3.2], [72, 8, 3.2]] });
    s += rect(52, 26, 16, 22, { fill: '#202124', rx: 1 }) + rect(56, 30, 3, 3, { fill: 'url(#ih-gold)' }) + rect(56, 40, 3, 3, { fill: 'url(#ih-gold)' });
    s += text(73, 33, '+', { size: 5, fill: W }) + text(73, 44, '−', { size: 5, fill: W });
    s += chip(14, 52, 20, 12, 4, 'LM393');
    s += trimmer(26, 30, 8);
    s += smdLed(46, 60, '#ef4444') + smdLed(46, 68, '#22c55e');
    s += text(55, 63, 'PWR', { size: 2.8, fill: W, anchor: 'start' }) + text(55, 71, 'D0', { size: 2.8, fill: W, anchor: 'start' });
    // probe cable (+ red, − black)
    s += path('M60 31 C 100 31, 110 40, 150 42', { stroke: '#d32626', sw: 2.6 });
    s += path('M60 42 C 100 46, 112 52, 150 48', { stroke: '#1f1f22', sw: 2.6 });
    s += headerDown([25, 35, 45, 55], 98, 112);
    s += text(25, 93.5, 'A0', { size: 3.2, fill: W, weight: 800 }) + text(35, 93.5, 'D0', { size: 3.2, fill: W, weight: 800 });
    s += text(45, 93.5, 'GND', { size: 3, fill: W, weight: 800 }) + text(55, 93.5, 'VCC', { size: 3, fill: W, weight: 800 });
    return s;
  },
  source: 'FC-28 / YL-69 soil moisture kit silkscreen: A0, D0, GND, VCC; probe connects to the two-pin + / − socket.',
  pinOrderVerified: true,
};

/* ====================================================================== HC-05 Bluetooth */
export const hc05Def: ComponentDef = {
  type: 'hc05_bluetooth',
  i18n: 'hc05',
  category: 'input',
  w: 70,
  h: 162,
  variant: 'HC-05 Bluetooth 2.0 SPP module on 6-pin base board: STATE · RXD · TXD · GND · VCC · EN; RXD is 3.3 V logic',
  pins: [
    pin('STATE', 'STATE', 10, 162, 'output', 'plug'),
    pin('RXD', 'RXD (3.3 V logic in)', 20, 162, 'input', 'plug', { required: true, tags: ['3.3 V logic'] }),
    pin('TXD', 'TXD (out)', 30, 162, 'output', 'plug', { required: true }),
    pin('GND', 'GND', 40, 162, 'ground', 'plug', { required: true }),
    pin('VCC', 'VCC (3.6–6 V)', 50, 162, 'power_in', 'plug', { required: true, vmax: 6 }),
    pin('EN', 'EN (KEY)', 60, 162, 'input', 'plug'),
  ],
  render: () => {
    let s = pcb(0, 0, 70, 148, { color: '#1e5fae', rx: 2.5 });
    // module (green) with antenna
    s += rect(5, 4, 60, 104, { fill: '#2f8a4e', rx: 1.5, stroke: '#1b5e33', sw: 0.6 });
    s += path('M12 10 h46 v6 h-40 v6 h40 v6 h-40 v6 h40', { stroke: '#e1b850', sw: 2.2 });
    for (let i = 0; i < 12; i++) {
      s += rect(3, 46 + i * 5, 4, 2.6, { fill: 'url(#ih-gold)' }) + rect(63, 46 + i * 5, 4, 2.6, { fill: 'url(#ih-gold)' });
    }
    s += rect(18, 50, 34, 30, { fill: '#202124', rx: 1 }) + text(35, 64, 'CSR', { size: 4.6, fill: '#c7ccd3', weight: 700 }) + text(35, 71, 'BC417', { size: 3.4, fill: '#9ca3af' });
    s += rect(22, 84, 16, 14, { fill: '#26272b', rx: 0.8 }) + crystal(42, 86, 14, 8);
    s += text(35, 46, 'HC-05', { size: 5.4, fill: W, weight: 800 });
    // base board parts
    s += smdLed(10, 114, '#ef4444') + rect(50, 112, 12, 10, { fill: '#d9dce1', rx: 1, stroke: '#9aa1ab', sw: 0.5 }) + circle(56, 117, 3, { fill: '#2a2b2f' });
    s += smd(24, 114, 8, 4) + smd(36, 114, 8, 4) + smd(24, 122, 8, 4);
    s += headerDown([10, 20, 30, 40, 50, 60], 148, 162);
    s += labelsAbove([[10, 'STATE'], [20, 'RXD'], [30, 'TXD'], [40, 'GND'], [50, 'VCC'], [60, 'EN']], 143, W, 3.3);
    return s;
  },
  source: 'HC-05 base board silkscreen: STATE, RXD, TXD, GND, VCC, EN; VCC 3.6–6 V, logic 3.3 V (RXD needs a divider from 5 V).',
  pinOrderVerified: true,
};

/* ====================================================================== DS1302 RTC */
export const ds1302Def: ComponentDef = {
  type: 'rtc_ds1302',
  i18n: 'ds1302',
  category: 'sensors',
  w: 100,
  h: 182,
  variant: 'DS1302 real-time clock module with 32.768 kHz crystal and CR2032 holder: VCC · GND · CLK · DAT · RST',
  pins: [
    pin('VCC', 'VCC (2–5.5 V)', 30, 182, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('GND', 'GND', 40, 182, 'ground', 'plug', { required: true }),
    pin('CLK', 'CLK (SCLK)', 50, 182, 'input', 'plug', { required: true }),
    pin('DAT', 'DAT (I/O)', 60, 182, 'bidir', 'plug', { required: true }),
    pin('RST', 'RST (CE)', 70, 182, 'input', 'plug', { required: true }),
  ],
  render: () => {
    let s = pcb(0, 0, 100, 168, { color: '#1f8a4c', holes: [[9, 9, 3.6], [91, 9, 3.6], [9, 159, 3.6], [91, 159, 3.6]] });
    // CR2032 holder
    s += circle(51, 52, 38, { fill: '#000', opacity: 0.22 });
    s += circle(50, 50, 38, { fill: '#1d1e21', stroke: '#000', sw: 0.6 });
    s += circle(50, 50, 31, { fill: '#2b2c30' });
    s += path('M50 22 C 62 30, 62 70, 50 78', { stroke: 'url(#ih-metal)', sw: 4.5, extra: 'stroke-linecap="round"' });
    s += rect(76, 10, 14, 22, { fill: 'url(#ih-metal)', rx: 1.5 });
    // chip + crystal
    s += chip(26, 104, 30, 24, 4, 'DS1302', true, true);
    s += crystal(64, 100, 12, 32);
    s += text(50, 145, 'Real-Time Clock', { size: 4.2, fill: W, weight: 700 }) + text(50, 151, 'DS1302', { size: 4.2, fill: W, weight: 700 });
    s += headerDown([30, 40, 50, 60, 70], 168, 182);
    s += text(30, 163.5, 'VCC', { size: 3, fill: W, weight: 800 }) + text(40, 163.5, 'GND', { size: 3, fill: W, weight: 800 });
    s += text(50, 163.5, 'CLK', { size: 3, fill: W, weight: 800 }) + text(60, 163.5, 'DAT', { size: 3, fill: W, weight: 800 }) + text(70, 163.5, 'RST', { size: 3, fill: W, weight: 800 });
    return s;
  },
  source: 'DS1302 datasheet (Maxim) and module silkscreen: VCC, GND, CLK, DAT, RST; 2.0–5.5 V.',
  pinOrderVerified: true,
};

/* ====================================================================== DHT11 module (blue sensor) */
export const dht11Def: ComponentDef = {
  type: 'dht11_module',
  i18n: 'dht11',
  category: 'sensors',
  w: 70,
  h: 112,
  variant: 'DHT11 temperature & humidity sensor on 3-pin board with pull-up and power LED: VCC · GND · DATA',
  pins: [
    pin('VCC', 'VCC (3.3–5.5 V)', 25, 112, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('GND', 'GND', 35, 112, 'ground', 'plug', { required: true }),
    pin('DATA', 'DATA', 45, 112, 'bidir', 'plug', { required: true, tags: ['single-wire'] }),
  ],
  render: () => {
    let s = pcb(0, 26, 70, 72, { color: GREEN, holes: [[62, 88, 3.6]] });
    // blue DHT11 housing
    s += rect(9, 3, 52, 66, { fill: '#000', opacity: 0.2, rx: 2 });
    s += rect(8, 1, 52, 66, { fill: '#4fa6e6', rx: 2, stroke: '#2a78b8', sw: 0.8 });
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) s += rect(13 + c * 9.4, 6 + r * 9.6, 6, 6, { fill: '#2a78b8', rx: 1 });
    s += smdLed(12, 76, '#ef4444') + text(25, 79, 'PWR', { size: 2.8, fill: W, anchor: 'start' });
    s += smd(12, 84, 9, 4) + text(25, 87, '10K', { size: 2.8, fill: W, anchor: 'start' });
    s += text(50, 79, 'DHT11', { size: 3.6, fill: W, weight: 800 });
    s += headerDown([25, 35, 45], 98, 112);
    s += text(25, 93.5, 'VCC', { size: 3, fill: W, weight: 800 }) + text(35, 93.5, 'GND', { size: 3, fill: W, weight: 800 }) + text(45, 93.5, 'DATA', { size: 3, fill: W, weight: 800 });
    return s;
  },
  source: 'Aosong DHT11 datasheet (3.3–5.5 V, single-wire DATA); 3-pin module silkscreen DATA, GND, VCC.',
  pinOrderVerified: true,
};

/* ====================================================================== DHT22 / AM2302 module (red) */
export const dht22Def: ComponentDef = {
  type: 'dht22_module',
  i18n: 'dht22',
  category: 'sensors',
  w: 90,
  h: 146,
  variant: 'DHT22 / AM2302 temperature & humidity sensor on red 3-pin board: GND · VCC · DAT (−40…80 °C, 0–100 %RH)',
  pins: [
    pin('GND', 'GND', 35, 146, 'ground', 'plug', { required: true }),
    pin('VCC', 'VCC (3.3–5.5 V)', 45, 146, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('DAT', 'DAT', 55, 146, 'bidir', 'plug', { required: true, tags: ['single-wire'] }),
  ],
  render: () => {
    let s = pcb(0, 0, 90, 132, { color: '#d7262b', holes: [[9, 122, 4], [81, 122, 4]] });
    // white AM2302 housing
    s += rect(19, 7, 54, 88, { fill: '#000', opacity: 0.18, rx: 3 });
    s += rect(18, 5, 54, 88, { fill: '#f6f6f4', rx: 3, stroke: '#d1d3cf', sw: 0.8 });
    s += circle(45, 12, 3, { fill: '#e3e4e1', stroke: '#c9cacc', sw: 0.5 });
    for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) s += rect(25 + c * 11, 20 + r * 9.5, 7, 5.6, { fill: '#2a2b2f', rx: 1 });
    s += text(45, 85, 'AM2302', { size: 4, fill: '#6b7280', weight: 700 });
    s += text(9, 60, 'DHT22 Sensor', { size: 4.2, fill: W, weight: 800, rot: -90 });
    s += smd(76, 100, 4, 9, '#d8c49a', true);
    s += headerDown([35, 45, 55], 132, 146);
    s += text(35, 116, 'GND', { size: 3.2, fill: W, weight: 800 }) + text(45, 116, 'VCC', { size: 3.2, fill: W, weight: 800 }) + text(55, 116, 'DAT', { size: 3.2, fill: W, weight: 800 });
    return s;
  },
  source: 'Aosong AM2302 (DHT22) datasheet; Keyes DHT22 board silkscreen GND, VCC, DAT.',
  pinOrderVerified: true,
};

/* ====================================================================== MAX7219 8×8 LED matrix module */
const MAX_IN: [string, string, PinDef['kind']][] = [
  ['VCC', 'VCC', 'power_in'],
  ['GND', 'GND', 'ground'],
  ['DIN', 'DIN', 'input'],
  ['CS', 'CS (LOAD)', 'input'],
  ['CLK', 'CLK', 'input'],
];
const MAX_OUT: [string, string, PinDef['kind']][] = [
  ['VCC_O', 'VCC (out)', 'power_in'],
  ['GND_O', 'GND (out)', 'ground'],
  ['DOUT', 'DOUT → next DIN', 'output'],
  ['CS_O', 'CS (out)', 'output'],
  ['CLK_O', 'CLK (out)', 'output'],
];
export const max7219Def: ComponentDef = {
  type: 'max7219_matrix',
  i18n: 'max7219',
  category: 'displays',
  w: 232,
  h: 132,
  variant: 'MAX7219 8×8 red dot-matrix module (DIP MAX7219CNG): in VCC · GND · DIN · CS · CLK, chain out on the right',
  pins: [
    ...MAX_IN.map(([id, l, k], i) => pin(id, l, 0, 46 + i * 10, k, 'plug', { required: true, ...(id === 'VCC' ? { vmax: 5.5 } : {}) })),
    ...MAX_OUT.map(([id, l, k], i) => pin(id, l, 232, 46 + i * 10, k, 'plug')),
  ],
  internalNets: [
    ['VCC', 'VCC_O'],
    ['GND', 'GND_O'],
    ['CS', 'CS_O'],
    ['CLK', 'CLK_O'],
  ],
  render: () => {
    let s = pcb(14, 0, 204, 132, { color: '#1c8a3e', holes: [[22, 8, 3.4], [210, 8, 3.4], [22, 124, 3.4], [210, 124, 3.4]] });
    // DIP-24 driver
    s += chip(38, 22, 26, 88, 12, 'MAX7219CNG', true, true);
    // 8×8 matrix
    s += rect(84, 4, 124, 124, { fill: '#000', opacity: 0.2, rx: 2 });
    s += rect(82, 2, 124, 124, { fill: '#1a1b1e', rx: 2, stroke: '#000', sw: 0.6 });
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        s += circle(90 + c * 15.4, 10 + r * 15.4, 5.6, { fill: '#5a1416', stroke: '#2a0b0c', sw: 0.5 });
        s += circle(90 + c * 15.4, 10 + r * 15.4, 4.4, { fill: '#ff3b30', opacity: 0.92 });
        s += circle(88.6 + c * 15.4, 8.6 + r * 15.4, 1.4, { fill: '#ffd0cc', opacity: 0.85 });
      }
    s += smd(42, 114, 9, 4) + smd(54, 114, 5, 9, '#c9a56b', true);
    s += headerLeft(MAX_IN.map((_, i) => 46 + i * 10), 14, 0);
    s += headerRight(MAX_OUT.map((_, i) => 46 + i * 10), 218, 232);
    MAX_IN.forEach(([id], i) => (s += text(22, 47.2 + i * 10, id, { size: 3.2, fill: W, weight: 800, anchor: 'start' })));
    s += text(26, 38, 'IN', { size: 3.4, fill: W, weight: 800 }) + text(212, 38, 'OUT', { size: 3.4, fill: W, weight: 800 });
    return s;
  },
  source: 'MAX7219 datasheet (Maxim) and the common DIP-kit module silkscreen: VCC, GND, DIN, CS, CLK in; VCC, GND, DOUT, CS, CLK out.',
  pinOrderVerified: true,
};

/* ====================================================================== 4-channel relay module */
const R4_HDR: [string, string, PinDef['kind']][] = [
  ['GND', 'GND', 'ground'],
  ['IN1', 'IN1 (LOW = on)', 'input'],
  ['IN2', 'IN2 (LOW = on)', 'input'],
  ['IN3', 'IN3 (LOW = on)', 'input'],
  ['IN4', 'IN4 (LOW = on)', 'input'],
  ['VCC', 'VCC (5 V)', 'power_in'],
];
const R4_X0 = 170;
const relayTerm = (k: number) => {
  const x0 = 14 + k * 62;
  return [
    ['NO', x0 + 9],
    ['COM', x0 + 25],
    ['NC', x0 + 41],
  ] as [string, number][];
};
export const relay4Def: ComponentDef = {
  type: 'relay_4ch',
  i18n: 'relay4',
  category: 'actuators',
  w: 262,
  h: 196,
  variant: '4-channel 5 V relay module (SRD-05VDC-SL-C, optocoupler inputs, active LOW): GND · IN1–IN4 · VCC, contacts NO / COM / NC',
  pins: [
    ...R4_HDR.map(([id, l, k], i) =>
      pin(id, l, R4_X0 + i * 10, 196, k, 'plug', id === 'GND' || id === 'VCC' ? { required: true, ...(id === 'VCC' ? { vmax: 5.5 } : {}) } : {}),
    ),
    ...[0, 1, 2, 3].flatMap((k) => relayTerm(k).map(([c, x]) => pin(`${c}${k + 1}`, `K${k + 1} ${c}`, x, 10, 'passive', 'none'))),
  ],
  render: () => {
    let s = pcb(0, 0, 262, 182, { color: '#1b6fb0', holes: [[7, 175, 3.2], [255, 175, 3.2], [7, 30, 3.2], [255, 30, 3.2]] });
    for (let k = 0; k < 4; k++) {
      const x0 = 14 + k * 62;
      // screw terminal NO / COM / NC
      s += rect(x0, 1, 50, 20, { fill: '#1e66d0', rx: 1.5, stroke: 'rgba(0,0,0,.4)', sw: 0.6 });
      for (const [, x] of relayTerm(k)) {
        s += circle(x, 10, 5.6, { fill: 'url(#ih-metal)', stroke: '#4b5563', sw: 0.6 });
        s += line(x - 3.6, 12.4, x + 3.6, 7.6, '#4b5563', 1.3);
      }
      s += text(x0 + 25, 28, `K${k + 1}`, { size: 4, fill: W, weight: 800 });
      // relay cube
      s += rect(x0 + 2, 34, 48, 70, { fill: '#000', opacity: 0.2, rx: 2 });
      s += rect(x0, 32, 48, 70, { fill: '#2a6fe0', rx: 2, stroke: '#1d4fa8', sw: 0.7 });
      s += rect(x0 + 3, 35, 42, 6, { fill: W, opacity: 0.18, rx: 2 });
      s += text(x0 + 24, 52, 'SONGLE', { size: 4.6, fill: '#e8f0ff', weight: 800 });
      s += text(x0 + 24, 62, 'SRD-05VDC', { size: 3.6, fill: '#e8f0ff', weight: 700 }) + text(x0 + 24, 67, '-SL-C', { size: 3.6, fill: '#e8f0ff', weight: 700 });
      s += text(x0 + 24, 77, '10A 250VAC', { size: 3, fill: '#cfe0ff' }) + text(x0 + 24, 82, '10A 30VDC', { size: 3, fill: '#cfe0ff' });
      // optocoupler, transistor, LED
      s += chip(x0 + 6, 116, 16, 10, 2, '817');
      s += smd(x0 + 30, 116, 8, 4) + smd(x0 + 30, 123, 8, 4);
      s += smdLed(x0 + 14, 140, '#ef4444') + text(x0 + 17, 150, `IN${k + 1}`, { size: 3, fill: W, weight: 800 });
    }
    // JD-VCC jumper
    s += rect(146, 156, 24, 10, { fill: '#1d1d20', rx: 1 }) + rect(146, 156, 16, 10, { fill: '#f2c94c', rx: 1, opacity: 0.95 });
    s += text(158, 152, 'JD-VCC  VCC', { size: 2.8, fill: W, weight: 700 });
    s += headerDown(R4_HDR.map((_, i) => R4_X0 + i * 10), 182, 196);
    R4_HDR.forEach(([id], i) => (s += text(R4_X0 + i * 10 + 1.2, 177, id, { size: 3, fill: W, weight: 800, rot: -90, anchor: 'start' })));
    s += text(70, 172, '4 Relay Module', { size: 5, fill: W, weight: 800 });
    return s;
  },
  source: 'Common 4-relay board silkscreen: GND, IN1, IN2, IN3, IN4, VCC; JD-VCC jumper; inputs active LOW through PC817 optocouplers.',
  pinOrderVerified: true,
};

/* ====================================================================== 28BYJ-48 + ULN2003 (one part) */
const ULN_IN = ['IN1', 'IN2', 'IN3', 'IN4'];
const STEP_WIRES = ['#2563eb', '#f472b6', '#facc15', '#f97316', '#dc2626'];
export const uln2003Def: ComponentDef = {
  type: 'uln2003_driver',
  i18n: 'uln2003',
  category: 'actuators',
  w: 300,
  h: 150,
  variant: '28BYJ-48 5 V geared stepper (64:1) plugged into a ULN2003 driver board: IN1–IN4, power − / + (5–12 V)',
  pins: [
    ...ULN_IN.map((id, i) => pin(id, id, 0, 30 + i * 10, 'input', 'plug', { required: true })),
    pin('GND', '− (GND)', 50, 150, 'ground', 'plug', { required: true }),
    pin('VCC', '+ (5–12 V)', 60, 150, 'power_in', 'plug', { required: true, vmax: 12 }),
  ],
  render: () => {
    let s = '';
    // driver board
    s += pcb(14, 0, 132, 136, { color: '#1f9b48', holes: [[22, 8, 3.4], [138, 8, 3.4], [22, 128, 3.4], [138, 128, 3.4]] });
    s += text(80, 12, 'ULN2003', { size: 4.6, fill: W, weight: 800 });
    s += headerLeft([30, 40, 50, 60], 14, 0);
    ULN_IN.forEach((l, i) => (s += text(23, 31.2 + i * 10, l, { size: 3.2, fill: W, weight: 800, anchor: 'start' })));
    s += chip(46, 26, 60, 18, 8, 'ULN2003APG', false, true);
    for (let i = 0; i < 4; i++) {
      s += circle(56 + i * 15, 62, 4.6, { fill: '#7a1012', stroke: '#3a0607', sw: 0.5 }) + circle(56 + i * 15, 62, 3.4, { fill: '#ef4444' });
      s += text(56 + i * 15, 73, 'ABCD'[i], { size: 3.4, fill: W, weight: 800 });
    }
    for (let i = 0; i < 4; i++) s += smd(51 + i * 15, 48, 9, 4);
    // white 5-pin JST socket
    s += rect(88, 106, 40, 16, { fill: '#f3f3f0', rx: 1.5, stroke: '#c9cbcf', sw: 0.6 });
    for (let i = 0; i < 5; i++) s += rect(93 + i * 6 - 1.6, 110, 3.2, 6, { fill: '#cfd3d8' });
    // motor wires out of the white JST socket, round to the motor's blue cable cap
    STEP_WIRES.forEach((c, i) => {
      const x = 96 + i * 6;
      s += path(`M${x} 118 V${138 + i * 1.5} C ${x} ${146 + i * 1.5}, ${170 + i * 2} ${146 + i * 1.5}, ${196 + i * 3} 116`, { stroke: '#000', sw: 3.2, opacity: 0.25 });
      s += path(`M${x} 118 V${138 + i * 1.5} C ${x} ${146 + i * 1.5}, ${170 + i * 2} ${146 + i * 1.5}, ${196 + i * 3} 116`, { stroke: c, sw: 2.4 });
    });
    // power pins − +
    s += headerDown([50, 60], 136, 150);
    s += text(50, 131, '−', { size: 5, fill: W, weight: 800 }) + text(60, 131, '+', { size: 5, fill: W, weight: 800 }) + text(55, 124, '5-12V', { size: 3, fill: W, weight: 700 });
    // stepper motor
    s += path('M196 70 h96', { stroke: 'url(#ih-metal)', sw: 16, extra: 'stroke-linecap="round"' });
    s += circle(199, 70, 3, { fill: '#eef1f4', stroke: '#6b7280', sw: 0.6 }) + circle(289, 70, 3, { fill: '#eef1f4', stroke: '#6b7280', sw: 0.6 });
    s += circle(246, 72, 52, { fill: '#000', opacity: 0.2 });
    s += circle(244, 70, 52, { fill: 'url(#ih-stepper)', stroke: '#7f8791', sw: 1 });
    s += circle(244, 70, 44, { stroke: 'rgba(0,0,0,.12)', sw: 1 });
    s += rect(184, 90, 34, 26, { fill: '#2550c9', rx: 3 });
    s += circle(244, 44, 11, { fill: '#c9a25a', stroke: '#8a6a2c', sw: 0.8 }) + rect(241, 36, 6, 16, { fill: '#e3c27a', rx: 1 });
    s += text(246, 76, '28BYJ-48', { size: 7, fill: '#2b6a35', weight: 800 }) + text(246, 86, '5V DC', { size: 5.6, fill: '#2b6a35', weight: 700 });
    return s;
  },
  source: 'ULN2003 driver board silkscreen IN1–IN4, − / + (5–12 V); 28BYJ-48 wires blue, pink, yellow, orange, red (common).',
  pinOrderVerified: true,
};

/* ====================================================================== DC gear motor (TT, yellow) */
export const gearMotorDef: ComponentDef = {
  type: 'gear_motor_tt',
  i18n: 'gearMotor',
  category: 'actuators',
  w: 210,
  h: 96,
  variant: 'TT yellow DC gear motor 3–6 V (1:48), dual shaft; drive it through a relay or transistor, never straight from an Arduino pin',
  pins: [
    pin('pos', '+ (red)', 210, 36, 'passive', 'none', { required: true }),
    pin('neg', '− (black)', 210, 60, 'passive', 'none', { required: true }),
  ],
  render: () => {
    let s = '';
    // shafts (white, both sides)
    s += rect(40, 2, 12, 92, { fill: '#f3f4f2', rx: 2, stroke: '#cfd2cc', sw: 0.6 });
    s += rect(43, 0, 6, 96, { fill: '#e7e9e4', rx: 1 });
    // gearbox
    s += rect(3, 19, 118, 62, { fill: '#000', opacity: 0.18, rx: 5 });
    s += rect(0, 16, 118, 62, { fill: '#f5d60f', rx: 5, stroke: '#c9a80a', sw: 0.8 });
    s += rect(4, 20, 110, 8, { fill: W, opacity: 0.25, rx: 4 });
    s += rect(100, 22, 6, 50, { fill: '#e2c20b' });
    s += rect(118, 24, 10, 46, { fill: '#f2cf0e', stroke: '#c9a80a', sw: 0.6 });
    // motor can
    s += rect(128, 22, 62, 50, { fill: 'url(#ih-metal)', rx: 4, stroke: '#7c838d', sw: 0.7 });
    s += rect(132, 25, 54, 6, { fill: W, opacity: 0.5, rx: 3 });
    s += rect(186, 26, 12, 42, { fill: '#26272b', rx: 2 });
    // terminals + leads
    s += rect(196, 32, 8, 8, { fill: 'url(#ih-metal)', rx: 1 }) + rect(196, 56, 8, 8, { fill: 'url(#ih-metal)', rx: 1 });
    s += path('M200 36 H210', { stroke: '#d32626', sw: 3, extra: 'stroke-linecap="round"' });
    s += path('M200 60 H210', { stroke: '#1f1f22', sw: 3, extra: 'stroke-linecap="round"' });
    s += text(160, 52, 'DC 3–6V', { size: 5.2, fill: '#4b5563', weight: 800 });
    s += text(60, 52, 'TT 1:48', { size: 6, fill: '#8a6d00', weight: 800 });
    return s;
  },
  source: 'Typical TT gear motor specification: 3–6 V DC, 1:48 gearbox, two solder tabs.',
  pinOrderVerified: true,
};

/* ====================================================================== USB 2.0 A–B cable */
export const usbCableDef: ComponentDef = {
  type: 'usb_ab_cable',
  i18n: 'usbcable',
  category: 'boards',
  w: 230,
  h: 44,
  variant: 'USB 2.0 Type-A (computer) to Type-B (Arduino) cable, blue translucent; the B-plug tip is the connection point',
  pins: [pin('USB_B', 'USB-B plug (5 V from PC)', 230, 22, 'power_out', 'plug', { voltage: 5, tags: ['VBUS', 'D+', 'D−', 'GND'] })],
  render: () => {
    let s = '';
    // cable with translucent sheath
    s += path('M60 22 C 92 22, 118 22, 152 22', { stroke: '#1f6fd6', sw: 10, extra: 'stroke-linecap="round" opacity=".88"' });
    s += path('M60 19.4 C 92 19.4, 118 19.4, 152 19.4', { stroke: '#9cc8ff', sw: 2, opacity: 0.7 });
    s += path('M60 25 C 92 25, 118 25, 152 25', { stroke: '#0f4ea8', sw: 1.4, opacity: 0.6 });
    // USB-A plug: metal shell + blue overmould
    s += rect(0, 12, 28, 20, { fill: 'url(#ih-metal)', stroke: '#6b7280', sw: 0.7, rx: 1 });
    s += rect(3, 15.5, 22, 5, { fill: '#2a2c31', rx: 0.6 }) + rect(4.5, 17, 19, 2, { fill: '#e3c27a' });
    s += rect(6, 25, 4, 3, { fill: '#9aa1ab', rx: 0.5 }) + rect(18, 25, 4, 3, { fill: '#9aa1ab', rx: 0.5 });
    s += rect(28, 9, 34, 26, { fill: '#1e62c8', rx: 3.5, opacity: 0.93, stroke: '#164a99', sw: 0.6 });
    s += rect(30, 11, 30, 6, { fill: W, opacity: 0.22, rx: 2 });
    s += path('M38 26 h12 M44 21 v10 M40 23 l4 -3 l4 3', { stroke: '#e8f1ff', sw: 1 });
    // USB-B plug: blue overmould + square metal head with chamfer
    s += rect(150, 8, 48, 28, { fill: '#1e62c8', rx: 3.5, opacity: 0.93, stroke: '#164a99', sw: 0.6 });
    s += rect(152, 10, 44, 6, { fill: W, opacity: 0.22, rx: 2 });
    s += path('M198 9 h24 l8 6 v14 l-8 6 h-24 z', { fill: 'url(#ih-metal)', stroke: '#6b7280', sw: 0.7 });
    s += path('M205 16 h14 l4 3 v6 l-4 3 h-14 z', { fill: '#2a2c31' });
    s += text(174, 25, 'USB', { size: 6, fill: '#e6efff', weight: 800 });
    return s;
  },
  source: 'USB 2.0 specification (Type-A / Type-B connectors).',
  pinOrderVerified: true,
};

/** Default-prop helper for sub-variants that only change art. */
export const strProp = (v: PropValue | undefined, d: string) => (typeof v === 'string' ? v : d);
