import { describe, expect, it } from 'vitest';
import en from '../../src/i18n/locales/en.json';
import ru from '../../src/i18n/locales/ru.json';
import uz from '../../src/i18n/locales/uz.json';
import uzc from '../../src/i18n/locales/uz-cyrl.json';
import { latinToCyrillic, toNewLatin } from '../../src/i18n/orthography';
import { translate } from '../../src/i18n';
import { ALL_DEFS, LIBRARY } from '../../src/library/registry';
import { TEMPLATES } from '../../src/templates';

describe('dictionaries', () => {
  const base = Object.keys(en).sort();
  it('all four languages define exactly the same keys', () => {
    for (const d of [ru, uz, uzc]) expect(Object.keys(d).sort()).toEqual(base);
  });
  it('no empty translations', () => {
    for (const d of [en, ru, uz, uzc]) for (const v of Object.values(d)) expect((v as string).trim().length).toBeGreaterThan(0);
  });
  it('every component, library entry and template has a name', () => {
    for (const def of ALL_DEFS) {
      expect(base).toContain(`comp.${def.i18n}.name`);
      expect(base).toContain(`comp.${def.i18n}.desc`);
    }
    for (const e of LIBRARY) expect(base).toContain(`comp.${e.i18n}.name`);
    for (const t of TEMPLATES) {
      expect(base).toContain(`tpl.${t.id}.name`);
      expect(base).toContain(`tpl.${t.id}.desc`);
    }
  });
  it('Uzbek Latin uses the modifier letter ʻ for oʻ / gʻ', () => {
    expect(uz['dash.delete']).toBe('Oʻchirish');
  });
});

describe('orthography', () => {
  it('converts the 1995 alphabet to the 2026 alphabet (Ö Ğ Ş Ç)', () => {
    expect(toNewLatin('Oʻzbekiston')).toBe('Özbekiston');
    expect(toNewLatin('toʻgʻri')).toBe('töğri');
    expect(toNewLatin('Shaxs choy SH')).toBe('Şaxs çoy SH');
    expect(toNewLatin('ilmlilar yetishib chiqadigan')).toBe('ilmlilar yetişib çiqadigan');
  });
  it('keeps technical tokens untouched', () => {
    expect(toNewLatin('CH340 push button Shift+R {{name}} datasheet')).toBe('CH340 push button Shift+R {{name}} datasheet');
  });
  it('transliterates Latin to Cyrillic', () => {
    expect(latinToCyrillic('Oʻzbekcha')).toBe('Ўзбекча');
    expect(latinToCyrillic('yoʻq yoki yangi')).toBe('йўқ ёки янги');
    expect(latinToCyrillic('maʼlumot')).toBe('маълумот');
    expect(latinToCyrillic('GND va VCC pinlari')).toBe('GND ва VCC пинлари');
  });
  it('translate() applies interpolation and the selected orthography', () => {
    expect(translate('uz', 'new', 'dash.delete')).toBe('Öçiriş');
    expect(translate('uz', 'classic', 'dash.delete')).toBe('Oʻchirish');
    expect(translate('en', 'new', 'dash.components', { n: 3 })).toBe('3 components');
    expect(translate('ru', 'new', 'unknown.key')).toBe('unknown.key');
  });
});
