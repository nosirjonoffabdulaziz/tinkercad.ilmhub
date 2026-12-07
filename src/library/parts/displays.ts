import type { ComponentDef, PinDef, PropValue } from '../../types';
import { DIGIT_SEGMENTS, chip, circle, esc, malePin, maleRowSide, pcb, rect, sevenSegDigit, text } from '../art/kit';
import { pin } from './basic';

const RED_ON = '#ff3b30';
const RED_OFF = '#3b3b3d';
const str = (v: PropValue | undefined, d: string) => (typeof v === 'string' ? v : d);

/* --------------------------------------------- 1-digit 7-segment module with 74HC595 driver */
const seg595Pins: PinDef[] = [
  pin('VCC', 'VCC', 10, 100, 'power_in', 'plug', { required: true, vmax: 5.5 }),
  pin('GND', 'GND', 20, 100, 'ground', 'plug', { required: true }),
  pin('SDI', 'SDI', 30, 100, 'input', 'plug', { required: true, tags: ['74HC595 DS'] }),
  pin('SCK', 'SCK', 40, 100, 'input', 'plug', { required: true, tags: ['74HC595 SHCP'] }),
  pin('LATCH', 'LATCH', 50, 100, 'input', 'plug', { required: true, tags: ['74HC595 STCP'] }),
  pin('VCC_O', 'VCC (out)', 10, 10, 'power_in', 'plug'),
  pin('GND_O', 'GND (out)', 20, 10, 'ground', 'plug'),
  pin('SDO', 'SDO', 30, 10, 'output', 'plug', { tags: ['74HC595 Q7S → next SDI'] }),
  pin('SCK_O', 'SCK (out)', 40, 10, 'output', 'plug'),
  pin('LATCH_O', 'LATCH (out)', 50, 10, 'output', 'plug'),
];

export const seg595Def: ComponentDef = {
  type: 'seg7_1digit_595',
  i18n: 'seg595',
  category: 'displays',
  w: 60,
  h: 110,
  variant: 'OSL10564-74HC595 style 0.56" 1-digit module (serial SDI / SCK / LATCH, cascade via SDO)',
  pins: seg595Pins,
  internalNets: [
    ['VCC', 'VCC_O'],
    ['GND', 'GND_O'],
    ['SCK', 'SCK_O'],
    ['LATCH', 'LATCH_O'],
  ],
  render: () => {
    let s = pcb(0, 2, 60, 106, { color: '#1c8a3e', rx: 2 });
    for (const p of seg595Pins) s += malePin(p.x, p.y);
    s += rect(7, 20, 46, 68, { fill: '#f1f1ef', rx: 1, stroke: '#c9cacc', sw: 0.6 });
    s += rect(9, 26, 42, 56, { fill: '#18191b' });
    s += sevenSegDigit(16, 31, 24, 44, RED_ON, RED_OFF, DIGIT_SEGMENTS['8']);
    s += text(30, 86, '74HC595', { size: 3.4, fill: '#8a8d93' });
    s += text(30, 94, 'IN', { size: 3.6, fill: '#e8f5ec' }) + text(30, 22, 'OUT', { size: 3.6, fill: '#e8f5ec' });
    return s;
  },
  source:
    'Signal names (SDI, SCK, LATCH, SDO) from the OSL10564-74HC595 datasheet. The physical header ORDER could not be verified from a public datasheet — check the silkscreen on your board.',
  pinOrderVerified: false,
};

/* --------------------------------------------- TM1637 4-digit module */
export const tm1637Def: ComponentDef = {
  type: 'tm1637_4digit',
  i18n: 'tm1637',
  category: 'displays',
  w: 166,
  h: 96,
  variant: 'TM1637 4-digit 0.36" clock display module (CLK, DIO, VCC, GND)',
  pins: [
    pin('CLK', 'CLK', 150, 30, 'input', 'plug', { required: true }),
    pin('DIO', 'DIO', 150, 40, 'bidir', 'plug', { required: true }),
    pin('VCC', 'VCC', 150, 50, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('GND', 'GND', 150, 60, 'ground', 'plug', { required: true }),
  ],
  props: [{ key: 'text', label: 'prop.displayText', type: 'text', default: '12:34', maxLength: 5 }],
  render: (p) => {
    const t = str(p.text, '12:34').replace(':', '');
    let s = pcb(0, 0, 160, 96, { color: '#1f63c4', holes: [[7, 7, 3.2], [153, 7, 3.2], [7, 89, 3.2], [153, 89, 3.2]] });
    s += maleRowSide(150, [30, 40, 50, 60], 'right', 16);
    s += rect(14, 12, 124, 62, { fill: '#e9e9e6', rx: 1 });
    s += rect(16, 14, 120, 50, { fill: '#17181a' });
    for (let i = 0; i < 4; i++) {
      const ch = t[i] ?? ' ';
      s += sevenSegDigit(23 + i * 28 + (i > 1 ? 4 : 0), 20, 17, 38, RED_ON, RED_OFF, DIGIT_SEGMENTS[ch] ?? DIGIT_SEGMENTS['8']);
    }
    s += circle(78, 33, 1.8, { fill: RED_ON }) + circle(78, 45, 1.8, { fill: RED_ON });
    s += text(76, 70.5, '3462BS', { size: 4, fill: '#8a8d93' });
    s += text(76, 86, '4-Digit Display', { size: 6.2, fill: '#f3f6fb', weight: 700 });
    return s;
  },
  source: 'Common TM1637 module silkscreen (CLK, DIO, VCC, GND) and TM1637 datasheet.',
  pinOrderVerified: true,
};

/* --------------------------------------------- MAX7219 8x8 module (DIP) */
const maxPins: PinDef[] = [
  pin('VCC', 'VCC', 45, 196, 'power_in', 'plug', { required: true, vmax: 5.5 }),
  pin('GND', 'GND', 55, 196, 'ground', 'plug', { required: true }),
  pin('DIN', 'DIN', 65, 196, 'input', 'plug', { required: true, tags: ['SPI MOSI'] }),
  pin('CS', 'CS', 75, 196, 'input', 'plug', { required: true, tags: ['LOAD'] }),
  pin('CLK', 'CLK', 85, 196, 'input', 'plug', { required: true, tags: ['SPI SCK'] }),
  pin('VCC_O', 'VCC (out)', 45, 12, 'power_in', 'plug'),
  pin('GND_O', 'GND (out)', 55, 12, 'ground', 'plug'),
  pin('DOUT', 'DOUT', 65, 12, 'output', 'plug', { tags: ['→ next DIN'] }),
  pin('CS_O', 'CS (out)', 75, 12, 'output', 'plug'),
  pin('CLK_O', 'CLK (out)', 85, 12, 'output', 'plug'),
];

export const max7219Def: ComponentDef = {
  type: 'max7219_matrix',
  i18n: 'max7219',
  category: 'displays',
  w: 130,
  h: 208,
  variant: 'MAX7219CNG (DIP) + 1088AS 8×8 module; input VCC GND DIN CS CLK, output for cascading',
  pins: maxPins,
  internalNets: [
    ['VCC', 'VCC_O'],
    ['GND', 'GND_O'],
    ['CS', 'CS_O'],
    ['CLK', 'CLK_O'],
  ],
  render: () => {
    let s = pcb(0, 0, 130, 208, { color: '#13704a', holes: [[9, 186, 4], [121, 186, 4], [9, 22, 4], [121, 22, 4]] });
    for (const p of maxPins) s += malePin(p.x, p.y);
    s += rect(2, 26, 126, 126, { fill: '#f1f1ef', rx: 1 });
    s += rect(4, 28, 122, 122, { fill: '#17181a' });
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) s += circle(12 + c * 15.1, 36 + r * 15.1, 5.4, { fill: '#e9e6dc', stroke: '#c8c3b5', sw: 0.4 });
    s += chip(18, 158, 94, 18, 12, 'MAX7219CNG', false, true);
    const labels = ['VCC', 'GND', 'DIN', 'CS', 'CLK'];
    labels.forEach((l, i) => (s += text(45 + i * 10, 187, l, { size: 3.1, fill: '#e8f5ec', rot: -90, anchor: 'start' })));
    s += text(65, 22, 'OUT', { size: 3.4, fill: '#e8f5ec' });
    return s;
  },
  source: 'MAX7219 datasheet and common module silkscreen (VCC, GND, DIN, CS, CLK).',
  pinOrderVerified: true,
};

/* --------------------------------------------- LCD1602 + PCF8574 I2C backpack */
export const lcdI2cDef: ComponentDef = {
  type: 'lcd1602_i2c',
  i18n: 'lcd',
  category: 'displays',
  w: 330,
  h: 144,
  variant: 'LCD1602 blue backlight + PCF8574T I2C backpack (HW-061), default address 0x27 (0x3F on PCF8574A)',
  pins: [
    pin('GND', 'GND', 10, 50, 'ground', 'plug', { required: true }),
    pin('VCC', 'VCC', 10, 60, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('SDA', 'SDA', 10, 70, 'bidir', 'plug', { required: true, tags: ['I2C'] }),
    pin('SCL', 'SCL', 10, 80, 'input', 'plug', { required: true, tags: ['I2C'] }),
  ],
  props: [
    { key: 'line1', label: 'prop.line1', type: 'text', default: 'IlmHub Circuits', maxLength: 16 },
    { key: 'line2', label: 'prop.line2', type: 'text', default: 'LCD1602 I2C', maxLength: 16 },
  ],
  render: (p) => {
    const l1 = str(p.line1, '').slice(0, 16);
    const l2 = str(p.line2, '').slice(0, 16);
    let s = pcb(18, 0, 312, 144, { color: '#2f9a3c', holes: [[28, 10, 5], [320, 10, 5], [28, 134, 5], [320, 134, 5]] });
    // backpack header (from behind) protruding left
    s += rect(14, 42, 14, 46, { fill: '#111214', rx: 1 });
    s += maleRowSide(12, [50, 60, 70, 80], 'left', 12);
    const lab = ['GND', 'VCC', 'SDA', 'SCL'];
    lab.forEach((l, i) => (s += text(32, 52 + i * 10, l, { size: 4, fill: '#eaf7ec', anchor: 'start' })));
    // 16 pad row on top
    for (let i = 0; i < 16; i++) s += circle(70 + i * 10, 9, 2.6, { fill: '#d9c27a', stroke: '#9b7f34', sw: 0.4 });
    // bezel + glass
    s += rect(52, 22, 262, 100, { fill: '#121315', rx: 3 });
    s += rect(64, 34, 238, 76, { fill: 'url(#ih-lcd)', rx: 1.5 });
    // character cells
    for (let r = 0; r < 2; r++) for (let c = 0; c < 16; c++) s += rect(70 + c * 14.2, 44 + r * 30, 12.2, 22, { fill: '#2a5be0', opacity: 0.55 });
    const row = (y: number, t: string) =>
      `<text x="70.5" y="${y}" font-family="ui-monospace,Consolas,monospace" font-size="19" font-weight="600" fill="#f2f7ff" textLength="${Math.max(1, t.length) * 14.2 - 2}" lengthAdjust="spacingAndGlyphs">${esc(t)}</text>`;
    if (l1) s += row(61.5, l1);
    if (l2) s += row(91.5, l2);
    s += text(183, 139, 'LCD1602 · I2C 0x27', { size: 4.4, fill: '#e6f5e8' });
    return s;
  },
  source: 'HW-061 PCF8574T backpack silkscreen: GND, VCC, SDA, SCL; NXP PCF8574 datasheet (address 0x20–0x27).',
  pinOrderVerified: true,
};

