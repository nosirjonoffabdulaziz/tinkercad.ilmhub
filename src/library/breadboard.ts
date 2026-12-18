import type { ComponentDef, PinDef, PropValue } from '../types';
import { path, rect, text } from './art/kit';

/**
 * MB102 830 tie-point solderless breadboard.
 * 630 terminal holes (63 columns × rows A–J) + 200 power-rail holes (4 rails × 50).
 * Rails are made of 10 groups of 5 holes. On many MB102 boards each rail is split
 * in the middle (25 + 25 holes); this is configurable via the `rails` property.
 */
export const BB_COLS = 63;
export const BB_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] as const;
export const BB_W = 700;
export const BB_H = 234;

/* Geometry of the MB102 picture (assets/components-27/01_MB102.json, 48 px pitch → 10 units):
   rows j…f on the top half, e…a on the bottom half (as printed on the board), columns 1–63. */
const colX = (c: number) => 40 + (c - 1) * 10;
const ROW_Y: Record<string, number> = { J: 60, I: 70, H: 80, G: 90, F: 100, E: 130, D: 140, C: 150, B: 160, A: 170 };
/** Rail rows as on the picture: top − (outer), top +, bottom −, bottom + (outer) */
export const RAILS = [
  { id: 'TN', y: 15, sign: '−', label: '− (top)' },
  { id: 'TP', y: 27.5, sign: '+', label: '+ (top)' },
  { id: 'BN', y: 202.5, sign: '−', label: '− (bottom)' },
  { id: 'BP', y: 215, sign: '+', label: '+ (bottom)' },
] as const;

/** x positions of the 50 rail holes (10 groups of 5 with one-pitch gaps). */
export const RAIL_X: number[] = (() => {
  const xs: number[] = [];
  for (let k = 0; k < 59; k++) if (k % 6 !== 5) xs.push(60 + k * 10);
  return xs;
})();

/** Half-size (400 tie-point) board: columns 1–30, rails of 25 holes. */
export const BBH_COLS = 30;
export const BBH_W = 380;
export const RAIL_X_HALF: number[] = RAIL_X.filter((x) => x <= 340);

const pinCache = new Map<number, PinDef[]>();
export function breadboardPins(cols = BB_COLS): PinDef[] {
  const hit = pinCache.get(cols);
  if (hit) return hit;
  const railX = cols === BB_COLS ? RAIL_X : RAIL_X_HALF;
  const pins: PinDef[] = [];
  for (const r of RAILS) {
    railX.forEach((x, i) => {
      pins.push({ id: `${r.id}${i + 1}`, label: `${r.sign} rail ${i + 1}`, x, y: r.y, kind: 'passive', mate: 'socket', tags: ['rail', r.sign === '+' ? 'rail+' : 'rail-'] });
    });
  }
  for (const row of BB_ROWS) {
    for (let c = 1; c <= cols; c++) {
      pins.push({ id: `${row}${c}`, label: `${row}${c}`, x: colX(c), y: ROW_Y[row], kind: 'passive', mate: 'socket', tags: ['terminal'] });
    }
  }
  pinCache.set(cols, pins);
  return pins;
}

export function breadboardHalfNets(): string[][] {
  const nets: string[][] = [];
  for (let c = 1; c <= BBH_COLS; c++) {
    nets.push(['A', 'B', 'C', 'D', 'E'].map((r) => `${r}${c}`));
    nets.push(['F', 'G', 'H', 'I', 'J'].map((r) => `${r}${c}`));
  }
  for (const r of RAILS) nets.push(RAIL_X_HALF.map((_, i) => `${r.id}${i + 1}`));
  return nets;
}

export function breadboardNets(props: Record<string, PropValue>): string[][] {
  const nets: string[][] = [];
  for (let c = 1; c <= BB_COLS; c++) {
    nets.push(['A', 'B', 'C', 'D', 'E'].map((r) => `${r}${c}`));
    nets.push(['F', 'G', 'H', 'I', 'J'].map((r) => `${r}${c}`));
  }
  const split = props.rails !== 'continuous';
  for (const r of RAILS) {
    const ids = RAIL_X.map((_, i) => `${r.id}${i + 1}`);
    if (split) {
      nets.push(ids.slice(0, 25));
      nets.push(ids.slice(25));
    } else nets.push(ids);
  }
  return nets;
}

const artCache = new Map<string, string>();
function breadboardArt(props: Record<string, PropValue>): string {
  const split = props.rails !== 'continuous';
  const key = split ? 's' : 'c';
  const hit = artCache.get(key);
  if (hit) return hit;
  let s = '';
  const INK = '#111214';
  const RED = '#ee1c25';
  const BLUE = '#1f6fe5';
  // locking tabs on the top edge
  for (const tx of [80, BB_W / 2, BB_W - 80]) s += rect(tx - 11, -3, 22, 6, { fill: '#e4e5e7', rx: 2.4, stroke: '#c3c6cb', sw: 0.6 });
  // body with a soft 3-D bottom edge
  s += rect(1.5, 4, BB_W, BB_H, { fill: '#000', opacity: 0.12, rx: 7 });
  s += rect(0, 0, BB_W, BB_H, { fill: '#c9cbcf', rx: 7 });
  s += rect(0, 0, BB_W, BB_H - 3.2, { fill: '#f2f2f1', rx: 7, stroke: '#d3d5d8', sw: 0.8 });
  // centre channel
  s += rect(3, 109.5, BB_W - 6, 11, { fill: 'url(#ih-bb-groove)' });
  // rail colour lines (split in the middle on split-rail boards)
  const railLine = (y: number, col: string) => {
    const a = 27;
    const z = BB_W - 27;
    if (!split) return rect(a, y - 1, z - a, 2, { fill: col, rx: 1 });
    const mid = (RAIL_X[24] + RAIL_X[25]) / 2;
    return rect(a, y - 1, mid - 5 - a, 2, { fill: col, rx: 1 }) + rect(mid + 5, y - 1, z - mid - 5, 2, { fill: col, rx: 1 });
  };
  s += railLine(12.6, RED) + railLine(37.4, BLUE) + railLine(192.6, RED) + railLine(217.4, BLUE);
  // + / − marks at both ends
  const plus = (x: number, y: number) => path(`M${x - 3.6} ${y}H${x + 3.6}M${x} ${y - 3.6}V${y + 3.6}`, { stroke: RED, sw: 1.9 });
  const minus = (x: number, y: number) => rect(x - 3.6, y - 1, 7.2, 2, { fill: BLUE, rx: 1 });
  for (const x of [11, BB_W - 11]) s += plus(x, 19) + minus(x, 31) + plus(x, 199) + minus(x, 211);
  // holes: one path each for the hole and its light lower lip
  let d = '';
  let lip = '';
  const hole = (x: number, y: number) => {
    d += `M${x - 2.1} ${y - 2.1}h4.2v4.2h-4.2z`;
    lip += `M${x - 2.1} ${y + 2.1}h4.2v0.7h-4.2z`;
  };
  for (const r of RAILS) for (const x of RAIL_X) hole(x, r.y);
  for (const row of BB_ROWS) for (let c = 1; c <= BB_COLS; c++) hole(colX(c), ROW_Y[row]);
  s += path(lip, { fill: '#ffffff' }) + path(d, { fill: '#1c1d20' });
  // column numbers 1, 5, 10 … 60, 63 (top and bottom)
  for (let c = 1; c <= BB_COLS; c++) {
    if (c === 1 || c % 5 === 0 || c === BB_COLS) {
      s += text(colX(c), 50.6, String(c), { size: 6.4, fill: INK, weight: 800 });
      s += text(colX(c), 185.4, String(c), { size: 6.4, fill: INK, weight: 800 });
    }
  }
  // row letters on both ends
  for (const row of BB_ROWS) {
    s += text(9.5, ROW_Y[row] + 2.6, row, { size: 7.6, fill: INK, weight: 800 });
    s += text(BB_W - 9.5, ROW_Y[row] + 2.6, row, { size: 7.6, fill: INK, weight: 800 });
  }
  artCache.set(key, s);
  return s;
}

export const breadboardDef: ComponentDef = {
  type: 'breadboard_mb102',
  i18n: 'breadboard',
  category: 'basic',
  w: BB_W,
  h: BB_H,
  variant: 'MB102 · 830 tie points (630 + 200)',
  pins: () => breadboardPins(),
  internalNets: breadboardNets,
  props: [
    {
      key: 'rails',
      label: 'prop.rails',
      type: 'select',
      default: 'continuous',
      options: [
        { value: 'split', label: 'prop.rails.split' },
        { value: 'continuous', label: 'prop.rails.continuous' },
      ],
    },
  ],
  render: breadboardArt,
  source: 'MB102 830-point layout: 63×10 terminal holes, 4×50 rail holes in groups of 5; split-rail variant common on MB-102.',
  pinOrderVerified: true,
  isBreadboard: true,
};

export const breadboardHalfDef: ComponentDef = {
  type: 'breadboard_half',
  i18n: 'breadboardHalf',
  category: 'basic',
  w: BBH_W,
  h: BB_H,
  variant: 'Half-size 400 tie points (300 + 100): 30 columns × rows a–j, four 25-hole power rails',
  pins: () => breadboardPins(BBH_COLS),
  internalNets: () => breadboardHalfNets(),
  render: () => breadboardArt({ rails: 'continuous' }),
  source: '400-point solderless breadboard layout: 30×10 terminal holes, 4×25 rail holes in groups of 5.',
  pinOrderVerified: true,
  isBreadboard: true,
};

/** Returns the set of hole ids electrically connected to the given hole. */
export function breadboardStripOf(holeId: string, props: Record<string, PropValue>): string[] {
  for (const net of breadboardNets(props)) if (net.includes(holeId)) return net;
  return [holeId];
}
