import { memo } from 'react';
import { defaultProps, getDef, type LibraryEntry } from './registry';
import { svgDefs } from './art/defs';
import { PARTS_BASE, photoThumb } from './photo';

const artCache = new Map<string, string>();

function art(entry: LibraryEntry): string {
  const hit = artCache.get(entry.id);
  if (hit !== undefined) return hit;
  const def = entry.type ? getDef(entry.type) : undefined;
  const s = def ? def.render({ ...defaultProps(def), ...(entry.props ?? {}) }) : '';
  artCache.set(entry.id, s);
  return s;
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
  if (entry.wireKind)
    return <img src={`${PARTS_BASE}jumper-${entry.wireKind}.webp`} alt="" draggable={false} decoding="async" className={className + ' pointer-events-none w-full object-contain'} />;
  const def = entry.type ? getDef(entry.type) : undefined;
  const photo = def ? photoThumb(def.type, { ...defaultProps(def), ...(entry.props ?? {}) }) : null;
  if (photo)
    return (
      <img
        src={photo.src}
        alt=""
        draggable={false}
        decoding="async"
        className={className + ' pointer-events-none h-full w-full object-contain'}
        style={photo.filter ? { filter: `url(#${photo.filter})` } : undefined}
      />
    );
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
