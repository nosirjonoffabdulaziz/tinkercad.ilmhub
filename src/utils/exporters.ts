import { uprightTexts } from '../library/art/upright';
import type { CircuitData, Project, Wire } from '../types';
import { getDef } from '../library/registry';
import { svgDefs } from '../library/art/defs';
import { esc } from '../library/art/kit';
import { instanceBounds, svgTransform, unionRect, type Rect } from './geometry';
import { buildNetlist, findWorldPin, pointsToRoundedPath, wirePoints } from '../wiring/netlist';
import { WIRE_HEX, WIRE_DARK } from '../wiring/colors';

export function circuitBounds(data: CircuitData): Rect | null {
  let box: Rect | null = null;
  for (const c of data.components) {
    const def = getDef(c.type);
    if (def) box = unionRect(box, instanceBounds(c, def));
  }
  for (const w of data.wires) for (const p of w.points) box = unionRect(box, { x: p.x - 3, y: p.y - 3, w: 6, h: 6 });
  for (const n of data.notes) box = unionRect(box, { x: n.x, y: n.y, w: n.w, h: noteHeight(n.text) });
  return box;
}

export function noteLines(text: string, width: number): string[] {
  const maxChars = Math.max(8, Math.floor((width - 16) / 6.2));
  const out: string[] = [];
  for (const para of (text || ' ').split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      if ((line + ' ' + word).trim().length > maxChars && line) {
        out.push(line);
        line = word;
      } else line = (line + ' ' + word).trim();
    }
    out.push(line);
  }
  return out.slice(0, 40);
}

export function noteHeight(text: string, width = 160): number {
  return 18 + noteLines(text, width).length * 13;
}

export function wireSvg(data: CircuitData, w: Wire, extra = ''): string {
  const a = findWorldPin(data, w.from.c, w.from.p);
  const b = findWorldPin(data, w.to.c, w.to.p);
  if (!a || !b) return '';
  const pts = wirePoints(a, b, w.points, w.route);
  const d = pointsToRoundedPath(pts);
  const col = WIRE_HEX[w.color];
  return `<g ${extra}><path d="${d}" fill="none" stroke="${WIRE_DARK[w.color]}" stroke-width="3.9" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>${endCap(a.x, a.y, w, 'from')}${endCap(b.x, b.y, w, 'to')}</g>`;
}

function endCap(x: number, y: number, w: Wire, end: 'from' | 'to'): string {
  const male = w.kind === 'mm' || (w.kind === 'mf' && end === 'from');
  const female = w.kind === 'ff' || (w.kind === 'mf' && end === 'to');
  if (female) return `<rect x="${x - 3.2}" y="${y - 3.2}" width="6.4" height="6.4" rx="1" fill="#1b1b1e" stroke="${WIRE_HEX[w.color]}" stroke-width="1.2"/>`;
  if (male) return `<circle cx="${x}" cy="${y}" r="2.6" fill="#c9ced6" stroke="#1b1b1e" stroke-width="1.2"/>`;
  return `<circle cx="${x}" cy="${y}" r="2.1" fill="${WIRE_HEX[w.color]}" stroke="${WIRE_DARK[w.color]}" stroke-width=".8"/>`;
}

/** Junction dots where two or more connections meet at one pin. */
export function junctionSvg(data: CircuitData): string {
  const nl = buildNetlist(data);
  const mated = new Set(nl.matings.flatMap((m) => [m.plug, m.socket]));
  let s = '';
  for (const [key, count] of nl.wireCount) {
    if (count < 2 && !(count >= 1 && mated.has(key))) continue;
    const [c, p] = key.split(':');
    const wp = findWorldPin(data, c, p);
    if (wp) s += `<circle cx="${wp.x}" cy="${wp.y}" r="3.1" fill="#0f172a" stroke="#fff" stroke-width=".9"/>`;
  }
  return s;
}

/** Complete, standalone SVG for the whole circuit (not only the viewport). */
export function buildCircuitSVG(data: CircuitData, opts: { background?: string; padding?: number; scale?: number; title?: string } = {}): { svg: string; width: number; height: number } {
  const pad = opts.padding ?? 30;
  const box = circuitBounds(data) ?? { x: 0, y: 0, w: 200, h: 120 };
  const vx = box.x - pad;
  const vy = box.y - pad;
  const vw = box.w + pad * 2;
  const vh = box.h + pad * 2;
  const scale = opts.scale ?? 1;
  let body = '';
  if (opts.background) body += `<rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${opts.background}"/>`;
  for (const c of data.components) {
    const def = getDef(c.type);
    if (!def) continue;
    const art = def.render(c.props);
    body += `<g transform="${svgTransform(c, def)}">${c.rot === 180 ? uprightTexts(art) : art}</g>`;
  }
  for (const w of data.wires) body += wireSvg(data, w);
  body += junctionSvg(data);
  for (const n of data.notes) {
    const h = noteHeight(n.text, n.w);
    body += `<g><rect x="${n.x}" y="${n.y}" width="${n.w}" height="${h}" rx="4" fill="#fff6c7" stroke="#e6c74c"/>`;
    noteLines(n.text, n.w).forEach((line, i) => {
      body += `<text x="${n.x + 8}" y="${n.y + 20 + i * 13}" font-family="Inter,Arial,sans-serif" font-size="10.5" fill="#3d3313">${esc(line)}</text>`;
    });
    body += '</g>';
  }
  const width = Math.round(vw * scale);
  const height = Math.round(vh * scale);
  const title = opts.title ? `<title>${esc(opts.title)}</title>` : '';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${width}" height="${height}">${title}${svgDefs()}${body}</svg>`;
  return { svg, width, height };
}

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/* Part pictures are referenced as /parts/*.webp. An SVG shown through <img> or exported as a file cannot
   load outside images, so they are embedded as data URLs first (fetched once, then cached). */
const PART_HREF = /href="(\/parts\/[^"]+)"/g;
const partCache = new Map<string, Promise<string>>();
function partDataUrl(url: string): Promise<string> {
  let p = partCache.get(url);
  if (!p) {
    p = fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(String(r.status)))))
      .then(
        (b) =>
          new Promise<string>((resolve, reject) => {
            const fr = new FileReader();
            fr.onload = () => resolve(String(fr.result));
            fr.onerror = () => reject(fr.error);
            fr.readAsDataURL(b);
          }),
      )
      .catch(() => url);
    partCache.set(url, p);
  }
  return p;
}

export async function inlinePartImages(svg: string): Promise<string> {
  const urls = [...new Set([...svg.matchAll(PART_HREF)].map((m) => m[1]))];
  if (!urls.length || typeof fetch !== 'function') return svg;
  const map = new Map(await Promise.all(urls.map(async (u) => [u, await partDataUrl(u)] as const)));
  return svg.replace(PART_HREF, (_, u: string) => `href="${map.get(u) ?? u}"`);
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function safeFileName(name: string): string {
  return (name || 'circuit').replace(/[^\p{L}\p{N} ._-]+/gu, '').trim().replace(/\s+/g, '-').slice(0, 60) || 'circuit';
}

export async function svgToPngBlob(svg: string, width: number, height: number, scale = 2): Promise<Blob> {
  const maxSide = 8000;
  const s = Math.min(scale, maxSide / Math.max(width, height));
  const img = new Image();
  img.decoding = 'async';
  const loaded = new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('image load failed'));
  });
  img.src = svgDataUrl(await inlinePartImages(svg));
  await loaded;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * s));
  canvas.height = Math.max(1, Math.round(height * s));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('no 2d context');
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png'));
}

export function projectJSON(p: Project): string {
  const { thumbnail: _thumb, ...rest } = p;
  return JSON.stringify(rest, null, 2);
}
