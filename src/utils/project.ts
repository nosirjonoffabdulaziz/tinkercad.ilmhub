import type { CircuitData, ComponentInstance, Project } from '../types';
import { uid } from './id';

export const SCHEMA = 'ilmhub-circuits' as const;
export const SCHEMA_VERSION = 1;

export function newProject(name: string, data?: Partial<CircuitData>, template?: string): Project {
  const now = Date.now();
  return {
    schema: SCHEMA,
    version: SCHEMA_VERSION,
    id: uid('prj'),
    name,
    createdAt: now,
    updatedAt: now,
    template,
    components: data?.components ?? [],
    wires: data?.wires ?? [],
    notes: data?.notes ?? [],
  };
}

const PREFIX: Record<string, string> = {
  breadboard_mb102: 'BB',
  led_5mm: 'LED',
  resistor: 'R',
  push_button: 'SW',
  potentiometer: 'RV',
  seg7_1digit_595: 'DISP',
  tm1637_4digit: 'DISP',
  max7219_matrix: 'MTX',
  hc_sr04: 'US',
  lcd1602_i2c: 'LCD',
  joystick_ky023: 'JOY',
  arduino_uno_r3: 'UNO',
  ir_remote_17key: 'RMT',
  ky022_ir_receiver: 'IR',
  stepper_28byj48: 'M',
  uln2003_driver: 'DRV',
  water_level_hw038: 'WL',
  ky038_sound: 'MIC',
  rgb_led: 'RGB',
  rtc_ds3231: 'RTC',
  keypad_4x4_membrane: 'KP',
  keypad_4x4_pcb: 'KP',
  rfid_rc522: 'RFID',
  rfid_card: 'CARD',
  rfid_fob: 'TAG',
  servo_sg90: 'SERVO',
  relay_ky019: 'K',
  battery_9v_connector: 'BAT',
  dht11_module: 'DHT',
  buzzer: 'BZ',
  ldr_gl5528: 'LDR',
  seg7_5161as: 'SEG',
  seg7_5641as: 'SEG',
  matrix_1088as: 'MTX',
  ir_vs1838b: 'IR',
  usb_ab_cable: 'USB',
  breadboard_half: 'BB',
  dht22_module: 'DHT',
  rtc_ds1302: 'RTC',
  hc05_bluetooth: 'BT',
  soil_moisture: 'SOIL',
  pir_hcsr501: 'PIR',
  gear_motor_tt: 'M',
  mq2_gas: 'GAS',
  relay_4ch: 'K',
};

/** Next free designator such as R3, LED2. */
export function nextName(type: string, existing: ComponentInstance[]): string {
  const prefix = PREFIX[type] ?? 'U';
  let max = 0;
  for (const c of existing) {
    const m = c.name.match(/^([A-Z]+)(\d+)$/);
    if (m && m[1] === prefix) max = Math.max(max, Number(m[2]));
  }
  return `${prefix}${max + 1}`;
}

export function cloneData(d: CircuitData): CircuitData {
  return JSON.parse(JSON.stringify({ components: d.components, wires: d.wires, notes: d.notes })) as CircuitData;
}
