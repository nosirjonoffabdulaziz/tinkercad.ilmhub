/** Resistance formatting and colour-code helpers. */

export function formatOhms(v: number): string {
  if (!Number.isFinite(v) || v < 0) return '—';
  const fmt = (x: number) => (Math.round(x * 100) / 100).toString().replace(/\.0+$/, '');
  if (v >= 1e6) return `${fmt(v / 1e6)} MΩ`;
  if (v >= 1e3) return `${fmt(v / 1e3)} kΩ`;
  return `${fmt(v)} Ω`;
}

export const BAND_COLORS = ['#1b1b1b', '#7b4a1e', '#d42020', '#f07a14', '#f2d21b', '#239b3a', '#1f5fd1', '#7a3fc4', '#8a8f98', '#f7f7f7'];
export const GOLD = '#c9a43a';
export const SILVER = '#c7ccd3';

export const TOLERANCE_BAND: Record<string, string> = {
  '1': '#7b4a1e', // brown
  '2': '#d42020', // red
  '5': GOLD,
  '10': SILVER,
};

/**
 * Colour bands for a resistance value.
 * 4-band (2 significant digits) for 5 % / 10 %, 5-band (3 digits) for 1 % / 2 %.
 */
export function resistorBands(ohms: number, tolerance: string): string[] {
  const digits = tolerance === '1' || tolerance === '2' ? 3 : 2;
  if (!Number.isFinite(ohms) || ohms <= 0) return [];
  let exp = Math.floor(Math.log10(ohms)) - (digits - 1);
  let sig = Math.round(ohms / Math.pow(10, exp));
  if (sig >= Math.pow(10, digits)) {
    sig = Math.round(sig / 10);
    exp += 1;
  }
  const sigStr = sig.toString().padStart(digits, '0');
  const bands = sigStr.split('').map((d) => BAND_COLORS[Number(d)]);
  let mult: string;
  if (exp === -1) mult = GOLD;
  else if (exp === -2) mult = SILVER;
  else if (exp >= 0 && exp <= 9) mult = BAND_COLORS[exp];
  else mult = BAND_COLORS[0];
  bands.push(mult);
  bands.push(TOLERANCE_BAND[tolerance] ?? GOLD);
  return bands;
}

export function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}
