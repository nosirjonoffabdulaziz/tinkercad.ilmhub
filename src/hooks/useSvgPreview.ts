import { useEffect, useState } from 'react';
import { inlinePartImages, svgDataUrl } from '../utils/exporters';

/** Data URL of an SVG preview, with the part pictures embedded so they show inside an <img>. */
export function useSvgPreview(svg: string): string {
  const [url, setUrl] = useState('');
  useEffect(() => {
    if (!svg) {
      setUrl('');
      return;
    }
    let alive = true;
    inlinePartImages(svg).then((s) => alive && setUrl(svgDataUrl(s)));
    return () => {
      alive = false;
    };
  }, [svg]);
  return url;
}
