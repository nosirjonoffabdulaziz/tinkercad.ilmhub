/**
 * Generates src/i18n/locales/uz-cyrl.json from uz.json (Uzbek Latin, 1995 alphabet).
 * Run: node --experimental-strip-types scripts/gen-uz-cyrl.ts
 * The output is committed and reviewed; manual overrides live in OVERRIDES below.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { latinToCyrillic } from '../src/i18n/orthography.ts';

const OVERRIDES: Record<string, string> = {
  'app.slogan': 'IlmHub — ilmlilar yetishib chiqadigan maskan!',
  'ortho.classic': '1995 йилги алифбо: Oʻ Gʻ Sh Ch',
  'ortho.new': 'Янги алифбо (2026): Ö Ğ Ş Ç',
  'settings.orthography': 'Ўзбек лотин алифбоси',
};

const src = JSON.parse(readFileSync(new URL('../src/i18n/locales/uz.json', import.meta.url), 'utf8')) as Record<string, string>;
const out: Record<string, string> = {};
for (const [k, v] of Object.entries(src)) {
  out[k] = OVERRIDES[k] ?? latinToCyrillic(v).replace(/\bIK\b/g, 'ИК').replace(/(\d) V\b/g, '$1 В').replace(/\[\[(.+?)\]\]/g, '$1');
}
writeFileSync(new URL('../src/i18n/locales/uz-cyrl.json', import.meta.url), JSON.stringify(out, null, 2) + '\n');
console.log('written', Object.keys(out).length, 'keys');
