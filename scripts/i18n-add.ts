/**
 * Adds / updates translation keys in all four locale files.
 * Input: a JSON file { key: { en, ru, uz } } — Uzbek Cyrillic is generated from the Uzbek Latin text.
 * Usage: node scripts/i18n-add.mjs <file.json>  (bundle with esbuild first)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { latinToCyrillic } from '../src/i18n/orthography';

const dir = new URL('../src/i18n/locales/', import.meta.url).pathname.replace('/scripts/../', '/');
const input = JSON.parse(readFileSync(process.argv[2], 'utf8')) as Record<string, { en: string; ru: string; uz: string; uzc?: string }>;
const files: [string, (v: { en: string; ru: string; uz: string; uzc?: string }) => string][] = [
  ['en.json', (v) => v.en],
  ['ru.json', (v) => v.ru],
  ['uz.json', (v) => v.uz],
  ['uz-cyrl.json', (v) => v.uzc ?? latinToCyrillic(v.uz)],
];
for (const [f, pick] of files) {
  const path = process.argv[3] ? `${process.argv[3]}/${f}` : dir + f;
  const obj = JSON.parse(readFileSync(path, 'utf8')) as Record<string, string>;
  for (const [k, v] of Object.entries(input)) obj[k] = pick(v);
  writeFileSync(path, JSON.stringify(obj, null, 2) + '\n');
}
console.log('updated', Object.keys(input).length, 'keys');
