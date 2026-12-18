import { tintFilterDefs } from '../photo';
/**
 * Shared SVG <defs> (gradients/patterns) referenced by component art as url(#ih-*).
 * Injected once into the document and into every exported SVG.
 */
const radial = (id: string, stops: [number, string, number?][], cx = '35%', cy = '30%', r = '75%') =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}">${stops
    .map(([o, c, op]) => `<stop offset="${o}" stop-color="${c}"${op !== undefined ? ` stop-opacity="${op}"` : ''}/>`)
    .join('')}</radialGradient>`;

const linear = (id: string, stops: [number, string][], x2 = '0', y2 = '1') =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops
    .map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`)
    .join('')}</linearGradient>`;

export const LED_COLORS: Record<string, { base: string; light: string; dark: string }> = {
  red: { base: '#e5141d', light: '#ff6a5c', dark: '#a80b12' },
  green: { base: '#22b02c', light: '#6fe25a', dark: '#11801b' },
  yellow: { base: '#ffcf12', light: '#fff07a', dark: '#d99a00' },
  blue: { base: '#1663e6', light: '#5aa2ff', dark: '#0a3fae' },
  white: { base: '#eef2f7', light: '#ffffff', dark: '#b8c2d1' },
};

export const CAP_COLORS: Record<string, string> = {
  red: '#e3342f',
  green: '#22a447',
  yellow: '#f4c430',
  blue: '#2f6fdb',
  black: '#26272b',
  white: '#f3f4f6',
};

export function svgDefs(): string {
  let s = tintFilterDefs();
  s += linear('ih-metal', [[0, '#f5f6f8'], [0.45, '#c3c8cf'], [0.55, '#aeb4bd'], [1, '#eef0f3']], '1', '1');
  s += linear('ih-gold', [[0, '#fff1b8'], [0.5, '#d4a72c'], [1, '#f6dc7a']], '1', '1');
  s += linear('ih-plastic', [[0, '#3a3b40'], [1, '#141416']]);
  s += radial('ih-chrome', [[0, '#ffffff'], [0.55, '#c9ced6'], [1, '#7c838d']], '40%', '35%', '80%');
  s += radial('ih-dome-clear', [[0, '#ffffff', 0.95], [0.6, '#e6edf5', 0.75], [1, '#aeb9c7', 0.8]]);
  for (const [k, c] of Object.entries(LED_COLORS)) {
    s += radial(`ih-led-${k}`, [[0, c.light], [0.55, c.base], [1, c.dark]]);
    s += linear(`ih-ledb-${k}`, [[0, c.base], [0.16, c.light], [0.42, c.base], [0.82, c.base], [1, c.dark]], '1', '0');
    s += linear(`ih-ledf-${k}`, [[0, c.light], [0.35, c.base], [1, c.dark]]);
  }
  for (const [k, c] of Object.entries(CAP_COLORS)) {
    s += radial(`ih-cap-${k}`, [[0, '#ffffff', 0.55], [0.35, c, 1], [1, c, 1]], '35%', '30%', '80%');
  }
  s += radial('ih-knob', [[0, '#f1f3f6'], [0.7, '#b9c0c9'], [1, '#808892']], '40%', '35%', '70%');
  s += linear('ih-bb-groove', [[0, '#e6e7e9'], [0.35, '#c4c6ca'], [0.5, '#b3b6bb'], [0.65, '#c4c6ca'], [1, '#e6e7e9']]);
  s += linear('ih-lcd', [[0, '#1d4ed8'], [1, '#1e40af']]);
  s += linear('ih-servo', [[0, '#3157d6'], [1, '#1d36a3']], '1', '1');
  s += radial('ih-stepper', [[0, '#eef1f4'], [0.75, '#c2c8cf'], [1, '#8f969f']], '45%', '40%', '70%');
  s += radial('ih-battery', [[0, '#3a3a3a'], [1, '#111']]);
  s += `<pattern id="ih-mesh" width="3" height="3" patternUnits="userSpaceOnUse"><rect width="3" height="3" fill="#2b2f36"/><path d="M0 0L3 3M3 0L0 3" stroke="#5b626d" stroke-width=".5"/></pattern>`;
  s += `<pattern id="ih-knurl" width="2.4" height="4" patternUnits="userSpaceOnUse"><rect width="2.4" height="4" fill="#d5dae0"/><rect width="1" height="4" fill="#9aa1ab"/></pattern>`;
  return `<defs>${s}</defs>`;
}
