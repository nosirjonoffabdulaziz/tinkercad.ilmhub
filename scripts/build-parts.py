#!/usr/bin/env python3
"""
Build the component artwork used by the editor from the 27 source illustrations
(assets/components-27/*.png + *.json, "IlmHub 27 PNG+JSON" pack).

For every part it
  * crops (sub-part boxes, short-leg cut) and trims transparent margins,
  * scales so one 2.54 mm pitch = 10 editor units (from the JSON pitchPx, or from a known pin spacing),
  * places the image so the anchor pin lands on the 10-unit grid,
  * writes public/parts/<key>.webp (≈4 px per unit) and src/library/photoSpecs.ts
    (image rectangle, component size and the local position of every pin).

Run:  python3 scripts/build-parts.py
"""
import json
import math
import os

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets', 'components-27')
OUT_IMG = os.path.join(ROOT, 'public', 'parts')
OUT_TS = os.path.join(ROOT, 'src', 'library', 'photoSpecs.ts')
PX_PER_UNIT = 4
MAX_SIDE = 2800


def load(name):
    js = json.load(open(os.path.join(SRC, name + '.json')))
    im = Image.open(os.path.join(SRC, js['image'])).convert('RGBA')
    pins = {p['id']: (p['x'], p['y']) for p in js['pins']}
    for port in js.get('ports', []):
        pins['port:' + port['id']] = (port['x'], port['y'])
    return js, im, pins


# key: (source, options)
#   s      units per source pixel
#   pins   our pin id -> source pin id | (x, y) | ('xy', srcX, srcY)
#   anchor our pin id used to place the image on the grid; target defaults to the next grid point
#   cut    cut the image below this source y (+pad) so all legs end at the same row
#   box    crop box [x, y, w, h] in source pixels (sub-part of a sheet)
#   snap   round pins to the 10-unit grid when they are within 1.6 units of it
SPECS = {
    'breadboard_mb102': dict(src='01_MB102', s=10 / 48, anchor=('a1', (40, 170)), trim=False, pins={}),
    'led_5mm': dict(src='02_LED_5mm', s=10 / 480, cut='K', pins={'anode': ('xy', 'A', 'K'), 'cathode': 'K'}, anchor=('anode', (10, None)), snap=True),
    'resistor': dict(src='03_Resistor_220R', s=40 / 2556, pins={'1': '1', '2': '2'}, anchor=('1', (0, 10)), snap=True),
    'push_button': dict(src='04_Push_Button', s=30 / 2200, pins={'1a': 'A1', '1b': 'A2', '2a': 'B1', '2b': 'B2'}, anchor=('1a', (10, 10)), snap=True),
    'potentiometer': dict(src='05_B10K', s=20 / 500, pins={'1': 'CCW', 'w': 'WIPER', '3': 'CW'}, anchor=('1', (10, None)), snap=True),
    'seg7_1digit_595': dict(src='06_Digit_74HC595', s=10 / 192, pins={'VCC': 'VCC', 'GND': 'GND', 'SDI': 'DIN', 'SCK': 'SCLK', 'LATCH': 'RCLK', 'VCC_O': 'VCC2', 'GND_O': 'GND2', 'SDO': 'DOUT', 'SCK_O': 'SCLK2', 'LATCH_O': 'RCLK2'}, anchor=('VCC', (10, None)), snap=True),
    'tm1637_4digit': dict(src='07_TM1637', s=10 / 192, pins={'CLK': 'CLK', 'DIO': 'DIO', 'VCC': 'VCC', 'GND': 'GND'}, anchor=('CLK', (None, 30)), snap=True),
    'max7219_matrix': dict(src='08_MAX7219', s=10 / 144, pins={'VCC': 'VCC', 'GND': 'GND', 'DIN': 'DIN', 'CS': 'CS', 'CLK': 'CLK', 'VCC_O': 'VCC2', 'GND_O': 'GND2', 'DOUT': 'DOUT', 'CS_O': 'CS2', 'CLK_O': 'CLK2'}, anchor=('VCC', (10, None)), snap=True),
    'hc_sr04': dict(src='09_HC-SR04', s=10 / 127, pins={'VCC': 'VCC', 'TRIG': 'TRIG', 'ECHO': 'ECHO', 'GND': 'GND'}, anchor=('VCC', (None, None)), snap=True),
    'lcd1602_i2c': dict(src='10_LCD1602_I2C', s=10 / 108, pins={'GND': 'GND', 'VCC': 'VCC', 'SDA': 'SDA', 'SCL': 'SCL'}, anchor=('GND', (10, None)), snap=True),
    'joystick_ky023': dict(src='11_KY-023', s=10 / 220, pins={'SW': 'SW', 'VRY': 'VRy', 'VRX': 'VRx', 'VCC': 'VCC', 'GND': 'GND'}, anchor=('SW', (None, None)), snap=True),
    'arduino_uno_r3': dict(src='12_UNO_R3_CH340', s=10 / 120, pins={
        'SCL': 'SCL', 'SDA': 'SDA', 'AREF': 'AREF', 'GND_T': 'GND', 'D13': 'D13', 'D12': 'D12', 'D11': 'D11', 'D10': 'D10', 'D9': 'D9', 'D8': 'D8',
        'D7': 'D7', 'D6': 'D6', 'D5': 'D5', 'D4': 'D4', 'D3': 'D3', 'D2': 'D2', 'D1': 'D1', 'D0': 'D0',
        'NC': 'NC', 'IOREF': 'IOREF', 'RESET': 'RESET', '3V3': '3V3', '5V': '5V', 'GND_P1': 'GND1', 'GND_P2': 'GND2', 'VIN': 'VIN',
        'A0': 'A0', 'A1': 'A1', 'A2': 'A2', 'A3': 'A3', 'A4': 'A4', 'A5': 'A5',
        'USB': 'port:USB-B', 'DC_POS': 'port:DC', 'DC_NEG': ('offset', 'port:DC', 0, 6),
    }, anchor=('D13', (None, 10))),
    'ky022_ir_receiver': dict(src='13_KY-022_IR', box='receiver', s=10 / 216, pins={'S': 'OUT', 'VCC': 'VCC', 'GND': 'GND'}, anchor=('S', (None, None)), snap=True),
    'ir_remote_17key': dict(src='13_KY-022_IR', box='remote', s=160 / 1332, pins={}),
    'uln2003_driver': dict(src='14_28BYJ-48_ULN2003', s=10 / 98, pins={'IN1': 'IN1', 'IN2': 'IN2', 'IN3': 'IN3', 'IN4': 'IN4', 'GND': 'GND', 'VCC': 'VCC'}, anchor=('IN1', (10, None)), snap=True),
    'water_level_hw038': dict(src='15_Water_Level', s=10 / 150, pins={'GND': 'GND', 'VCC': 'VCC', 'S': 'S'}, anchor=('GND', (10, None)), snap=True),
    'ky038_sound': dict(src='17_KY-038', s=10 / 174, pins={'AO': 'AO', 'G': 'GND', 'VCC': 'VCC', 'DO': 'DO'}, anchor=('AO', (10, None)), snap=True),
    'rgb_led': dict(src='18_RGB_LED', s=10 / 320, cut='B', pins={'r': ('xy', 'R', 'B'), 'com': ('xy', 'COM', 'B'), 'g': ('xy', 'G', 'B'), 'b': 'B'}, anchor=('r', (10, None)), snap=True),
    'rtc_ds3231': dict(src='19_DS3231', s=10 / 162, pins={'32K': '32K', 'SQW': 'SQW', 'SCL': 'SCL', 'SDA': 'SDA', 'VCC': 'VCC', 'GND': 'GND', 'SCL2': 'SCL2', 'SDA2': 'SDA2', 'VCC2': 'VCC2', 'GND2': 'GND2'}, anchor=('32K', (10, None)), snap=True),
    'keypad_4x4_membrane': dict(src='20_Keypad_4x4', s=10 / 126, pins={k: k for k in ['R1', 'R2', 'R3', 'R4', 'C1', 'C2', 'C3', 'C4']}, anchor=('R1', (None, None)), snap=True),
    'rfid_rc522': dict(src='21_RFID_RC522', s=10 / 183, pins={'SDA': 'SDA', 'SCK': 'SCK', 'MOSI': 'MOSI', 'MISO': 'MISO', 'IRQ': 'IRQ', 'GND': 'GND', 'RST': 'RST', '3V3': '3.3V'}, anchor=('SDA', (10, None)), snap=True),
    'servo_sg90': dict(src='22_Servo_SG90', s=10 / 156, pins={'GND': 'GND', 'VCC': 'VCC', 'SIG': 'PWM'}, anchor=('GND', (None, 10)), snap=True),
    'relay_ky019': dict(src='23_Relay_5V', s=10 / 189, pins={'S': 'IN', 'GND': 'GND', 'VCC': 'VCC', 'NC': 'NC', 'COM': 'COM', 'NO': 'NO'}, anchor=('S', (None, None)), snap=False),
    'battery_9v_connector': dict(src='24_Krona_9V', s=280 / 3168, pins={'POS': 'port:DC', 'NEG': ('offset', 'port:DC', 0, 6)}, anchor=('POS', (None, None))),
    'dht11_module': dict(src='25_DHT11', s=10 / 198, pins={'DATA': 'DOUT', 'GND': 'GND', 'VCC': 'VCC'}, anchor=('DATA', (None, None)), snap=True),
    'buzzer@active': dict(src='26_Buzzer_5V', box='ACTIVE', s=30 / 600, cut='ACTIVE_NEG', pins={'pos': ('xy', 'ACTIVE_POS', 'ACTIVE_NEG'), 'neg': 'ACTIVE_NEG'}, anchor=('pos', (10, None)), snap=True),
    'buzzer@passive': dict(src='26_Buzzer_5V', box='PASSIVE', s=30 / 600, cut='PASSIVE_NEG', pins={'pos': ('xy', 'PASSIVE_POS', 'PASSIVE_NEG'), 'neg': 'PASSIVE_NEG'}, anchor=('pos', (10, None)), snap=True),
    'ldr_gl5528': dict(src='27_GL5528', s=10 / 832, pins={'1': '1', '2': '2'}, anchor=('1', (10, None)), snap=True),
    # thumbnails only (jumper wires are drawn as wires on the canvas)
    'jumper@mm': dict(src='16_Dupont', box='MM', s=0.05, pins={}),
    'jumper@mf': dict(src='16_Dupont', box='MF', s=0.05, pins={}),
    'jumper@ff': dict(src='16_Dupont', box='FF', s=0.05, pins={}),
}


def resolve(pins, ref):
    if isinstance(ref, str):
        return pins[ref]
    if ref[0] == 'xy':
        return (pins[ref[1]][0], pins[ref[2]][1])
    if ref[0] == 'offset':
        return ('offset', pins[ref[1]], ref[2], ref[3])
    raise ValueError(ref)


def ceil10(v):
    return math.ceil(v / 10 - 1e-9) * 10


out = {}
os.makedirs(OUT_IMG, exist_ok=True)
for key, sp in SPECS.items():
    js, im, pins = load(sp['src'])
    ox, oy = 0, 0
    if sp.get('box'):
        part = next(p for p in js['parts'] if p['id'].lower() == sp['box'].lower())
        bx, by, bw, bh = part['box']
        im = im.crop((bx, by, bx + bw, by + bh))
        ox, oy = bx, by
    s = sp['s']
    # source pins in (cropped) image pixels
    src = {}
    for ours, ref in sp['pins'].items():
        r = resolve(pins, ref)
        if r[0] == 'offset':
            (px, py), dx, dy = r[1], r[2], r[3]
            src[ours] = (px - ox + dx / s, py - oy + dy / s)
        else:
            src[ours] = (r[0] - ox, r[1] - oy)
    if sp.get('cut'):
        cy = pins[sp['cut']][1] - oy + 10
        im = im.crop((0, 0, im.width, int(cy)))
    if sp.get('trim', True):
        bb = im.getchannel('A').point(lambda a: 255 if a > 10 else 0).getbbox()
        pad = 6
        x0, y0 = max(0, bb[0] - pad), max(0, bb[1] - pad)
        x1, y1 = min(im.width, bb[2] + pad), min(im.height, bb[3] + pad)
        im = im.crop((x0, y0, x1, y1))
        src = {k: (v[0] - x0, v[1] - y0) for k, v in src.items()}
    else:
        x0 = y0 = 0
    W, H = im.width * s, im.height * s
    # place the image so the anchor pin lands on the grid
    off = [0.0, 0.0]
    if sp.get('anchor'):
        aid, (tx, ty) = sp['anchor']
        if key == 'breadboard_mb102':
            ax, ay = pins[aid][0] * s, pins[aid][1] * s
        else:
            ax, ay = src[aid][0] * s, src[aid][1] * s
        off[0] = (tx if tx is not None else ceil10(ax)) - ax
        off[1] = (ty if ty is not None else ceil10(ay)) - ay
    # keep the picture inside the component box: move by whole grid steps if it starts left/above 0
    # (not the breadboard: its holes come from src/library/breadboard.ts, so its picture must stay put)
    for i in (0, 1):
        if off[i] < -1 and key != 'breadboard_mb102':
            off[i] += ceil10(-off[i])
    local = {}
    for k, (px, py) in src.items():
        x, y = px * s + off[0], py * s + off[1]
        if sp.get('snap'):
            rx, ry = round(x / 10) * 10, round(y / 10) * 10
            if abs(rx - x) < 1.6:
                x = rx
            if abs(ry - y) < 1.6:
                y = ry
        local[k] = (round(x, 2), round(y, 2))
    w = math.ceil(max(off[0] + W, max([p[0] for p in local.values()], default=0)) - 1e-6)
    h = math.ceil(max(off[1] + H, max([p[1] for p in local.values()], default=0)) - 1e-6)
    # write the image
    k = min(1.0, W * PX_PER_UNIT / im.width, MAX_SIDE / max(im.width, im.height))
    if k < 1:
        im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    fname = key.replace('@', '-') + '.webp'
    im.save(os.path.join(OUT_IMG, fname), 'WEBP', quality=86, method=6)
    extra = {}
    if key == 'resistor':
        # the four colour bands of the 220 Ω picture (source px, measured), mapped to local units
        bands = [(735, 842, 63, 500), (1014, 1121, 96, 467), (1305, 1412, 96, 467), (1827, 1934, 63, 500)]
        extra['bands'] = [[round((a - x0) * s + off[0], 2), round((c - y0) * s + off[1], 2), round((b - a) * s, 2), round((d - c) * s, 2)] for a, b, c, d in bands]
    if key == 'lcd1602_i2c':
        d = js['display']
        extra['display'] = [round((d['x'] - x0) * s + off[0], 2), round((d['y'] - y0) * s + off[1], 2), round(d['width'] * s, 2), round(d['height'] * s, 2)]
    out[key] = dict(file=fname, img=[round(off[0], 3), round(off[1], 3), round(W, 3), round(H, 3)], w=w, h=h, pins=local, **extra)
    print(f'{key:24s} {w:4d}x{h:<4d} img@({off[0]:.2f},{off[1]:.2f}) {im.width}x{im.height}px  pins: ' + ' '.join(f'{k}{v}' for k, v in list(local.items())[:6]))

with open(OUT_TS, 'w') as f:
    f.write('// Generated by scripts/build-parts.py from assets/components-27 — do not edit by hand.\n')
    f.write('/* eslint-disable */\n')
    f.write('export interface PhotoSpec {\n  file: string;\n  /** image rectangle in local units: x, y, width, height */\n  img: [number, number, number, number];\n  w: number;\n  h: number;\n  pins: Record<string, [number, number]>;\n  bands?: [number, number, number, number][];\n  display?: [number, number, number, number];\n}\n\n')
    f.write('export const PHOTO_SPECS: Record<string, PhotoSpec> = ' + json.dumps(out, indent=2) + ';\n')
print('wrote', OUT_TS)
