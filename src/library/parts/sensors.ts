import type { ComponentDef, PinDef } from '../../types';
import { chip, circle, crystal, ellipse, line, malePin, maleRowSide, path, pcb, rect, smd, smdLed, text } from '../art/kit';
import { pin } from './basic';

/* --------------------------------------------- HC-SR04 */
export const hcsr04Def: ComponentDef = {
  type: 'hc_sr04',
  i18n: 'hcsr04',
  category: 'sensors',
  w: 180,
  h: 100,
  variant: 'HC-SR04 ultrasonic ranging module, 5 V, 2–400 cm',
  pins: [
    pin('VCC', 'VCC', 70, 90, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('TRIG', 'TRIG', 80, 90, 'input', 'plug', { required: true, tags: ['10 µs pulse'] }),
    pin('ECHO', 'ECHO', 90, 90, 'output', 'plug', { required: true, tags: ['5 V pulse'] }),
    pin('GND', 'GND', 100, 90, 'ground', 'plug', { required: true }),
  ],
  render: () => {
    let s = pcb(0, 0, 180, 84, { color: '#1f63c4', holes: [[6, 6, 2.6], [174, 6, 2.6], [6, 78, 2.6], [174, 78, 2.6]] });
    for (const cx of [42, 138]) {
      s += circle(cx + 1.5, 41.5, 33, { fill: '#000', opacity: 0.25 });
      s += circle(cx, 40, 33, { fill: 'url(#ih-chrome)', stroke: '#6b7280', sw: 0.8 });
      s += circle(cx, 40, 26.5, { fill: 'url(#ih-mesh)', stroke: '#3b3f47', sw: 1.2 });
      s += ellipse(cx - 6, 32, 10, 6, { fill: '#fff', opacity: 0.08 });
    }
    s += crystal(73, 6, 34, 11);
    s += text(90, 26, 'HC-SR04', { size: 8, fill: '#f3f6fb', weight: 800 });
    for (const [x, l] of [
      [70, 'Vcc'],
      [80, 'Trig'],
      [90, 'Echo'],
      [100, 'Gnd'],
    ] as [number, string][])
      s += text(x + 1.4, 78, l, { size: 4.2, fill: '#f3f6fb', rot: -90, anchor: 'start' });
    for (const x of [70, 80, 90, 100]) s += rect(x - 1.3, 92, 2.6, 8, { fill: 'url(#ih-metal)', rx: 0.6 }) + malePin(x, 88);
    return s;
  },
  source: 'HC-SR04 user manual (ElecFreaks): Vcc, Trig, Echo, Gnd.',
  pinOrderVerified: true,
};

/* --------------------------------------------- KY-038 sound sensor */
export const ky038Def: ComponentDef = {
  type: 'ky038_sound',
  i18n: 'ky038',
  category: 'sensors',
  w: 190,
  h: 70,
  variant: 'KY-038 microphone module (LM393 comparator): AO, G, +, DO',
  pins: [
    pin('AO', 'AO', 20, 20, 'analog', 'plug', { tags: ['analog out'] }),
    pin('G', 'G (GND)', 20, 30, 'ground', 'plug', { required: true }),
    pin('VCC', '+ (VCC)', 20, 40, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('DO', 'DO', 20, 50, 'output', 'plug', { tags: ['digital out, threshold set by trimmer'] }),
  ],
  render: () => {
    let s = pcb(14, 5, 176, 60, { color: '#c4232d', holes: [[60, 35, 5]] });
    s += maleRowSide(20, [20, 30, 40, 50], 'left', 15);
    ['AO', 'G', '+', 'DO'].forEach((l, i) => (s += text(30, 21.8 + i * 10, l, { size: 4.4, fill: '#fff', anchor: 'start' })));
    s += rect(86, 10, 28, 28, { fill: '#2f62d8', rx: 1.5, stroke: '#1d3f99', sw: 0.6 });
    s += circle(93, 17, 3, { fill: '#d4b25a', stroke: '#8b6c22', sw: 0.5 }) + line(91, 17, 95, 17, '#8b6c22', 0.8);
    s += text(100, 32, '103', { size: 4.5, fill: '#fff' });
    s += chip(84, 45, 24, 12, 4, 'LM393');
    s += smdLed(66, 14, '#ef4444') + smdLed(66, 50, '#22c55e');
    s += smd(122, 14, 7, 4) + smd(122, 24, 7, 4) + smd(122, 46, 7, 4);
    s += circle(160, 35, 23, { fill: 'url(#ih-metal)', stroke: '#6b7280', sw: 0.8 });
    s += circle(160, 35, 18, { fill: '#202227' });
    s += circle(160, 35, 18, { fill: 'url(#ih-mesh)', opacity: 0.7 });
    return s;
  },
  source: 'KY-038 module silkscreen (AO, G, +, DO) and Joy-IT sensor kit documentation.',
  pinOrderVerified: true,
};

/* --------------------------------------------- Water level sensor (HW-038) */
export const waterDef: ComponentDef = {
  type: 'water_level_hw038',
  i18n: 'water',
  category: 'sensors',
  w: 80,
  h: 250,
  variant: 'HW-038 water level / rain sensor: S, +, −',
  pins: [
    pin('S', 'S', 30, 10, 'analog', 'plug', { required: true, tags: ['analog out'] }),
    pin('VCC', '+', 40, 10, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('GND', '−', 50, 10, 'ground', 'plug', { required: true }),
  ],
  render: () => {
    let s = '';
    s += path('M2 18 h76 v42 l-8 10 v176 a3 3 0 0 1 -3 3 h-54 a3 3 0 0 1 -3 -3 v-176 l-8 -10 z', { fill: '#000', opacity: 0.18, extra: 'transform="translate(1.5 2.5)"' });
    s += path('M2 18 h76 v42 l-8 10 v176 a3 3 0 0 1 -3 3 h-54 a3 3 0 0 1 -3 -3 v-176 l-8 -10 z', { fill: '#d22a2a', stroke: 'rgba(0,0,0,.35)', sw: 0.8 });
    s += circle(12, 30, 6, { fill: '#e6c66d' }) + circle(12, 30, 4.2, { fill: '#f4f6fa' }) + circle(68, 30, 6, { fill: '#e6c66d' }) + circle(68, 30, 4.2, { fill: '#f4f6fa' });
    s += maleRowSide(10, [30, 40, 50], 'up', 10);
    s += rect(23, 18, 34, 10, { fill: 'none', stroke: '#fff', sw: 0.6 });
    s += text(30, 26, 'S', { size: 5, fill: '#fff' }) + text(40, 26, '+', { size: 5, fill: '#fff' }) + text(50, 26, '−', { size: 5, fill: '#fff' });
    s += text(40, 40, 'HW-038', { size: 4.4, fill: '#fff' });
    s += smdLed(55, 44, '#ef4444') + smd(22, 50, 6, 3) + smd(48, 54, 6, 3) + rect(30, 50, 9, 6, { fill: '#1b1b1d', rx: 0.6 });
    for (let i = 0; i < 10; i++) {
      const x = 16 + i * 5.4;
      s += rect(x - 1.3, 78 + (i % 2 ? 0 : 8), 2.6, 162 - (i % 2 ? 0 : 8), { fill: '#e7e9ec', rx: 1.3 });
      s += circle(x, 76 + (i % 2 ? 0 : 8), 1.9, { fill: '#e7e9ec' });
    }
    return s;
  },
  source: 'HW-038 silkscreen: S, +, −.',
  pinOrderVerified: true,
};

/* --------------------------------------------- DHT11 module (YL-47) */
export const dht11Def: ComponentDef = {
  type: 'dht11_module',
  i18n: 'dht11',
  category: 'sensors',
  w: 124,
  h: 60,
  variant: 'DHT11 on YL-47 3-pin board (VCC, DATA, GND) with 1 kΩ pull-up and power LED',
  pins: [
    pin('VCC', 'VCC', 10, 20, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('DATA', 'DATA', 10, 30, 'bidir', 'plug', { required: true, tags: ['single-wire'] }),
    pin('GND', 'GND', 10, 40, 'ground', 'plug', { required: true }),
  ],
  render: () => {
    let s = pcb(14, 4, 110, 52, { color: '#1b78d0', holes: [[50, 30, 4.6]] });
    s += maleRowSide(10, [20, 30, 40], 'left', 12);
    ['VCC', 'DATA', 'GND'].forEach((l, i) => (s += text(21, 21.6 + i * 10, l, { size: 3.8, fill: '#fff', anchor: 'start' })));
    s += smdLed(43, 9, '#ef4444') + smd(42, 47, 9, 4) + text(56, 50.5, '1K', { size: 3.6, fill: '#fff', anchor: 'start' });
    s += rect(68, 4, 52, 52, { fill: '#000', opacity: 0.15, rx: 2 });
    s += rect(66, 2, 52, 52, { fill: '#56b4e9', rx: 2, stroke: '#2f86c0', sw: 0.8 });
    for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) s += rect(70 + c * 7.6, 6 + r * 7.6, 4.4, 4.4, { fill: '#2f86c0', rx: 0.8 });
    s += rect(73, 12, 38, 32, { fill: '#f7f7f5', rx: 1 });
    s += text(92, 22, 'DHT11', { size: 6.5, fill: '#1f2937', weight: 800 });
    s += text(92, 30, '3.5–5.5 VDC', { size: 3.6, fill: '#374151' }) + text(92, 37, '20–95 %RH', { size: 3.6, fill: '#374151' }) + text(92, 42.5, '0–50 °C', { size: 3.6, fill: '#374151' });
    s += text(30, 13, 'YL-47', { size: 3.4, fill: '#fff' });
    return s;
  },
  source: 'YL-47 DHT11 board silkscreen (VCC, DATA, GND); Aosong DHT11 datasheet (3.5–5.5 V).',
  pinOrderVerified: true,
};

/* --------------------------------------------- KY-022 IR receiver module */
export const ky022Def: ComponentDef = {
  type: 'ky022_ir_receiver',
  i18n: 'ky022',
  category: 'sensors',
  w: 80,
  h: 74,
  variant: 'KY-022 IR receiver module (VS1838B / 1838 type), S · + · −',
  pins: [
    pin('S', 'S (signal)', 30, 10, 'output', 'plug', { required: true }),
    pin('VCC', '+ (VCC)', 40, 10, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('GND', '− (GND)', 50, 10, 'ground', 'plug', { required: true }),
  ],
  render: () => {
    let s = pcb(4, 16, 72, 58, { color: '#17181b', holes: [[14, 64, 3.6], [66, 64, 3.6]] });
    s += maleRowSide(10, [30, 40, 50], 'up', 10);
    s += text(22, 26, 'S', { size: 5, fill: '#fff' }) + text(60, 26, '−', { size: 6, fill: '#fff' });
    s += rect(26, 30, 28, 20, { fill: '#202226', rx: 2, stroke: '#3a3d44', sw: 0.6 });
    s += ellipse(40, 40, 9, 7, { fill: '#2c2f36', stroke: '#555b66', sw: 0.6 });
    s += smdLed(60, 34, '#ef4444') + smd(60, 46, 6, 3);
    s += text(40, 60, 'KY-022', { size: 4.4, fill: '#d1d5db' });
    return s;
  },
  source: 'Keyes KY-022 documentation: S = signal, middle = +5 V, − = GND.',
  pinOrderVerified: true,
};

/* --------------------------------------------- DS3231 RTC (ZS-042 style "MH" board) */
const rtcPins: PinDef[] = [
  pin('32K', '32K', 10, 20, 'output', 'plug', { tags: ['32 kHz output'] }),
  pin('SQW', 'SQW', 10, 30, 'output', 'plug', { tags: ['square wave / INT'] }),
  pin('SCL', 'SCL', 10, 40, 'input', 'plug', { required: true, tags: ['I2C'] }),
  pin('SDA', 'SDA', 10, 50, 'bidir', 'plug', { required: true, tags: ['I2C'] }),
  pin('VCC', 'VCC', 10, 60, 'power_in', 'plug', { required: true, vmax: 5.5 }),
  pin('GND', 'GND', 10, 70, 'ground', 'plug', { required: true }),
  pin('SCL2', 'SCL (pass-through)', 140, 30, 'input', 'none'),
  pin('SDA2', 'SDA (pass-through)', 140, 40, 'bidir', 'none'),
  pin('VCC2', 'VCC (pass-through)', 140, 50, 'power_in', 'none'),
  pin('GND2', 'GND (pass-through)', 140, 60, 'ground', 'none'),
];

export const ds3231Def: ComponentDef = {
  type: 'rtc_ds3231',
  i18n: 'ds3231',
  category: 'sensors',
  w: 150,
  h: 90,
  variant: 'DS3231 + AT24C32 RTC board ("MH"/ZS-042 style): 6-pin header + 4-pin pass-through, I2C 0x68',
  pins: rtcPins,
  internalNets: [
    ['SCL', 'SCL2'],
    ['SDA', 'SDA2'],
    ['VCC', 'VCC2'],
    ['GND', 'GND2'],
  ],
  render: () => {
    let s = pcb(16, 3, 134, 84, { color: '#1b6fcf', holes: [[40, 12, 4], [126, 12, 4], [40, 78, 4], [126, 78, 4]] });
    s += maleRowSide(10, [20, 30, 40, 50, 60, 70], 'left', 14);
    ['32K', 'SQW', 'SCL', 'SDA', 'VCC', 'GND'].forEach((l, i) => (s += text(19, 21.6 + i * 10, l, { size: 3.8, fill: '#fff', anchor: 'start' })));
    ['SCL', 'SDA', 'VCC', 'GND'].forEach((l, i) => {
      s += circle(140, 30 + i * 10, 3.2, { fill: '#e6c66d', stroke: '#9b7f34', sw: 0.5 }) + circle(140, 30 + i * 10, 1.5, { fill: '#555' });
      s += text(133, 31.5 + i * 10, l, { size: 3.6, fill: '#fff', anchor: 'end' });
    });
    s += chip(52, 22, 46, 24, 8, 'DS3231', false);
    s += chip(60, 58, 22, 12, 4, '24C32');
    s += smdLed(46, 8, '#ef4444') + text(60, 11, 'POWER', { size: 3.2, fill: '#fff', anchor: 'start' });
    s += smd(104, 18, 8, 4) + smd(104, 50, 4, 8, '#1b1b1d', true) + smd(88, 60, 7, 3);
    s += text(30, 84, 'MH', { size: 5, fill: '#fff' }) + text(110, 76, 'A0 A1 A2', { size: 3.2, fill: '#fff' });
    return s;
  },
  source: 'Maxim DS3231 datasheet (I2C 0x68) and the pictured "MH" board silkscreen: 32K, SQW, SCL, SDA, VCC, GND.',
  pinOrderVerified: true,
};

