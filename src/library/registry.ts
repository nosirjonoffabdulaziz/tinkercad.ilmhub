import type { Category, ComponentDef, PinDef, PropValue, WireKind } from '../types';
import { breadboardDef } from './breadboard';
import { buzzerDef, ledDef, ldrDef, matrix1088Def, potentiometerDef, pushButtonDef, resistorDef, rgbLedDef, seg5161Def, seg5641Def, vs1838bDef } from './parts/basic';
import { arduinoUnoDef, usbCableDef } from './parts/boards';
import { lcdI2cDef, max7219Def, seg595Def, tm1637Def } from './parts/displays';
import { dht11Def, ds3231Def, hcsr04Def, ky022Def, ky038Def, waterDef } from './parts/sensors';
import { irRemoteDef, joystickDef, keypadMembraneDef, keypadPcbDef, rc522Def, rfidCardDef, rfidFobDef } from './parts/input';
import { batteryDef, relayDef, servoDef, stepperDef, uln2003Def } from './parts/actuators';
import { resolvePins } from '../utils/geometry';

export const ALL_DEFS: ComponentDef[] = [
  breadboardDef,
  ledDef,
  resistorDef,
  pushButtonDef,
  potentiometerDef,
  seg595Def,
  tm1637Def,
  max7219Def,
  hcsr04Def,
  lcdI2cDef,
  joystickDef,
  arduinoUnoDef,
  irRemoteDef,
  ky022Def,
  stepperDef,
  uln2003Def,
  waterDef,
  ky038Def,
  rgbLedDef,
  ds3231Def,
  keypadMembraneDef,
  rc522Def,
  rfidCardDef,
  rfidFobDef,
  servoDef,
  relayDef,
  batteryDef,
  dht11Def,
  buzzerDef,
  ldrDef,
  seg5161Def,
  seg5641Def,
  matrix1088Def,
  keypadPcbDef,
  vs1838bDef,
  usbCableDef,
];

const BY_TYPE = new Map(ALL_DEFS.map((d) => [d.type, d]));

export function getDef(type: string): ComponentDef | undefined {
  return BY_TYPE.get(type);
}

export function defaultProps(def: ComponentDef): Record<string, PropValue> {
  const out: Record<string, PropValue> = {};
  for (const p of def.props ?? []) out[p.key] = p.default;
  return out;
}

/** Sanitises a props object against the definition (used on import and on edit). */
export function sanitizeProps(def: ComponentDef, input: unknown): Record<string, PropValue> {
  const out = defaultProps(def);
  if (!input || typeof input !== 'object') return out;
  const src = input as Record<string, unknown>;
  for (const p of def.props ?? []) {
    const v = src[p.key];
    if (p.type === 'select' && typeof v === 'string' && p.options?.some((o) => o.value === v)) out[p.key] = v;
    if (p.type === 'number' && typeof v === 'number' && Number.isFinite(v)) out[p.key] = Math.min(p.max ?? Infinity, Math.max(p.min ?? -Infinity, v));
    if (p.type === 'text' && typeof v === 'string') out[p.key] = v.replace(/[\u0000-\u001f]/g, '').slice(0, p.maxLength ?? 64);
    if (p.type === 'boolean' && typeof v === 'boolean') out[p.key] = v;
  }
  return out;
}

export function pinsOf(type: string, props: Record<string, PropValue>): PinDef[] {
  const def = getDef(type);
  return def ? resolvePins(def, props) : [];
}

/* ------------------------------------------------------------------ Library entries (kit numbering) */

export interface LibraryEntry {
  id: string;
  /** Number in the IlmHub kit list (1–33) */
  kitNo: number;
  category: Category;
  /** i18n name key suffix (comp.<i18n>.name) */
  i18n: string;
  type?: string;
  props?: Record<string, PropValue>;
  wireKind?: WireKind;
  /** Short tag such as DRIVER / ACCESSORY */
  badge?: 'driver' | 'accessory' | 'nodriver';
}

export const LIBRARY: LibraryEntry[] = [
  { id: 'breadboard', kitNo: 1, category: 'basic', i18n: 'breadboard', type: 'breadboard_mb102' },
  { id: 'led-red', kitNo: 2, category: 'basic', i18n: 'ledRed', type: 'led_5mm', props: { color: 'red' } },
  { id: 'led-green', kitNo: 2, category: 'basic', i18n: 'ledGreen', type: 'led_5mm', props: { color: 'green' } },
  { id: 'led-yellow', kitNo: 2, category: 'basic', i18n: 'ledYellow', type: 'led_5mm', props: { color: 'yellow' } },
  { id: 'led-blue', kitNo: 2, category: 'basic', i18n: 'ledBlue', type: 'led_5mm', props: { color: 'blue' } },
  { id: 'resistor', kitNo: 3, category: 'basic', i18n: 'resistor', type: 'resistor' },
  { id: 'button', kitNo: 4, category: 'input', i18n: 'pushbutton', type: 'push_button' },
  { id: 'pot', kitNo: 5, category: 'input', i18n: 'potentiometer', type: 'potentiometer' },
  { id: 'seg595', kitNo: 6, category: 'displays', i18n: 'seg595', type: 'seg7_1digit_595', badge: 'driver' },
  { id: 'tm1637', kitNo: 7, category: 'displays', i18n: 'tm1637', type: 'tm1637_4digit', badge: 'driver' },
  { id: 'max7219', kitNo: 8, category: 'displays', i18n: 'max7219', type: 'max7219_matrix', badge: 'driver' },
  { id: 'hcsr04', kitNo: 9, category: 'sensors', i18n: 'hcsr04', type: 'hc_sr04' },
  { id: 'lcd', kitNo: 10, category: 'displays', i18n: 'lcd', type: 'lcd1602_i2c' },
  { id: 'joystick', kitNo: 11, category: 'input', i18n: 'joystick', type: 'joystick_ky023' },
  { id: 'arduino', kitNo: 12, category: 'boards', i18n: 'arduino', type: 'arduino_uno_r3' },
  { id: 'ir-remote', kitNo: 13, category: 'input', i18n: 'irRemote', type: 'ir_remote_17key', badge: 'accessory' },
  { id: 'ky022', kitNo: 13, category: 'sensors', i18n: 'ky022', type: 'ky022_ir_receiver' },
  { id: 'stepper', kitNo: 14, category: 'actuators', i18n: 'stepper', type: 'stepper_28byj48' },
  { id: 'uln2003', kitNo: 14, category: 'actuators', i18n: 'uln2003', type: 'uln2003_driver', badge: 'driver' },
  { id: 'water', kitNo: 15, category: 'sensors', i18n: 'water', type: 'water_level_hw038' },
  { id: 'jumper-mm', kitNo: 16, category: 'wiring', i18n: 'jumperMM', wireKind: 'mm' },
  { id: 'jumper-mf', kitNo: 16, category: 'wiring', i18n: 'jumperMF', wireKind: 'mf' },
  { id: 'jumper-ff', kitNo: 16, category: 'wiring', i18n: 'jumperFF', wireKind: 'ff' },
  { id: 'ky038', kitNo: 17, category: 'sensors', i18n: 'ky038', type: 'ky038_sound' },
  { id: 'rgb', kitNo: 18, category: 'basic', i18n: 'rgbled', type: 'rgb_led' },
  { id: 'ds3231', kitNo: 19, category: 'sensors', i18n: 'ds3231', type: 'rtc_ds3231' },
  { id: 'keypad-membrane', kitNo: 20, category: 'input', i18n: 'keypadMembrane', type: 'keypad_4x4_membrane' },
  { id: 'rc522', kitNo: 21, category: 'input', i18n: 'rc522', type: 'rfid_rc522' },
  { id: 'rfid-card', kitNo: 21, category: 'input', i18n: 'rfidCard', type: 'rfid_card', badge: 'accessory' },
  { id: 'rfid-fob', kitNo: 21, category: 'input', i18n: 'rfidFob', type: 'rfid_fob', badge: 'accessory' },
  { id: 'servo', kitNo: 22, category: 'actuators', i18n: 'servo', type: 'servo_sg90' },
  { id: 'relay', kitNo: 23, category: 'actuators', i18n: 'relay', type: 'relay_ky019' },
  { id: 'battery', kitNo: 24, category: 'power', i18n: 'battery9v', type: 'battery_9v_connector' },
  { id: 'dht11', kitNo: 25, category: 'sensors', i18n: 'dht11', type: 'dht11_module' },
  { id: 'buzzer-active', kitNo: 26, category: 'actuators', i18n: 'buzzerActive', type: 'buzzer', props: { type: 'active' } },
  { id: 'buzzer-passive', kitNo: 26, category: 'actuators', i18n: 'buzzerPassive', type: 'buzzer', props: { type: 'passive' } },
  { id: 'ldr', kitNo: 27, category: 'sensors', i18n: 'ldr', type: 'ldr_gl5528' },
  { id: 'seg5161', kitNo: 28, category: 'displays', i18n: 'seg5161', type: 'seg7_5161as', badge: 'nodriver' },
  { id: 'seg5641', kitNo: 29, category: 'displays', i18n: 'seg5641', type: 'seg7_5641as', badge: 'nodriver' },
  { id: 'matrix1088', kitNo: 30, category: 'displays', i18n: 'matrix1088', type: 'matrix_1088as', badge: 'nodriver' },
  { id: 'keypad-pcb', kitNo: 31, category: 'input', i18n: 'keypadPcb', type: 'keypad_4x4_pcb' },
  { id: 'vs1838b', kitNo: 32, category: 'sensors', i18n: 'vs1838b', type: 'ir_vs1838b' },
  { id: 'usb', kitNo: 33, category: 'boards', i18n: 'usbcable', type: 'usb_ab_cable' },
];

export const CATEGORIES: Category[] = ['basic', 'boards', 'displays', 'sensors', 'input', 'actuators', 'power', 'wiring'];
