import type { CircuitData } from '../types';
import { Proj } from './kit';

export type Level = 'easy' | 'medium' | 'hard';

export interface TemplateDef {
  id: string;
  level: Level;
  board: 'long' | 'short';
  /** i18n key prefix tpl.<id>.name / .desc */
  build: () => CircuitData;
}

const col = Proj.col;

/** LED with its 220 Ω resistor standing from the cathode column into the − rail; returns the anode column. */
function led(p: Proj, anodeCol: number, color: string, ohms = 220) {
  p.on('led_5mm', 'anode', `E${anodeCol}`, { color });
  p.resToRail(`A${anodeCol + 1}`, 'BN', ohms);
}

/** Push button across the centre channel: left legs in column c, right legs in column c + 2. */
function button(p: Proj, c: number, cap = 'red') {
  return p.on('push_button', '1b', `E${c}`, { cap });
}

/* ================================================================== EASY */

const blink = (): CircuitData => {
  const p = new Proj('short', { lanes: 2 });
  led(p, 16, 'red');
  p.ard('D13', 'A16', 'orange');
  return p.done();
};

const buttonLed = (): CircuitData => {
  const p = new Proj('short', { lanes: 3 });
  led(p, 16, 'red');
  p.ard('D13', 'A16', 'orange');
  button(p, 22);
  p.ard('D2', 'A22', 'yellow');
  p.rail('A24', 'BN');
  return p.done();
};

const traffic = (): CircuitData => {
  const p = new Proj('short', { lanes: 4 });
  led(p, 5, 'red');
  led(p, 10, 'yellow');
  led(p, 15, 'green');
  p.ard('D12', 'A5', 'red');
  p.ard('D11', 'A10', 'yellow');
  p.ard('D10', 'A15', 'green');
  return p.done();
};

const potLed = (): CircuitData => {
  const p = new Proj('short', { lanes: 3 });
  p.plug('potentiometer', ['1', 'w', '3'], 'E3');
  p.rail('A3', 'BN');
  p.rail('A7', 'BP');
  p.ard('A0', 'A5', 'yellow');
  led(p, 20, 'green');
  p.ard('D9', 'A20', 'orange');
  return p.done();
};

const nightLight = (): CircuitData => {
  const p = new Proj('short', { lanes: 3 });
  p.on('ldr_gl5528', '1', 'E4');
  p.rail('A4', 'BP');
  p.on('resistor', '1', 'D5', { resistance: 10000 });
  p.rail('A9', 'BN');
  p.ard('A0', 'A5', 'yellow');
  led(p, 20, 'yellow');
  p.ard('D9', 'A20', 'orange');
  return p.done();
};

const melody = (): CircuitData => {
  const p = new Proj('short', { lanes: 2 });
  p.on('buzzer', 'pos', 'E21', { type: 'passive' });
  p.rail('A24', 'BN');
  p.ard('D8', 'A21', 'orange');
  return p.done();
};

const rgb = (): CircuitData => {
  const p = new Proj('short', { lanes: 4 });
  p.on('rgb_led', 'r', 'E6');
  p.rail('A7', 'BN');
  p.on('resistor', '1', 'B6', { resistance: 220 }, 180);
  p.on('resistor', '1', 'C8', { resistance: 220 });
  p.on('resistor', '1', 'D9', { resistance: 220 });
  p.ard('D11', 'A2', 'red');
  p.ard('D10', 'A12', 'green');
  p.ard('D9', 'A13', 'blue');
  return p.done();
};

const doorbell = (): CircuitData => {
  const p = new Proj('short', { lanes: 3 });
  p.on('buzzer', 'pos', 'E16', { type: 'active' });
  p.rail('A19', 'BN');
  p.ard('D13', 'A16', 'orange');
  button(p, 22, 'blue');
  p.ard('D2', 'A22', 'yellow');
  p.rail('A24', 'BN');
  return p.done();
};

const runningLights = (): CircuitData => {
  const p = new Proj('long', { lanes: 7 });
  const colors = ['red', 'yellow', 'green', 'blue', 'red', 'yellow'];
  const pins = ['D7', 'D6', 'D5', 'D4', 'D3', 'D2'];
  pins.forEach((pin, i) => {
    led(p, 35 + i * 3, colors[i]);
    p.ard(pin, `A${35 + i * 3}`, (['orange', 'yellow', 'green', 'blue', 'purple', 'white'] as const)[i]);
  });
  return p.done();
};

const dht22 = (): CircuitData => {
  const p = new Proj('short', { lanes: 2 });
  p.plug('dht22_module', ['GND', 'VCC', 'DAT'], 'E21');
  p.rail('A21', 'BN');
  p.rail('A22', 'BP');
  p.ard('D2', 'A23', 'yellow');
  return p.done();
};

const clap = (): CircuitData => {
  const p = new Proj('short', { lanes: 3 });
  p.plug('ky038_sound', ['AO', 'G', 'VCC', 'DO'], 'E22');
  p.rail('A23', 'BN');
  p.rail('A24', 'BP');
  p.ard('D2', 'A25', 'yellow');
  led(p, 16, 'green');
  p.ard('D13', 'A16', 'orange');
  return p.done();
};

const pirAlarm = (): CircuitData => {
  const p = new Proj('long', { lanes: 4 });
  p.plug('pir_hcsr501', ['VCC', 'OUT', 'GND'], 'E52');
  p.rail('A52', 'BP');
  p.rail('A54', 'BN');
  p.ard('D2', 'A53', 'yellow');
  p.on('buzzer', 'pos', 'E39', { type: 'active' });
  p.rail('A42', 'BN');
  p.ard('D8', 'A39', 'orange');
  led(p, 34, 'red');
  p.ard('D13', 'A34', 'red');
  return p.done();
};

const waterAlarm = (): CircuitData => {
  const p = new Proj('short', { lanes: 3 });
  p.plug('water_level_hw038', ['GND', 'VCC', 'S'], 'E3');
  p.rail('A3', 'BN');
  p.rail('A4', 'BP');
  p.ard('A0', 'A5', 'yellow');
  p.on('buzzer', 'pos', 'E21', { type: 'active' });
  p.rail('A24', 'BN');
  p.ard('D8', 'A21', 'orange');
  return p.done();
};

/* ================================================================== MEDIUM */

const ultrasonic = (): CircuitData => {
  const p = new Proj('long', { lanes: 3 });
  p.plug('hc_sr04', ['VCC', 'TRIG', 'ECHO', 'GND'], 'E37');
  p.rail('A37', 'BP');
  p.rail('A40', 'BN');
  p.ard('D9', 'A38', 'green');
  p.ard('D8', 'A39', 'yellow');
  return p.done();
};

const parking = (): CircuitData => {
  const p = new Proj('long', { lanes: 7 });
  p.plug('hc_sr04', ['VCC', 'TRIG', 'ECHO', 'GND'], 'E37');
  p.rail('A37', 'BP');
  p.rail('A40', 'BN');
  p.ard('D9', 'A38', 'green');
  p.ard('D8', 'A39', 'yellow');
  led(p, 21, 'green');
  led(p, 24, 'yellow');
  led(p, 27, 'red');
  p.ard('D13', 'A21', 'green');
  p.ard('D12', 'A24', 'yellow');
  p.ard('D11', 'A27', 'red');
  p.on('buzzer', 'pos', 'E51', { type: 'passive' });
  p.rail('A54', 'BN');
  p.ard('D6', 'A51', 'orange');
  return p.done();
};

const servoKnob = (): CircuitData => {
  const p = new Proj('long', { lanes: 3 });
  p.plug('potentiometer', ['1', 'w', '3'], 'E45');
  p.rail('A45', 'BN');
  p.rail('A49', 'BP');
  p.ard('A0', 'A47', 'yellow');
  const s = p.at('servo_sg90', 'GND', { x: 780, y: 230 }, {}, 180);
  p.wire(p.bb, 'BN50', s, 'GND', 'brown', [
    { x: 780, y: 202.5 },
  ]);
  p.wire(p.bb, 'BP50', s, 'VCC', 'red', [
    { x: 770, y: 215 },
  ]);
  p.ard('D9', { c: s, p: 'SIG' }, 'orange');
  return p.done();
};

const dhtLcd = (): CircuitData => {
  const p = new Proj('long', { lanes: 3 });
  p.plug('dht11_module', ['VCC', 'GND', 'DATA'], 'E40');
  p.rail('A40', 'BP');
  p.rail('A41', 'BN');
  p.ard('D2', 'A42', 'yellow');
  lcdRight(p);
  return p.done();
};

/** LCD 1602 I2C to the right of a long board: power from the right end of the bottom rails, I2C from SDA/SCL. */
function lcdRight(p: Proj, props: Record<string, string> = { line1: 'IlmHub Circuits', line2: 'Arduino UNO' }) {
  const lcd = p.at('lcd1602_i2c', 'GND', { x: 760, y: 170 }, props);
  p.wire(p.bb, 'BN50', lcd, 'GND', 'black', [
    { x: 722, y: 202.5 },
    { x: 722, y: 170 },
  ]);
  p.wire(p.bb, 'BP50', lcd, 'VCC', 'red', [
    { x: 730, y: 215 },
    { x: 730, y: 180 },
  ]);
  p.ard('SDA', { c: lcd, p: 'SDA' }, 'blue', [
    { x: 738, y: 190 },
  ]);
  p.ard('SCL', { c: lcd, p: 'SCL' }, 'green', [
    { x: 746, y: 200 },
  ]);
  return lcd;
}

const lcdHello = (): CircuitData => {
  const p = new Proj('long', { lanes: 2 });
  lcdRight(p, { line1: 'Salom, dunyo!', line2: 'IlmHub Circuits' });
  return p.done();
};

const gasAlarm = (): CircuitData => {
  const p = new Proj('long', { lanes: 5 });
  p.plug('mq2_gas', ['AO', 'DO', 'GND', 'VCC'], 'E50');
  p.rail('A52', 'BN');
  p.rail('A53', 'BP');
  p.ard('A0', 'A50', 'yellow');
  led(p, 34, 'red');
  p.ard('D13', 'A34', 'red');
  led(p, 30, 'green');
  p.ard('D12', 'A30', 'green');
  p.on('buzzer', 'pos', 'E39', { type: 'active' });
  p.rail('A42', 'BN');
  p.ard('D8', 'A39', 'orange');
  return p.done();
};

const matrix = (): CircuitData => {
  const p = new Proj('long', { lanes: 3 });
  const m = p.at('max7219_matrix', 'VCC', { x: 760, y: 150 });
  p.wire(p.bb, 'BP50', m, 'VCC', 'red', [
    { x: 730, y: 215 },
    { x: 730, y: 150 },
  ]);
  p.wire(p.bb, 'BN50', m, 'GND', 'black', [
    { x: 722, y: 202.5 },
    { x: 722, y: 160 },
  ]);
  p.ard('D12', { c: m, p: 'DIN' }, 'yellow', [{ x: 738, y: 170 }]);
  p.ard('D10', { c: m, p: 'CS' }, 'green', [{ x: 744, y: 180 }]);
  p.ard('D11', { c: m, p: 'CLK' }, 'blue', [{ x: 750, y: 190 }]);
  return p.done();
};

const irLeds = (): CircuitData => {
  const p = new Proj('long', { lanes: 5 });
  p.plug('ky022_ir_receiver', ['S', 'VCC', 'GND'], 'E35');
  p.rail('A36', 'BP');
  p.rail('A37', 'BN');
  p.ard('D12', 'A35', 'yellow');
  led(p, 45, 'red');
  led(p, 48, 'green');
  led(p, 51, 'blue');
  p.ard('D5', 'A45', 'red');
  p.ard('D4', 'A48', 'green');
  p.ard('D3', 'A51', 'blue');
  p.put('ir_remote_17key', 740, -40);
  return p.done();
};


/* ------------------------------------------------------------------ more medium / hard projects */

const digit1 = (): CircuitData => {
  const p = new Proj('long', { lanes: 9 });
  const c = 40;
  p.on('seg7_5161as', 'p1', `E${c}`);
  // bottom row: e d COM c dp — top row: g f COM a b
  p.resToRail(`A${c + 2}`, 'BN', 220);
  p.ard('D6', `A${c}`, 'white'); // e
  p.ard('D5', `A${c + 1}`, 'blue'); // d
  p.ard('D4', `A${c + 3}`, 'green'); // c
  p.ard('D9', `A${c + 4}`, 'gray'); // dp
  // top row, in from above (outermost first)
  p.ardTop('D8', `J${c}`, 'purple', 3); // g
  p.ardTop('D7', `J${c + 1}`, 'brown', 2); // f
  p.ardTop('D2', `J${c + 3}`, 'orange', 1); // a
  p.ardTop('D3', `J${c + 4}`, 'yellow', 0); // b
  return p.done();
};

const joystickServo = (): CircuitData => {
  const p = new Proj('long', { lanes: 5 });
  p.plug('joystick_ky023', ['GND', 'VCC', 'VRX', 'VRY', 'SW'], 'E45');
  p.rail('A45', 'BN');
  p.rail('A46', 'BP');
  p.ard('A0', 'A47', 'yellow');
  p.ard('A1', 'A48', 'green');
  p.ard('D2', 'A49', 'blue');
  const s = p.at('servo_sg90', 'GND', { x: 780, y: 230 }, {}, 180);
  p.wire(p.bb, 'BN50', s, 'GND', 'brown', [{ x: 780, y: 202.5 }]);
  p.wire(p.bb, 'BP50', s, 'VCC', 'red', [{ x: 770, y: 215 }]);
  p.ard('D9', { c: s, p: 'SIG' }, 'orange');
  return p.done();
};

const stepper = (): CircuitData => {
  const p = new Proj('long', { lanes: 5 });
  const m = p.at('uln2003_driver', 'IN1', { x: 560, y: 330 });
  ['IN1', 'IN2', 'IN3', 'IN4'].forEach((pin, k) => {
    const at = p.pin(m, pin);
    p.ard(`D${8 + k}`, { c: m, p: pin }, (['blue', 'purple', 'yellow', 'orange'] as const)[k], [{ x: 553 - 6 * k, y: at.y }]);
  });
  const g = p.pin(m, 'GND');
  const v = p.pin(m, 'VCC');
  p.wire(p.bb, 'BP50', m, 'VCC', 'red', [
    { x: 880, y: 215 },
    { x: 880, y: v.y + 22 },
    { x: v.x, y: v.y + 22 },
  ]);
  p.wire(p.bb, 'BN50', m, 'GND', 'black', [
    { x: 888, y: 202.5 },
    { x: 888, y: g.y + 30 },
    { x: g.x, y: g.y + 30 },
  ]);
  return p.done();
};

const bluetooth = (): CircuitData => {
  const p = new Proj('long', { lanes: 4 });
  p.plug('hc05_bluetooth', ['STATE', 'RXD', 'TXD', 'GND', 'VCC', 'EN'], 'E45');
  p.rail('A48', 'BN');
  p.rail('A49', 'BP');
  p.ard('D2', 'A47', 'green'); // TXD → Arduino RX (SoftwareSerial)
  // Arduino TX (D3) → 1 kΩ → RXD, 2 kΩ → GND: 5 V → 3.3 V divider
  p.on('resistor', '1', 'B46', { resistance: 1000 }, 180);
  p.resToRail('A46', 'BN', 2000);
  p.ard('D3', 'A42', 'yellow');
  led(p, 34, 'blue');
  p.ard('D13', 'A34', 'blue');
  return p.done();
};

const rtcLcd = (): CircuitData => {
  const p = new Proj('long', { lanes: 5 });
  p.plug('rtc_ds1302', ['VCC', 'GND', 'CLK', 'DAT', 'RST'], 'E45');
  p.rail('A45', 'BP');
  p.rail('A46', 'BN');
  p.ard('D6', 'A47', 'yellow');
  p.ard('D7', 'A48', 'green');
  p.ard('D8', 'A49', 'orange');
  lcdRight(p, { line1: '2026-12-18', line2: '14:41:00' });
  return p.done();
};

const keypadLock = (): CircuitData => {
  const p = new Proj('long', { lanes: 11 });
  const k = p.at('keypad_4x4_membrane', 'R1', { x: 880, y: 230 });
  ['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4'].forEach((pin, i) => {
    p.ard(`D${9 - i}`, { c: k, p: pin }, (['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'gray', 'white'] as const)[i]);
  });
  const s = p.at('servo_sg90', 'GND', { x: 780, y: 230 }, {}, 180);
  p.wire(p.bb, 'BN50', s, 'GND', 'brown', [{ x: 780, y: 202.5 }]);
  p.wire(p.bb, 'BP50', s, 'VCC', 'red', [{ x: 770, y: 215 }]);
  p.ard('D10', { c: s, p: 'SIG' }, 'orange');
  led(p, 34, 'green');
  p.ard('D13', 'A34', 'green');
  led(p, 30, 'red');
  p.ard('D12', 'A30', 'red');
  return p.done();
};

const rfidAccess = (): CircuitData => {
  const p = new Proj('long', { lanes: 9 });
  p.plug('rfid_rc522', ['SDA', 'SCK', 'MOSI', 'MISO', 'IRQ', 'GND', 'RST', '3V3'], 'E28');
  p.rail('A33', 'BN');
  p.ard('D10', 'A28', 'yellow'); // SDA (SS)
  p.ard('D13', 'A29', 'orange'); // SCK
  p.ard('D11', 'A30', 'green'); // MOSI
  p.ard('D12', 'A31', 'blue'); // MISO
  p.ard('D9', 'A34', 'purple'); // RST
  p.ard('3V3', 'A35', 'red'); // 3.3 V supply
  led(p, 45, 'green');
  p.ard('D5', 'A45', 'green');
  led(p, 48, 'red');
  p.ard('D4', 'A48', 'red');
  p.on('buzzer', 'pos', 'E52', { type: 'active' });
  p.rail('A55', 'BN');
  p.ard('D3', 'A52', 'orange');
  return p.done();
};

const soilPump = (): CircuitData => {
  const p = new Proj('long', { lanes: 3 });
  p.plug('soil_moisture', ['AO', 'DO', 'GND', 'VCC'], 'E3');
  p.rail('A5', 'BN');
  p.rail('A6', 'BP');
  p.ard('A0', 'A3', 'yellow');
  const r = p.plug('relay_ky019', ['VCC', 'GND', 'S'], 'E40');
  p.rail('A40', 'BP');
  p.rail('A41', 'BN');
  p.ard('D7', 'A42', 'orange');
  // pump circuit: 9 V battery + → relay contact (NO ↔ COM) → motor + ; motor − → battery −
  const bat = p.put('battery_9v_connector', 20, -150, { end: 'leads' });
  const mot = p.put('gear_motor_tt', 480, -128, {}, 180);
  const no = p.pin(r, 'NO');
  const com = p.pin(r, 'COM');
  const bp = p.pin(bat, 'POS');
  const bn = p.pin(bat, 'NEG');
  const mp = p.pin(mot, 'pos');
  const mn = p.pin(mot, 'neg');
  p.wire(bat, 'POS', r, 'NO', 'red', [{ x: no.x, y: bp.y }]);
  p.wire(r, 'COM', mot, 'pos', 'orange', [{ x: com.x, y: mp.y }]);
  p.wire(mot, 'neg', bat, 'NEG', 'black', [
    { x: mn.x - 8, y: mn.y },
    { x: mn.x - 8, y: -170 },
    { x: bn.x + 14, y: -170 },
    { x: bn.x + 14, y: bn.y },
  ]);
  return p.done();
};

const relay4 = (): CircuitData => {
  const p = new Proj('long', { lanes: 5 });
  p.bridgeTopRails();
  const r = p.put('relay_4ch', 740, 0);
  const pin = (id: string) => p.pin(r, id);
  // control side: power from the right end of the bottom rails, IN1–IN4 from D4–D7 (LOW = relay on)
  p.wire(p.bb, 'BN50', r, 'GND', 'black', [{ x: pin('GND').x, y: 202.5 }]);
  p.wire(p.bb, 'BP50', r, 'VCC', 'red', [{ x: pin('VCC').x, y: 215 }]);
  ['IN1', 'IN2', 'IN3', 'IN4'].forEach((id, k) => p.ard(`D${4 + k}`, { c: r, p: id }, (['orange', 'yellow', 'green', 'blue'] as const)[k]));
  // load side: + rail → COM, NO → LED (pointing down across the channel) → 220 Ω → − rail
  const colors = ['red', 'yellow', 'green', 'blue'];
  const wc = ['orange', 'yellow', 'green', 'blue'] as const;
  for (let k = 0; k < 4; k++) {
    const c = 58 - 6 * k;
    p.on('led_5mm', 'anode', `F${c}`, { color: colors[k] }, 180);
    p.resToRail(`J${c - 1}`, 'TN', 220);
    const yNo = -10 - 12 * k;
    const yCom = yNo - 6;
    p.wire(r, `NO${k + 1}`, p.bb, `G${c}`, wc[k], [
      { x: pin(`NO${k + 1}`).x, y: yNo },
      { x: col(c), y: yNo },
    ]);
    const tp = p.railHole('TP', col(c - 3));
    p.wire(r, `COM${k + 1}`, p.bb, tp, 'red', [
      { x: pin(`COM${k + 1}`).x, y: yCom },
      { x: p.h(tp).x, y: yCom },
    ]);
  }
  return p.done();
};

export const TEMPLATES: TemplateDef[] = [
  { id: 'led', level: 'easy', board: 'short', build: blink },
  { id: 'buttonLed', level: 'easy', board: 'short', build: buttonLed },
  { id: 'traffic', level: 'easy', board: 'short', build: traffic },
  { id: 'pot', level: 'easy', board: 'short', build: potLed },
  { id: 'nightLight', level: 'easy', board: 'short', build: nightLight },
  { id: 'melody', level: 'easy', board: 'short', build: melody },
  { id: 'rgb', level: 'easy', board: 'short', build: rgb },
  { id: 'doorbell', level: 'easy', board: 'short', build: doorbell },
  { id: 'dht22', level: 'easy', board: 'short', build: dht22 },
  { id: 'clap', level: 'easy', board: 'short', build: clap },
  { id: 'waterAlarm', level: 'easy', board: 'short', build: waterAlarm },
  { id: 'runningLights', level: 'easy', board: 'long', build: runningLights },
  { id: 'pirAlarm', level: 'medium', board: 'long', build: pirAlarm },
  { id: 'ultrasonic', level: 'medium', board: 'long', build: ultrasonic },
  { id: 'parking', level: 'medium', board: 'long', build: parking },
  { id: 'servo', level: 'medium', board: 'long', build: servoKnob },
  { id: 'lcd', level: 'medium', board: 'long', build: lcdHello },
  { id: 'dhtLcd', level: 'medium', board: 'long', build: dhtLcd },
  { id: 'gasAlarm', level: 'medium', board: 'long', build: gasAlarm },
  { id: 'matrix', level: 'medium', board: 'long', build: matrix },
  { id: 'irLeds', level: 'medium', board: 'long', build: irLeds },
  { id: 'digit1', level: 'medium', board: 'long', build: digit1 },
  { id: 'joystickServo', level: 'medium', board: 'long', build: joystickServo },
  { id: 'stepper', level: 'medium', board: 'long', build: stepper },
  { id: 'bluetooth', level: 'hard', board: 'long', build: bluetooth },
  { id: 'rtcLcd', level: 'hard', board: 'long', build: rtcLcd },
  { id: 'keypadLock', level: 'hard', board: 'long', build: keypadLock },
  { id: 'rfid', level: 'hard', board: 'long', build: rfidAccess },
  { id: 'soilPump', level: 'hard', board: 'long', build: soilPump },
  { id: 'relay4', level: 'hard', board: 'long', build: relay4 },
];

void col;
