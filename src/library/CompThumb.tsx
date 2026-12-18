import { memo } from 'react';
import type { WireKind } from '../types';
import { defaultProps, getDef, type LibraryEntry } from './registry';
import { svgDefs } from './art/defs';

const artCache = new Map<string, string>();

function art(entry: LibraryEntry): string {
  const hit = artCache.get(entry.id);
  if (hit !== undefined) return hit;
  const def = entry.type ? getDef(entry.type) : undefined;
  const s = def ? def.render({ ...defaultProps(def), ...(entry.props ?? {}) }) : '';
  artCache.set(entry.id, s);
  return s;
}

function JumperArt({ kind }: { kind: WireKind }) {
  const end = (x: number, male: boolean, flip: boolean) =>
    male ? (
      <g>
        <rect x={flip ? x - 14 : x} y={14} width={14} height={12} rx={2} fill="#1b1b1e" />
        <rect x={flip ? x - 24 : x + 14} y={18.5} width={10} height={3} rx={1} fill="url(#ih-gold)" />
      </g>
    ) : (
      <g>
        <rect x={flip ? x - 18 : x} y={12} width={18} height={16} rx={2} fill="#1b1b1e" />
        <rect x={flip ? x - 6 : x + 2} y={17} width={4} height={6} fill="#050506" />
      </g>
    );
  const leftMale = kind === 'mm' || kind === 'mf';
  const rightMale = kind === 'mm';
  return (
    <svg viewBox="-28 0 176 40" className="w-full" aria-hidden>
      <path d="M14 20 C 40 4, 80 36, 106 20" stroke="#1fa34a" strokeWidth={4.4} fill="none" strokeLinecap="round" />
      <path d="M14 20 C 40 4, 80 36, 106 20" stroke="#8ff0a8" strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.6} />
      {end(0, leftMale, false)}
      {end(120, rightMale, true)}
    </svg>
  );
}

const urlCache = new Map<string, string>();

/** The artwork as a cached image URL: an <img> is far lighter than hundreds of inline SVG nodes. */
export function thumbUrl(entry: LibraryEntry): string {
  const hit = urlCache.get(entry.id);
  if (hit !== undefined) return hit;
  const def = entry.type ? getDef(entry.type) : undefined;
  if (!def) return '';
  const pad = 6;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${def.w + pad * 2} ${def.h + pad * 2}" width="${(def.w + pad * 2) * 2}" height="${(def.h + pad * 2) * 2}">${svgDefs()}${art(entry)}</svg>`;
  let url: string;
  try {
    url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  } catch {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
  urlCache.set(entry.id, url);
  return url;
}

/** Thumbnail of a library entry (real component artwork). */
export const CompThumb = memo(function CompThumb({ entry, className = '' }: { entry: LibraryEntry; className?: string }) {
  if (entry.wireKind) return <div className={className + ' w-full'}><JumperArt kind={entry.wireKind} /></div>;
  const url = thumbUrl(entry);
  if (!url) return null;
  return <img src={url} alt="" draggable={false} decoding="async" className={className + ' pointer-events-none h-full w-full object-contain'} />;
});

/** Hidden SVG holding shared gradients; must not be display:none (gradients would break). */
export function GlobalSvgDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }} aria-hidden focusable="false">
      <g dangerouslySetInnerHTML={{ __html: svgDefs() }} />
    </svg>
  );
}
