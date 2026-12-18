/**
 * Uzbek orthography helpers.
 *
 * - toNewLatin: 1995 Latin alphabet → alphabet adopted by law O‘RQ-1184 (21 Oct 2026):
 *   Oʻ→Ö, Gʻ→Ğ, Sh→Ş, Ch→Ç. Implemented as a separate, configurable orthography
 *   option (the 1995 alphabet remains available).
 * - latinToCyrillic: used by scripts/gen-uz-cyrl.mjs to generate the Uzbek Cyrillic
 *   dictionary; the generated dictionary is committed and reviewed.
 *
 * Protected segments (left untouched): {{interpolations}}, [[explicit]] markers,
 * all-caps technical tokens (GND, VCC, CH340, HC-SR04) and brand words.
 */

const BRANDS = [
  'IlmHub',
  'Circuits',
  'Arduino',
  'Bluetooth',
  'Breadboard',
  'breadboard',
  'Jumper',
  'jumper',
  'datasheet',
  'Pinout',
  'pinout',
  'push button',
  'level shifter',
  'wiper',
  'Shift',
  'Ctrl',
  'Esc',
  'Del',
  'IndexedDB',
  'Space',
  'MIFARE',
  'ATmega328P',
  'MHz',
  'kHz',
  'Hz',
  'kΩ',
  'MΩ',
  'VRx',
  'VRy',
  'TowerPro',
  'Tinkercad',
  'Vercel',
  'GitHub',
];

const OKINA = /[ʻ‘'`]/; // oʻ / gʻ apostrophes accepted on input

type Seg = { text: string; protect: boolean };

function segment(input: string): Seg[] {
  const out: Seg[] = [];
  // order: [[...]], {{...}}, brands, ALLCAPS tokens
  const brand = BRANDS.map((b) => b.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp(`\\[\\[(.+?)\\]\\]|(\\{\\{.+?\\}\\})|(${brand})|([A-Z0-9][A-Z0-9×.\\-/+]*[A-Z0-9]|[A-Z]{2,}|\\b[A-Z](?![ʻ‘'\\u0060ʼ’])\\b)`, 'g');
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(input))) {
    if (m.index > last) out.push({ text: input.slice(last, m.index), protect: false });
    const tok = m[1] ?? m[0];
    // ALLCAPS rule only for tokens with at least one letter and length ≥ 2 that are not plain words
    if (m[4] && !/[A-Z]/.test(m[4])) out.push({ text: m[4], protect: false });
    else out.push({ text: tok, protect: true });
    last = m.index + m[0].length;
  }
  if (last < input.length) out.push({ text: input.slice(last), protect: false });
  return out;
}

/** Remove [[ ]] protection markers (used for the 1995 Latin dictionary). */
export function stripMarkers(s: string): string {
  return s.replace(/\[\[(.+?)\]\]/g, '$1');
}

export function toNewLatin(s: string): string {
  return segment(s)
    .map((seg) => {
      if (seg.protect) return seg.text;
      return seg.text
        .replace(new RegExp(`O${OKINA.source}`, 'g'), 'Ö')
        .replace(new RegExp(`o${OKINA.source}`, 'g'), 'ö')
        .replace(new RegExp(`G${OKINA.source}`, 'g'), 'Ğ')
        .replace(new RegExp(`g${OKINA.source}`, 'g'), 'ğ')
        .replace(/SH/g, 'Ş')
        .replace(/Sh/g, 'Ş')
        .replace(/sh/g, 'ş')
        .replace(/CH/g, 'Ç')
        .replace(/Ch/g, 'Ç')
        .replace(/ch/g, 'ç');
    })
    .join('');
}

/* ------------------------------------------------------------ Latin → Cyrillic */

const CYR_EXCEPTIONS: Record<string, string> = {
  potensiometr: 'потенциометр',
  Potensiometr: 'Потенциометр',
  matritsa: 'матрица',
  matritsasidagi: 'матрицасидаги',
  Matritsa: 'Матрица',
  simulyatsiya: 'симуляция',
  simulyatsiyasi: 'симуляцияси',
  simulyatsiyasini: 'симуляциясини',
  sertifikati: 'сертификати',
  eksport: 'экспорт',
  Eksport: 'Экспорт',
  modul: 'модуль',
  rels: 'рельс',
  kabel: 'кабель',
  panel: 'панель',
  pult: 'пульт',
  multipleks: 'мультиплекс',
  sm: 'см',
  mm: 'мм',
  kun: 'кун',
};

const SINGLE: Record<string, string> = {
  a: 'а', b: 'б', d: 'д', e: 'е', f: 'ф', g: 'г', h: 'ҳ', i: 'и', j: 'ж', k: 'к', l: 'л', m: 'м', n: 'н', o: 'о', p: 'п', q: 'қ', r: 'р', s: 'с', t: 'т', u: 'у', v: 'в', x: 'х', y: 'й', z: 'з', c: 'с', w: 'в',
};

function cyrWord(w: string): string {
  if (CYR_EXCEPTIONS[w]) return CYR_EXCEPTIONS[w];
  const lower = w.toLowerCase();
  for (const [k, v] of Object.entries(CYR_EXCEPTIONS)) {
    if (lower.startsWith(k.toLowerCase()) && k.length > 3) {
      const rest = cyrWord(w.slice(k.length));
      const vv = v.endsWith('ь') && /^[иаоуеэ]/.test(rest) ? v.slice(0, -1) : v;
      const head = w[0] === w[0].toUpperCase() ? vv[0].toUpperCase() + vv.slice(1) : vv;
      return head + rest;
    }
  }
  let out = '';
  let i = 0;
  const isUpper = (ch: string) => ch !== ch.toLowerCase();
  while (i < w.length) {
    const ch = w[i];
    const lo = ch.toLowerCase();
    const next = w[i + 1] ?? '';
    const next2 = w[i + 2] ?? '';
    const up = isUpper(ch);
    const put = (s: string) => (out += up ? s[0].toUpperCase() + s.slice(1) : s);
    // tutuq belgisi
    if (ch === 'ʼ' || ch === '’') {
      out += 'ъ';
      i++;
      continue;
    }
    if ((lo === 'o' || lo === 'g') && OKINA.test(next)) {
      put(lo === 'o' ? 'ў' : 'ғ');
      i += 2;
      continue;
    }
    if (lo === 's' && next.toLowerCase() === 'h') {
      put('ш');
      i += 2;
      continue;
    }
    if (lo === 'c' && next.toLowerCase() === 'h') {
      put('ч');
      i += 2;
      continue;
    }
    if (lo === 'y') {
      const n = next.toLowerCase();
      if (n === 'o' && !OKINA.test(next2)) {
        put('ё');
        i += 2;
        continue;
      }
      if (n === 'u') {
        put('ю');
        i += 2;
        continue;
      }
      if (n === 'a') {
        put('я');
        i += 2;
        continue;
      }
      if (n === 'e') {
        put('е');
        i += 2;
        continue;
      }
    }
    if (lo === 't' && next.toLowerCase() === 's' && /^iy/i.test(w.slice(i + 2, i + 4))) {
      put('ц');
      i += 2;
      continue;
    }
    if (lo === 'e' && i === 0) {
      put('э');
      i++;
      continue;
    }
    if (SINGLE[lo]) {
      put(SINGLE[lo]);
      i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

export function latinToCyrillic(s: string): string {
  return segment(s)
    .map((seg) => (seg.protect ? seg.text : seg.text.replace(/[A-Za-zʻ‘'`ʼ’]+/g, (w) => cyrWord(w))))
    .join('');
}
