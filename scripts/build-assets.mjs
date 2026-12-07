/**
 * Writes every component illustration to public/components/<type>.svg
 * (standalone SVG files with shared gradients) and public/components/index.json.
 * Run: node scripts/build-assets.mjs   (uses esbuild, installed with Vite)
 */
import { build } from 'esbuild';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const tmp = path.join(root, 'node_modules', '.cache', 'ih-assets.mjs');
mkdirSync(path.dirname(tmp), { recursive: true });
await build({
  stdin: {
    contents: `export { ALL_DEFS, defaultProps } from './src/library/registry.ts'; export { svgDefs } from './src/library/art/defs.ts'; export { resolvePins } from './src/utils/geometry.ts';`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: tmp,
  logLevel: 'error',
});
const { ALL_DEFS, defaultProps, svgDefs, resolvePins } = await import(pathToFileURL(tmp).href);
const out = path.join(root, 'public', 'components');
mkdirSync(out, { recursive: true });
const index = [];
for (const def of ALL_DEFS) {
  const props = defaultProps(def);
  const pad = 20;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${def.w + pad * 2} ${def.h + pad * 2}" width="${(def.w + pad * 2) * 2}" height="${(def.h + pad * 2) * 2}">${svgDefs()}${def.render(props)}</svg>`;
  writeFileSync(path.join(out, `${def.type}.svg`), svg);
  index.push({ type: def.type, w: def.w, h: def.h, variant: def.variant, pins: resolvePins(def, props).map((p) => ({ id: p.id, label: p.label, x: p.x, y: p.y, kind: p.kind })) });
}
writeFileSync(path.join(out, 'index.json'), JSON.stringify(index, null, 1));
rmSync(tmp, { force: true });
console.log(`wrote ${ALL_DEFS.length} component SVGs to public/components`);
