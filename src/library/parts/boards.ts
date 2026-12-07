import type { ComponentDef, PinDef } from '../../types';
import { circle, ellipse, femaleHeader, path, rect, smd, text } from '../art/kit';
import { pin } from './basic';

/**
 * Arduino UNO R3 (CH340G USB-serial clone).
 * Header coordinates follow the UNO R3 reference layout (in mils, origin board corner):
 * digital row y = 2.000", power / analog row y = 0.100"; D7→D8 gap = 0.160".
 * Local frame: x = mil/10 + 30 (USB jack protrudes on the left), y-down.
 */
const X = (mil: number) => mil / 10 + 30;
const TOP = 10;
const BOT = 200;

const digital: [string, string, number, Partial<PinDef>][] = [
  ['SCL', 'SCL', 740, { kind: 'bidir', tags: ['I2C SCL', '= A5'] }],
  ['SDA', 'SDA', 840, { kind: 'bidir', tags: ['I2C SDA', '= A4'] }],
  ['AREF', 'AREF', 940, { kind: 'control', tags: ['Analog reference'] }],
  ['GND_T', 'GND', 1040, { kind: 'ground' }],
  ['D13', 'D13', 1140, { tags: ['SPI SCK', 'LED L'] }],
  ['D12', 'D12', 1240, { tags: ['SPI MISO'] }],
  ['D11', 'D11', 1340, { tags: ['PWM', 'SPI MOSI'] }],
  ['D10', 'D10', 1440, { tags: ['PWM', 'SPI SS'] }],
  ['D9', 'D9', 1540, { tags: ['PWM'] }],
  ['D8', 'D8', 1640, {}],
  ['D7', 'D7', 1800, {}],
  ['D6', 'D6', 1900, { tags: ['PWM'] }],
  ['D5', 'D5', 2000, { tags: ['PWM'] }],
  ['D4', 'D4', 2100, {}],
  ['D3', 'D3', 2200, { tags: ['PWM', 'INT1'] }],
  ['D2', 'D2', 2300, { tags: ['INT0'] }],
  ['D1', 'D1/TX', 2400, { tags: ['UART TX'] }],
  ['D0', 'D0/RX', 2500, { tags: ['UART RX'] }],
];

const power: [string, string, number, Partial<PinDef>][] = [
  ['NC', 'NC', 1100, { kind: 'nc' }],
  ['IOREF', 'IOREF', 1200, { kind: 'control', tags: ['= 5V logic'] }],
  ['RESET', 'RESET', 1300, { kind: 'control', tags: ['active LOW'] }],
  ['3V3', '3.3V', 1400, { kind: 'power_out', voltage: 3.3, tags: ['max 50 mA'] }],
  ['5V', '5V', 1500, { kind: 'power_out', voltage: 5 }],
  ['GND_P1', 'GND', 1600, { kind: 'ground' }],
  ['GND_P2', 'GND', 1700, { kind: 'ground' }],
  ['VIN', 'VIN', 1800, { kind: 'power_in', vmax: 12, tags: ['7–12 V recommended'] }],
  ['A0', 'A0', 2000, { kind: 'analog', tags: ['ADC', 'D14'] }],
  ['A1', 'A1', 2100, { kind: 'analog', tags: ['ADC', 'D15'] }],
  ['A2', 'A2', 2200, { kind: 'analog', tags: ['ADC', 'D16'] }],
  ['A3', 'A3', 2300, { kind: 'analog', tags: ['ADC', 'D17'] }],
  ['A4', 'A4', 2400, { kind: 'analog', tags: ['ADC', 'I2C SDA'] }],
  ['A5', 'A5', 2500, { kind: 'analog', tags: ['ADC', 'I2C SCL'] }],
];

const UNO_PINS: PinDef[] = [
  ...digital.map(([id, label, mil, extra]) => pin(id, label, X(mil), TOP, extra.kind ?? 'digital', 'socket', { ...extra, ...(extra.kind === 'ground' ? {} : { vmax: 5 }) })),
  ...power.map(([id, label, mil, extra]) => pin(id, label, X(mil), BOT, extra.kind ?? 'digital', 'socket', { ...extra })),
  pin('USB', 'USB-B', 8, 58, 'connector', 'socket', { tags: ['5 V USB power + serial'] }),
  pin('DC_POS', 'DC jack (+)', 10, 162, 'power_in', 'socket', { vmax: 12, tags: ['center positive', '→ VIN via diode'] }),
  pin('DC_NEG', 'DC jack (−)', 10, 176, 'ground', 'socket'),
];

function unoArt(): string {
  const W = '#f4f7fc';
  const BOARD = '#1b5cad';
  let s = '';
  // board outline (UNO R3 shape, bevelled corner on the right edge)
  const outline = 'M34 0 H289 V52 L300 61 V206 a4 4 0 0 1 -4 4 H34 a4 4 0 0 1 -4 -4 V4 a4 4 0 0 1 4 -4 Z';
  s += `<path d="${outline}" transform="translate(1.6 2.6)" fill="#000" opacity=".2"/>`;
  s += path(outline, { fill: BOARD, stroke: '#0f3f7c', sw: 1 });
  s += path('M35.5 1.6 H287.5 V52.6 L298.4 61.6 V205.6 a3 3 0 0 1 -3 3 H35 a3 3 0 0 1 -3 -3 V4 a2.4 2.4 0 0 1 2.4 -2.4 Z', { stroke: 'rgba(255,255,255,.14)', sw: 0.8 });
  // mounting holes
  for (const [mx, my] of [
    [88, 10],
    [289.5, 69],
    [289.5, 174],
    [83, 198],
  ] as [number, number][]) {
    s += circle(mx, my, 7, { fill: '#2a6cc0' });
    s += circle(mx, my, 5.6, { fill: '#ffffff', stroke: '#c9d3e1', sw: 0.6 });
  }
  // USB-B jack
  s += ellipse(37, 84, 5, 3, { fill: '#c9ced6', stroke: '#8a919b', sw: 0.5 });
  s += rect(2, 37, 64, 46, { fill: '#8f959e', rx: 1.6 });
  s += rect(2, 37, 62, 44, { fill: 'url(#ih-metal)', rx: 1.6, stroke: '#7b828c', sw: 0.7 });
  s += rect(5, 40, 56, 38, { fill: '#d9dde3', rx: 1, opacity: 0.85 });
  for (let i = 0; i < 6; i++) s += rect(64, 42 + i * 6.6, 2.6, 3, { fill: '#aab0b9' });
  // DC barrel jack
  s += rect(56, 160, 9, 30, { fill: 'url(#ih-metal)', rx: 1.4, stroke: '#7b828c', sw: 0.5 });
  s += rect(12, 154, 46, 42, { fill: '#1c1d20', rx: 2.4, stroke: '#000', sw: 0.6 });
  s += rect(12, 154, 14, 42, { fill: '#2a2b2f', rx: 2.4 });
  s += rect(32, 158, 22, 34, { fill: '#232427', rx: 1.6 });
  s += rect(29, 196, 8, 7, { fill: 'url(#ih-metal)', rx: 1 }) + rect(47, 196, 8, 7, { fill: '#cfd4da', rx: 1 });
  // reset button
  s += rect(32, 7, 6, 4.6, { fill: '#cfd4da', rx: 0.6 }) + rect(64, 7, 6, 4.6, { fill: '#cfd4da', rx: 0.6 });
  s += rect(32, 22, 6, 4.6, { fill: '#cfd4da', rx: 0.6 }) + rect(64, 22, 6, 4.6, { fill: '#cfd4da', rx: 0.6 });
  s += rect(36, 5, 30, 23.6, { fill: '#eceef1', rx: 1.4, stroke: '#b9bfc8', sw: 0.6 });
  s += circle(51, 16.8, 6.6, { fill: '#9b1510' }) + circle(51, 16.4, 6, { fill: '#e2231a' }) + ellipse(49, 14, 2.6, 1.6, { fill: '#fff', opacity: 0.35 });
  s += text(51, 34.4, 'RESET', { size: 5.6, fill: W, weight: 800 });
  // headers
  s += femaleHeader(digital.slice(0, 10).map(([, , m]) => X(m)), TOP, true);
  s += femaleHeader(digital.slice(10).map(([, , m]) => X(m)), TOP, true);
  s += femaleHeader(power.slice(0, 8).map(([, , m]) => X(m)), BOT, true);
  s += femaleHeader(power.slice(8).map(([, , m]) => X(m)), BOT, true);
  // header silkscreen (rotated)
  const lbl = (mil: number, y: number, t: string, anchor: 'start' | 'end') => text(X(mil) + 2.3, y, t, { size: 6.4, fill: W, weight: 800, rot: -90, anchor });
  const dl: Record<string, string> = { SCL: 'SCL', SDA: 'SDA', AREF: 'AREF', GND_T: 'GND', D13: '13', D12: '12', D11: '~11', D10: '~10', D9: '~9', D8: '8', D7: '7', D6: '~6', D5: '~5', D4: '4', D3: '~3', D2: '2', D1: 'TX→1', D0: 'RX←0' };
  for (const [id, , mil] of digital) s += lbl(mil, 17, dl[id], 'end');
  const pl: Record<string, string> = { NC: '', IOREF: 'IOREF', RESET: 'RESET', '3V3': '3.3V', '5V': '5V', GND_P1: 'GND', GND_P2: 'GND', VIN: 'VIN', A0: 'A0', A1: 'A1', A2: 'A2', A3: 'A3', A4: 'A4', A5: 'A5' };
  for (const [id, , mil] of power) if (pl[id]) s += lbl(mil, 193, pl[id], 'start');
  // section brackets
  const up = (x1: number, x2: number, y: number) => path(`M${x1} ${y - 3.4} V${y} H${x2} V${y - 3.4}`, { stroke: W, sw: 1.1 });
  const down = (x1: number, x2: number, y: number) => path(`M${x1} ${y + 3.4} V${y} H${x2} V${y + 3.4}`, { stroke: W, sw: 1.1 });
  s += text(211, 43.4, 'DIGITAL (PWM~)', { size: 6.6, fill: W, weight: 800 }) + up(148, 273, 48.6);
  s += down(164, 216, 164.6) + text(190, 172.2, 'POWER', { size: 6.6, fill: W, weight: 800 });
  s += down(224, 285, 164.6) + text(254.5, 172.2, 'ANALOG IN', { size: 6.6, fill: W, weight: 800 });
  // small SMD parts (left column, near USB)
  s += smd(73, 30, 7, 16, '#1d1e21', true);
  s += rect(86, 31, 22, 12, { fill: '#1f2023', rx: 0.8 });
  for (const lx of [89, 97, 105]) s += rect(lx - 1.6, 27.6, 3.2, 3.8, { fill: '#cfd4da' }) + rect(lx - 1.6, 42.6, 3.2, 3.8, { fill: '#cfd4da' });
  for (const yy of [54, 64, 83, 93]) s += smd(73, yy, 12, 5, '#b98a52');
  s += smd(74, 72.6, 10, 5, '#1d1e21');
  s += smd(95, 52, 13, 5, '#b98a52') + smd(95, 60.6, 13, 5, '#b98a52');
  // USB-serial QFN
  s += rect(92, 68, 22, 22, { fill: '#1f2023', rx: 1, stroke: '#0b0b0c', sw: 0.5 });
  for (let i = 0; i < 6; i++) {
    const ox = 95.3 + i * 3;
    const oy = 71.3 + i * 3;
    s += rect(ox, 66.2, 1.4, 1.8, { fill: '#cfd4da' }) + rect(ox, 90, 1.4, 1.8, { fill: '#cfd4da' });
    s += rect(90.2, oy, 1.8, 1.4, { fill: '#cfd4da' }) + rect(114, oy, 1.8, 1.4, { fill: '#cfd4da' });
  }
  // TX / RX LEDs
  s += text(124, 70, 'TX', { size: 6.4, fill: W, weight: 800 }) + text(124, 82.4, 'RX', { size: 6.4, fill: W, weight: 800 });
  for (const yy of [64.6, 77]) s += rect(131, yy, 12, 6, { fill: '#e9e3c8', rx: 1 }) + rect(134, yy + 1, 6, 4, { fill: '#f6e27a', rx: 0.6 });
  // crystal 16 MHz
  s += rect(81, 99.6, 40, 16.6, { fill: '#a8aeb7', rx: 8.3 });
  s += rect(81, 99, 39, 16, { fill: 'url(#ih-metal)', rx: 8, stroke: '#7b828c', sw: 0.6 });
  s += rect(84, 101.6, 33, 10.8, { fill: '#d6dae0', rx: 5.4 });
  s += text(100.5, 109.3, '16.000', { size: 6, fill: '#3b4048', weight: 600 });
  // resistor network
  for (const yy of [96, 101.6, 107.2, 112.8]) s += smd(130, yy, 8, 4.4, yy === 101.6 || yy === 107.2 ? '#1d1e21' : '#b98a52');
  // regulators & passives (left)
  s += rect(38, 104, 22, 18, { fill: '#1f2023', rx: 0.8 });
  for (const yy of [105.6, 111.6, 117.6]) s += rect(56, yy, 6, 3.2, { fill: '#cfd4da' });
  s += rect(34, 105, 6, 16, { fill: '#cfd4da' }) + rect(35, 109, 4, 6, { fill: '#f1c24a' });
  s += smd(64, 105, 5, 12, '#d9dde3', true);
  s += rect(37, 130, 9, 18, { fill: '#cfd4da' }) + rect(45, 130, 14, 18, { fill: '#1f2023', rx: 0.6 });
  for (const yy of [131, 137.4, 143.8]) s += rect(59, yy, 9, 3.4, { fill: '#cfd4da' });
  s += rect(91, 125, 21, 13, { fill: '#1f2023', rx: 0.8 });
  for (const yy of [126, 129.4, 132.8, 136.2]) s += rect(87.6, yy - 0.2, 3.6, 1.8, { fill: '#cfd4da' }) + rect(111.8, yy - 0.2, 3.6, 1.8, { fill: '#cfd4da' });
  s += smd(77, 141, 7, 10, '#d9dde3', true) + smd(97, 142, 5, 11, '#b98a52', true) + rect(112, 145.6, 11, 4.4, { fill: '#1f2023' }) + rect(112, 142, 3, 12, { fill: '#cfd4da' }) + rect(120, 142, 3, 12, { fill: '#cfd4da' });
  // electrolytic capacitors 47 µF / 25 V
  for (const cx of [94, 120]) {
    s += circle(cx, 172, 12.4, { fill: '#1f2023' });
    s += circle(cx, 171, 11.2, { fill: 'url(#ih-metal)', stroke: '#8a919b', sw: 0.5 });
    s += path(`M${cx - 9.6} 176.6 a11.2 11.2 0 0 0 19.2 0 a14 14 0 0 1 -19.2 0 z`, { fill: '#2b2d31' });
    s += text(cx, 169.6, '47', { size: 6.4, fill: '#24272c', weight: 700 }) + text(cx, 176.4, '25V', { size: 6.4, fill: '#24272c', weight: 700 });
  }
  s += rect(98, 193, 20, 9, { fill: '#1f2023', rx: 0.6 }) + rect(96, 193.6, 4, 7.8, { fill: '#cfd4da' }) + rect(116, 193.6, 4, 7.8, { fill: '#cfd4da' });
  // ATmega328P-PU (DIP-28)
  s += rect(133.6, 124.6, 145, 36, { fill: '#000', opacity: 0.25, rx: 2 });
  s += rect(132, 122.6, 146, 36, { fill: '#232427', rx: 2, stroke: '#0b0b0c', sw: 0.6 });
  for (let i = 0; i < 14; i++) {
    const px = 140 + i * 10;
    s += rect(px - 2.2, 123.8, 4.4, 3, { fill: '#f1f3f6' }) + rect(px - 2.2, 154.2, 4.4, 3, { fill: '#f1f3f6' });
  }
  s += circle(157, 140.6, 2.8, { fill: '#141416' }) + circle(256, 140.6, 2.8, { fill: '#141416' });
  s += text(205, 139.4, 'ATMEGA328P', { size: 6.6, fill: '#e5e7eb', weight: 500 }) + text(205, 148.4, 'PU', { size: 6.6, fill: '#e5e7eb', weight: 500 });
  // board name
  s += rect(178, 57, 52, 25, { rx: 12.5, stroke: W, sw: 2.2 });
  s += text(204, 76.4, 'UNO', { size: 17, fill: W, weight: 700 });
  s += text(204, 97, 'R3', { size: 10.5, fill: W, weight: 700 });
  // small passives centre
  s += smd(179, 108, 8, 4.4, '#b98a52') + smd(180, 113.6, 6, 5, '#1d1e21', true) + smd(195, 107, 11, 4.4, '#b98a52');
  // ON LED
  s += rect(258, 70.6, 12, 6, { fill: '#e9e3c8', rx: 1 }) + rect(261, 71.6, 6, 4, { fill: '#f6e27a', rx: 0.6 });
  s += text(272, 76.4, 'ON', { size: 6.4, fill: W, weight: 800, anchor: 'start' });
  s += smd(262, 95, 7, 18, '#1d1e21', true);
  // ICSP 2×3
  s += text(285.5, 89, 'ICSP', { size: 6.2, fill: W, weight: 800 });
  s += rect(275, 92, 21, 29, { fill: '#1f2023', rx: 1.4, stroke: '#0b0b0c', sw: 0.5 });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) s += rect(279.4 + c * 9.2 - 1.4, 97.6 + r * 8.6 - 1.4, 2.8, 2.8, { fill: 'url(#ih-gold)', rx: 0.4 });
  return s;
}

let unoCache = '';
export const arduinoUnoDef: ComponentDef = {
  type: 'arduino_uno_r3',
  i18n: 'arduino',
  category: 'boards',
  w: 300,
  h: 210,
  variant: 'Arduino UNO R3 compatible · CH340G USB-serial · ATmega328P · R3 header layout (SDA/SCL near AREF)',
  pins: UNO_PINS,
  internalNets: [
    ['GND_T', 'GND_P1', 'GND_P2', 'DC_NEG'],
    ['SDA', 'A4'],
    ['SCL', 'A5'],
    ['IOREF', '5V', 'USB'],
    ['VIN', 'DC_POS'],
  ],
  render: () => (unoCache ||= unoArt()),
  source: 'Arduino UNO Rev3 reference design & A000066 datasheet; header coordinates from the UNO Eagle layout (D7–D8 gap 160 mil).',
  pinOrderVerified: true,
};

/* ------------------------------------------------------------------ USB A–B cable */
export const usbCableDef: ComponentDef = {
  type: 'usb_ab_cable',
  i18n: 'usbcable',
  category: 'boards',
  w: 230,
  h: 44,
  variant: 'USB 2.0 Type-A (computer) to Type-B (Arduino) cable; B-plug tip = connection point',
  pins: [pin('USB_B', 'USB-B plug (5 V from PC)', 230, 22, 'power_out', 'plug', { voltage: 5, tags: ['VBUS', 'D+', 'D−', 'GND'] })],
  render: () => {
    let s = '';
    // cable
    s += path('M58 22 C100 22 110 22 150 22', { stroke: '#1f6fd6', sw: 9, extra: 'stroke-linecap="round" opacity=".9"' });
    s += path('M58 20 C100 20 110 20 150 20', { stroke: '#6aa9f5', sw: 2, opacity: 0.6 });
    // USB-A plug (left)
    s += rect(0, 13, 26, 18, { fill: 'url(#ih-metal)', stroke: '#6b7280', sw: 0.7, rx: 1 });
    s += rect(4, 18, 16, 3, { fill: '#2a2c31' }) + rect(4, 24, 16, 2.4, { fill: '#e5e7eb' });
    s += rect(26, 9, 34, 26, { fill: '#1e5fc2', rx: 3, opacity: 0.92 }) + rect(28, 12, 30, 6, { fill: '#fff', opacity: 0.18, rx: 2 });
    // USB-B plug (right)
    s += rect(150, 8, 46, 28, { fill: '#1e5fc2', rx: 3, opacity: 0.92 }) + rect(153, 11, 40, 6, { fill: '#fff', opacity: 0.18, rx: 2 });
    s += path('M196 9 h26 l8 6 v14 l-8 6 h-26 z', { fill: 'url(#ih-metal)', stroke: '#6b7280', sw: 0.7 });
    s += text(172, 26, 'USB', { size: 6, fill: '#e6efff', weight: 800 });
    return s;
  },
  source: 'USB 2.0 specification (Type-A / Type-B connectors).',
  pinOrderVerified: true,
};
