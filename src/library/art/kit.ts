/**
 * Small SVG building helpers used by the component art.
 * All art is produced as trusted markup strings from typed numbers and
 * escaped text only — user text always passes through `esc`.
 */

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

const n = (v: number) => (Math.round(v * 100) / 100).toString();

export interface Paint {
  fill?: string;
  stroke?: string;
  sw?: number;
  rx?: number;
  opacity?: number;
  extra?: string;
}

function paint(p: Paint): string {
  let s = ` fill="${p.fill ?? 'none'}"`;
  if (p.stroke) s += ` stroke="${p.stroke}" stroke-width="${n(p.sw ?? 1)}"`;
  if (p.opacity !== undefined) s += ` opacity="${n(p.opacity)}"`;
  if (p.extra) s += ` ${p.extra}`;
  return s;
}

export function rect(x: number, y: number, w: number, h: number, p: Paint = {}): string {
  const rx = p.rx ? ` rx="${n(p.rx)}"` : '';
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx}${paint(p)}/>`;
}

export function circle(cx: number, cy: number, r: number, p: Paint = {}): string {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"${paint(p)}/>`;
}

export function ellipse(cx: number, cy: number, rx: number, ry: number, p: Paint = {}): string {
  return `<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"${paint(p)}/>`;
}

export function path(d: string, p: Paint = {}): string {
  return `<path d="${d}"${paint(p)}/>`;
}

export function line(x1: number, y1: number, x2: number, y2: number, stroke: string, sw = 1, extra = ''): string {
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${n(sw)}" ${extra}/>`;
}

export interface TextOpts {
  size?: number;
  fill?: string;
  anchor?: 'start' | 'middle' | 'end';
  weight?: number;
  rot?: number;
  family?: 'sans' | 'mono';
  ls?: number;
}

export function text(x: number, y: number, s: string, o: TextOpts = {}): string {
  const fam = o.family === 'mono' ? 'ui-monospace,Consolas,monospace' : 'Inter,Arial,Helvetica,sans-serif';
  const tr = o.rot ? ` transform="rotate(${o.rot} ${n(x)} ${n(y)})"` : '';
  const ls = o.ls ? ` letter-spacing="${o.ls}"` : '';
  return `<text x="${n(x)}" y="${n(y)}" font-family="${fam}" font-size="${n(o.size ?? 5)}" font-weight="${o.weight ?? 600}" fill="${o.fill ?? '#fff'}" text-anchor="${o.anchor ?? 'middle'}"${ls}${tr}>${esc(s)}</text>`;
}

export function g(content: string, transform?: string, extra = ''): string {
  return `<g${transform ? ` transform="${transform}"` : ''}${extra ? ' ' + extra : ''}>${content}</g>`;
}

/* ---------------- composite helpers ---------------- */

export interface PcbOpts {
  color: string;
  edge?: string;
  rx?: number;
  holes?: [number, number, number][];
  shadow?: boolean;
}

/** Printed circuit board with mounting holes and soft edge. */
export function pcb(x: number, y: number, w: number, h: number, o: PcbOpts): string {
  let s = '';
  if (o.shadow !== false) s += rect(x + 1.5, y + 2.5, w, h, { fill: '#000', opacity: 0.18, rx: o.rx ?? 2 });
  s += rect(x, y, w, h, { fill: o.color, rx: o.rx ?? 2, stroke: o.edge ?? 'rgba(0,0,0,.35)', sw: 0.8 });
  s += rect(x + 1.2, y + 1.2, w - 2.4, h - 2.4, { fill: 'none', rx: Math.max(0, (o.rx ?? 2) - 1), stroke: 'rgba(255,255,255,.12)', sw: 0.8 });
  for (const [hx, hy, hr] of o.holes ?? []) {
    s += circle(hx, hy, hr + 1.6, { fill: '#d6b26a', stroke: '#9b7a35', sw: 0.5 });
    s += circle(hx, hy, hr, { fill: '#f4f6fa', stroke: 'rgba(0,0,0,.35)', sw: 0.5 });
  }
  return s;
}

/** Top view of a single male header pin in a black plastic base. */
export function malePin(cx: number, cy: number, gold = true): string {
  return (
    rect(cx - 4.6, cy - 4.6, 9.2, 9.2, { fill: '#1f1f22', rx: 1, stroke: '#000', sw: 0.4 }) +
    rect(cx - 1.6, cy - 1.6, 3.2, 3.2, { fill: gold ? 'url(#ih-gold)' : 'url(#ih-metal)', stroke: 'rgba(0,0,0,.35)', sw: 0.3 })
  );
}

/** Male header pins bent sideways (seen from the top, pins sticking out of the board). */
export function maleRowSide(xs: number, ys: number[], dir: 'left' | 'right' | 'up' | 'down', len = 14, gold = true): string {
  let s = '';
  for (const yy of ys) {
    const vertical = dir === 'up' || dir === 'down';
    const px = vertical ? yy : xs;
    const py = vertical ? xs : yy;
    // plastic body
    s += rect(px - 4.6, py - 4.6, 9.2, 9.2, { fill: '#1d1d20', rx: 0.8, stroke: '#000', sw: 0.4 });
    const fill = gold ? 'url(#ih-gold)' : 'url(#ih-metal)';
    if (dir === 'left') s += rect(px - len, py - 1.3, len - 2, 2.6, { fill, rx: 0.6 });
    if (dir === 'right') s += rect(px + 2, py - 1.3, len - 2, 2.6, { fill, rx: 0.6 });
    if (dir === 'up') s += rect(px - 1.3, py - len, 2.6, len - 2, { fill, rx: 0.6 });
    if (dir === 'down') s += rect(px - 1.3, py + 2, 2.6, len - 2, { fill, rx: 0.6 });
    s += rect(px - 1.5, py - 1.5, 3, 3, { fill, stroke: 'rgba(0,0,0,.4)', sw: 0.3 });
  }
  return s;
}

/** Female header strip; pins listed along x (horizontal) or y (vertical). */
export function femaleHeader(pos: number[], at: number, horizontal: boolean): string {
  if (!pos.length) return '';
  const a = Math.min(...pos) - 5;
  const b = Math.max(...pos) + 5;
  let s = horizontal
    ? rect(a, at - 5, b - a, 10, { fill: '#202124', rx: 0.8, stroke: '#000', sw: 0.5 })
    : rect(at - 5, a, 10, b - a, { fill: '#202124', rx: 0.8, stroke: '#000', sw: 0.5 });
  for (const p of pos) {
    const cx = horizontal ? p : at;
    const cy = horizontal ? at : p;
    s += rect(cx - 2.2, cy - 2.2, 4.4, 4.4, { fill: '#050506', stroke: '#3a3b3f', sw: 0.4 });
  }
  return s;
}

/** Small SMD resistor / capacitor. */
export function smd(x: number, y: number, w: number, h: number, body = '#1b1b1d', vertical = false): string {
  const cap = vertical ? h * 0.22 : w * 0.22;
  return (
    rect(x, y, w, h, { fill: body, rx: 0.4 }) +
    (vertical
      ? rect(x, y, w, cap, { fill: 'url(#ih-metal)' }) + rect(x, y + h - cap, w, cap, { fill: 'url(#ih-metal)' })
      : rect(x, y, cap, h, { fill: 'url(#ih-metal)' }) + rect(x + w - cap, y, cap, h, { fill: 'url(#ih-metal)' }))
  );
}

/** Integrated circuit (SOIC / DIP) seen from the top. */
export function chip(x: number, y: number, w: number, h: number, pinsPerSide: number, label = '', vertical = false, dip = false): string {
  let s = '';
  const pinLen = dip ? 3.2 : 2.6;
  for (let i = 0; i < pinsPerSide; i++) {
    if (!vertical) {
      const px = x + (w / pinsPerSide) * (i + 0.5);
      s += rect(px - 1.1, y - pinLen, 2.2, pinLen + 1, { fill: 'url(#ih-metal)' });
      s += rect(px - 1.1, y + h - 1, 2.2, pinLen + 1, { fill: 'url(#ih-metal)' });
    } else {
      const py = y + (h / pinsPerSide) * (i + 0.5);
      s += rect(x - pinLen, py - 1.1, pinLen + 1, 2.2, { fill: 'url(#ih-metal)' });
      s += rect(x + w - 1, py - 1.1, pinLen + 1, 2.2, { fill: 'url(#ih-metal)' });
    }
  }
  s += rect(x, y, w, h, { fill: '#232326', rx: 0.8, stroke: '#0c0c0d', sw: 0.5 });
  s += circle(x + 3, y + 3, 1, { fill: '#3b3b40' });
  if (label) {
    const fs = Math.min(5, Math.max(2.6, (vertical ? h : w) / (label.length * 0.75)));
    s += text(x + w / 2, y + h / 2 + fs * 0.35, label, { size: fs, fill: '#9ca3af', weight: 500, rot: vertical ? 90 : 0 });
  }
  return s;
}

export function crystal(x: number, y: number, w: number, h: number): string {
  return rect(x, y, w, h, { fill: 'url(#ih-metal)', rx: h / 2, stroke: '#6b7280', sw: 0.6 }) + rect(x + 2, y + 2, w - 4, h - 4, { fill: 'none', rx: (h - 4) / 2, stroke: 'rgba(255,255,255,.7)', sw: 0.6 });
}

export function smdLed(x: number, y: number, color: string): string {
  return rect(x, y, 6, 3.4, { fill: '#e5e7eb', rx: 0.5 }) + rect(x + 1.6, y + 0.6, 2.8, 2.2, { fill: color, rx: 0.4 });
}

/** Through-hole lead (leg) drawn as a metallic line. */
export function lead(x1: number, y1: number, x2: number, y2: number, w = 2): string {
  return (
    line(x1, y1, x2, y2, '#8b9099', w + 0.8, 'stroke-linecap="round"') + line(x1, y1, x2, y2, 'url(#ih-metal)', w, 'stroke-linecap="round"')
  );
}

export function leadPath(d: string, w = 2): string {
  return (
    `<path d="${d}" fill="none" stroke="#868b94" stroke-width="${w + 0.8}" stroke-linecap="round" stroke-linejoin="round"/>` +
    `<path d="${d}" fill="none" stroke="#d7dbe0" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  );
}

/** Screw terminal block (top view). */
export function screwTerminal(x: number, y: number, count: number, pitch: number, vertical: boolean, color = '#1e66d0'): string {
  const len = count * pitch;
  let s = vertical
    ? rect(x, y, 16, len, { fill: color, rx: 1.2, stroke: 'rgba(0,0,0,.4)', sw: 0.6 })
    : rect(x, y, len, 16, { fill: color, rx: 1.2, stroke: 'rgba(0,0,0,.4)', sw: 0.6 });
  for (let i = 0; i < count; i++) {
    const cx = vertical ? x + 8 : x + pitch * (i + 0.5);
    const cy = vertical ? y + pitch * (i + 0.5) : y + 8;
    s += circle(cx, cy, 5, { fill: 'url(#ih-metal)', stroke: '#4b5563', sw: 0.6 });
    s += line(cx - 3.4, cy + 2.2, cx + 3.4, cy - 2.2, '#4b5563', 1.2);
  }
  return s;
}

/** Seven segment digit (segments a..g + dp) in local box w x h. */
export function sevenSegDigit(x: number, y: number, w: number, h: number, on: string, off: string, lit: string[] = [], slant = 0.12): string {
  const t = Math.max(1.6, w * 0.14);
  const sk = (yy: number) => (h / 2 - (yy - y)) * slant; // italic skew
  const seg = (name: string, x1: number, y1: number, x2: number, y2: number) => {
    const col = lit.includes(name) ? on : off;
    const dx1 = x1 + sk(y1);
    const dx2 = x2 + sk(y2);
    return line(dx1, y1, dx2, y2, col, t, 'stroke-linecap="round"');
  };
  const l = x + t;
  const r = x + w - t;
  const top = y + t / 2;
  const mid = y + h / 2;
  const bot = y + h - t / 2;
  const gap = t * 0.7;
  let s = '';
  s += seg('a', l + gap, top, r - gap, top);
  s += seg('b', r, top + gap, r, mid - gap);
  s += seg('c', r, mid + gap, r, bot - gap);
  s += seg('d', l + gap, bot, r - gap, bot);
  s += seg('e', l, mid + gap, l, bot - gap);
  s += seg('f', l, top + gap, l, mid - gap);
  s += seg('g', l + gap, mid, r - gap, mid);
  s += circle(x + w + t * 0.4 + sk(bot), bot, t * 0.62, { fill: lit.includes('dp') ? on : off });
  return s;
}

export const DIGIT_SEGMENTS: Record<string, string[]> = {
  '0': ['a', 'b', 'c', 'd', 'e', 'f'],
  '1': ['b', 'c'],
  '2': ['a', 'b', 'g', 'e', 'd'],
  '3': ['a', 'b', 'g', 'c', 'd'],
  '4': ['f', 'g', 'b', 'c'],
  '5': ['a', 'f', 'g', 'c', 'd'],
  '6': ['a', 'f', 'g', 'e', 'c', 'd'],
  '7': ['a', 'b', 'c'],
  '8': ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
  '9': ['a', 'b', 'c', 'd', 'f', 'g'],
  '-': ['g'],
  ' ': [],
};
