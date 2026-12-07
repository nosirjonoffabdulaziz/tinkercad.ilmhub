import type { ComponentDef, PinDef } from '../../types';
import { chip, circle, crystal, ellipse, femaleHeader, line, maleRowSide, path, pcb, rect, smd, text } from '../art/kit';
import { pin } from './basic';

/* --------------------------------------------- Joystick KY-023 */
export const joystickDef: ComponentDef = {
  type: 'joystick_ky023',
  i18n: 'joystick',
  category: 'input',
  w: 150,
  h: 104,
  variant: 'KY-023 dual-axis joystick (2 × 10 kΩ pots + push switch): GND, +5V, VRx, VRy, SW',
  pins: [
    pin('GND', 'GND', 10, 30, 'ground', 'plug', { required: true }),
    pin('VCC', '+5V', 10, 40, 'power_in', 'plug', { required: true, vmax: 5.5 }),
    pin('VRX', 'VRx', 10, 50, 'analog', 'plug', { required: true }),
    pin('VRY', 'VRy', 10, 60, 'analog', 'plug', { required: true }),
    pin('SW', 'SW', 10, 70, 'output', 'plug', { tags: ['to GND when pressed (use INPUT_PULLUP)'] }),
  ],
  render: () => {
    let s = pcb(16, 0, 134, 104, { color: '#17181b', holes: [[30, 12, 5], [136, 12, 5], [30, 92, 5], [136, 92, 5]] });
    s += maleRowSide(10, [30, 40, 50, 60, 70], 'left', 14);
    ['GND', '+5V', 'VRx', 'VRy', 'SW'].forEach((l, i) => (s += text(21, 31.6 + i * 10, l, { size: 3.8, fill: '#e5e7eb', anchor: 'start' })));
    s += rect(52, 18, 68, 68, { fill: 'url(#ih-metal)', rx: 2, stroke: '#6b7280', sw: 0.6 });
    s += rect(80, 80, 12, 16, { fill: '#6b7280', rx: 1 });
    s += circle(88, 53, 36, { fill: '#000', opacity: 0.25 });
    s += circle(86, 51, 35, { fill: '#232427', stroke: '#0a0a0b', sw: 1 });
    s += circle(86, 51, 24, { fill: '#2d2f33', stroke: '#141516', sw: 1 });
    for (let a = 0; a < 360; a += 12) {
      const r1 = 25;
      const r2 = 33;
      const rad = (a * Math.PI) / 180;
      s += line(86 + r1 * Math.cos(rad), 51 + r1 * Math.sin(rad), 86 + r2 * Math.cos(rad), 51 + r2 * Math.sin(rad), '#1a1b1e', 1.4);
    }
    s += ellipse(78, 42, 9, 6, { fill: '#fff', opacity: 0.06 });
    s += text(128, 98, 'R1', { size: 3.6, fill: '#e5e7eb' });
    return s;
  },
  source: 'KY-023 silkscreen (GND, +5V, VRx, VRy, SW).',
  pinOrderVerified: true,
};

/* --------------------------------------------- 4x4 membrane keypad */
const keypadMemPins: PinDef[] = ['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4'].map((l, i) =>
  pin(l, `${i + 1} · ${l}`, 100 + i * 10, 410, 'passive', 'socket', { required: true, tags: [l.startsWith('R') ? 'row' : 'column'] }),
);

const KEYS = [
  ['1', '2', '3', 'A'],
  ['4', '5', '6', 'B'],
  ['7', '8', '9', 'C'],
  ['*', '0', '#', 'D'],
];

export const keypadMembraneDef: ComponentDef = {
  type: 'keypad_4x4_membrane',
  i18n: 'keypadMembrane',
  category: 'input',
  w: 270,
  h: 420,
  variant: '4×4 matrix membrane keypad, 8-way female connector: pins 1–4 = R1–R4, 5–8 = C1–C4 (left → right, keys facing up)',
  pins: keypadMemPins,
  render: () => {
    let s = '';
    // ribbon
    s += rect(92, 290, 86, 108, { fill: '#a7e3c9', opacity: 0.75 });
    for (let i = 0; i < 8; i++) s += rect(98 + i * 10, 290, 4, 108, { fill: '#c9cfd6', opacity: 0.9 });
    s += femaleHeader(keypadMemPins.map((p) => p.x), 410, true);
    s += rect(91, 400, 88, 18, { fill: '#202124', rx: 1 });
    for (const p of keypadMemPins) s += rect(p.x - 2.2, 407.8, 4.4, 4.4, { fill: '#050506', stroke: '#3a3b3f', sw: 0.4 });
    // face
    s += rect(3, 3, 270, 300, { fill: '#000', opacity: 0.18, rx: 10 });
    s += rect(0, 0, 270, 300, { fill: '#1d1e21', rx: 10, stroke: '#0b0b0c', sw: 1 });
    s += rect(10, 10, 250, 280, { fill: 'none', rx: 6, stroke: '#cfd4da', sw: 1.2 });
    KEYS.forEach((row, r) =>
      row.forEach((k, c) => {
        const red = /[A-D*#]/.test(k);
        const x = 24 + c * 58;
        const y = 26 + r * 66;
        s += rect(x, y, 48, 50, { fill: red ? '#e0393e' : '#4fa3e3', rx: 5, stroke: 'rgba(255,255,255,.55)', sw: 1.4 });
        s += text(x + 24, y + 33, k, { size: 22, fill: '#fff', weight: 700 });
      }),
    );
    return s;
  },
  source: 'Common 4×4 membrane keypad pinout (pin 1–4 rows, 5–8 columns).',
  pinOrderVerified: true,
};

/* --------------------------------------------- 4x4 PCB keypad (16 tactile buttons) */
const keypadPcbOrder = ['C4', 'C3', 'C2', 'C1', 'R1', 'R2', 'R3', 'R4'];
export const keypadPcbDef: ComponentDef = {
  type: 'keypad_4x4_pcb',
  i18n: 'keypadPcb',
  category: 'input',
  w: 260,
  h: 250,
  variant: '4×4 keypad PCB with 16 × 6 mm tactile switches (S1–S16); header C4 C3 C2 C1 R1 R2 R3 R4',
  pins: keypadPcbOrder.map((l, i) => pin(l, l, 10, 70 + i * 10, 'passive', 'plug', { required: true, tags: [l.startsWith('R') ? 'row' : 'column'] })),
  render: () => {
    let s = pcb(16, 0, 244, 250, { color: '#1f9b48' });
    s += maleRowSide(10, keypadPcbOrder.map((_, i) => 70 + i * 10), 'left', 14);
    keypadPcbOrder.forEach((l, i) => (s += text(22, 71.5 + i * 10, l, { size: 4.4, fill: '#fff', anchor: 'start' })));
    s += path('M40 72 C 60 60 60 40 80 34 M40 142 C 70 150 70 200 80 206', { stroke: 'rgba(0,0,0,.18)', sw: 3 });
    for (let r = 0; r < 4; r++)
      for (let c = 0; c < 4; c++) {
        const x = 62 + c * 50;
        const y = 14 + r * 58;
        s += rect(x, y, 36, 36, { fill: 'url(#ih-metal)', rx: 2, stroke: '#7b818a', sw: 0.6 });
        for (const [dx, dy] of [
          [5, 5],
          [31, 5],
          [5, 31],
          [31, 31],
        ])
          s += circle(x + dx, y + dy, 2.4, { fill: '#2a2b2f' });
        s += circle(x + 18, y + 18, 9.5, { fill: '#1c1d20', stroke: '#050505', sw: 0.8 });
        s += rect(x - 3, y + 36, 42, 6, { fill: '#111', opacity: 0.25, rx: 2 });
        s += text(x + 18, y + 50, `S${r * 4 + c + 1}`, { size: 6.5, fill: '#fff', weight: 700 });
      }
    return s;
  },
  source: 'Pictured board silkscreen: C4, C3, C2, C1, R1, R2, R3, R4.',
  pinOrderVerified: true,
};

/* --------------------------------------------- RFID RC522 */
const rc522Order: [string, string, Partial<PinDef>][] = [
  ['3V3', '3.3V', { kind: 'power_in', vmax: 3.6, required: true }],
  ['RST', 'RST', { kind: 'input', required: true }],
  ['GND', 'GND', { kind: 'ground', required: true }],
  ['IRQ', 'IRQ', { kind: 'output' }],
  ['MISO', 'MISO', { kind: 'output', required: true, tags: ['SPI', '3.3 V logic'] }],
  ['MOSI', 'MOSI', { kind: 'input', required: true, tags: ['SPI', '3.3 V logic'] }],
  ['SCK', 'SCK', { kind: 'input', required: true, tags: ['SPI', '3.3 V logic'] }],
  ['SDA', 'SDA/SS', { kind: 'input', required: true, tags: ['SPI chip select', '3.3 V logic'] }],
];

export const rc522Def: ComponentDef = {
  type: 'rfid_rc522',
  i18n: 'rc522',
  category: 'input',
  w: 240,
  h: 154,
  variant: 'MFRC522 13.56 MHz reader board (RFID-RC522), 3.3 V supply, SPI; 8-pin header SDA SCK MOSI MISO IRQ GND RST 3.3V',
  pins: rc522Order.map(([id, label, extra], i) => pin(id, label, 230, 30 + i * 10, extra.kind ?? 'input', 'plug', extra)),
  render: () => {
    let s = pcb(0, 0, 224, 154, { color: '#1f5aa8', holes: [[14, 14, 5], [14, 140, 5], [190, 14, 5], [190, 140, 5]] });
    s += maleRowSide(230, rc522Order.map((_, i) => 30 + i * 10), 'right', 10);
    rc522Order.forEach(([, l], i) => (s += text(222, 31.5 + i * 10, l, { size: 4, fill: '#fff', anchor: 'end' })));
    // antenna coil
    for (let k = 0; k < 4; k++) s += rect(22 + k * 5, 22 + k * 5, 120 - k * 10, 110 - k * 10, { fill: 'none', rx: 10, stroke: '#9ec2f1', sw: 1.1, opacity: 0.55 });
    for (let k = 1; k <= 4; k++) s += path(`M${82 - k * 9} ${77 - k * 7} a${k * 11} ${k * 11} 0 0 1 ${k * 18} 0`, { stroke: '#e6efff', sw: 1.6 });
    s += circle(82, 77, 3, { fill: '#e6efff' });
    s += text(36, 80, 'RFID-RC522', { size: 7, fill: '#e6efff', rot: -90 });
    s += chip(160, 64, 24, 24, 8, 'RC522');
    s += crystal(166, 126, 30, 10);
    for (let i = 0; i < 6; i++) s += smd(152, 18 + i * 8, 7, 4);
    for (let i = 0; i < 3; i++) s += smd(196, 98 + i * 8, 7, 4);
    return s;
  },
  source: 'RFID-RC522 board silkscreen; NXP MFRC522 datasheet (VDD 2.5–3.6 V).',
  pinOrderVerified: true,
};

/* --------------------------------------------- RFID card / key fob (accessories) */
export const rfidCardDef: ComponentDef = {
  type: 'rfid_card',
  i18n: 'rfidCard',
  category: 'input',
  w: 214,
  h: 138,
  variant: 'MIFARE Classic 1K ISO/IEC 14443-A card (13.56 MHz)',
  pins: [],
  accessory: true,
  render: () =>
    rect(2, 3, 214, 135, { fill: '#000', opacity: 0.15, rx: 10 }) +
    rect(0, 0, 214, 135, { fill: '#fbfbfa', rx: 10, stroke: '#d4d6da', sw: 1 }) +
    path('M18 110 q20 -30 40 0 q20 30 40 0', { stroke: '#e5e7eb', sw: 2 }) +
    text(196, 124, 'MIFARE 1K · 13.56 MHz', { size: 6, fill: '#9ca3af', anchor: 'end' }),
  source: 'Supplied with the RC522 kit.',
  pinOrderVerified: true,
};

export const rfidFobDef: ComponentDef = {
  type: 'rfid_fob',
  i18n: 'rfidFob',
  category: 'input',
  w: 110,
  h: 150,
  variant: 'MIFARE Classic 1K key fob (13.56 MHz)',
  pins: [],
  accessory: true,
  render: () => {
    let s = circle(80, 26, 20, { fill: 'none', stroke: 'url(#ih-metal)', sw: 4 });
    s += path('M40 30 C 75 30 98 52 98 90 a43 43 0 1 1 -86 0 C 12 55 20 30 40 30 z', { fill: '#1d4fd6', stroke: '#13379b', sw: 1 });
    s += circle(55, 92, 30, { fill: '#2459e6', stroke: '#173fa8', sw: 1.2 });
    s += ellipse(52, 42, 9, 4.5, { fill: '#173fa8' });
    return s;
  },
  source: 'Supplied with the RC522 kit.',
  pinOrderVerified: true,
};

/* --------------------------------------------- IR remote (Keyes 17-key) */
export const irRemoteDef: ComponentDef = {
  type: 'ir_remote_17key',
  i18n: 'irRemote',
  category: 'input',
  w: 160,
  h: 340,
  variant: 'Keyes 17-key NEC IR remote (CR2025)',
  pins: [],
  accessory: true,
  render: () => {
    let s = rect(3, 4, 160, 340, { fill: '#000', opacity: 0.2, rx: 26 });
    s += rect(0, 0, 160, 340, { fill: '#1a1b1e', rx: 26, stroke: '#000', sw: 1 });
    for (let i = 0; i < 30; i++) s += line(10, 14 + i * 10, 150, 14 + i * 10, '#26272b', 1);
    const btn = (x: number, y: number, fill: string, label: string, color = '#111') =>
      circle(x, y, 17, { fill: '#fff' }) + circle(x, y, 14.5, { fill, stroke: 'rgba(0,0,0,.25)', sw: 0.6 }) + text(x, y + 5, label, { size: 13, fill: color, weight: 700 });
    s += btn(80, 34, '#2f3bd1', '▲', '#cfd7ff') + btn(42, 72, '#2f3bd1', '◀', '#cfd7ff') + btn(80, 72, '#e0393e', 'OK', '#fff') + btn(118, 72, '#2f3bd1', '▶', '#cfd7ff') + btn(80, 110, '#2f3bd1', '▼', '#cfd7ff');
    const nums = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
    nums.forEach((k, i) => {
      const x = 42 + (i % 3) * 38;
      const y = 160 + Math.floor(i / 3) * 40;
      s += btn(x, y, k === '*' || k === '#' ? '#e0393e' : '#f3f4f6', k, k === '*' || k === '#' ? '#fff' : '#111');
    });
    s += text(80, 324, 'KEYES', { size: 14, fill: '#fff', weight: 800 });
    return s;
  },
  source: 'Keyes IR remote kit (NEC protocol).',
  pinOrderVerified: true,
};
