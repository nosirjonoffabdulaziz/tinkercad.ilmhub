import type { Project } from '../types';
import type { TFn } from '../i18n';
import { getDef } from '../library/registry';
import { esc } from '../library/art/kit';
import { buildNetlist, findWorldPin } from '../wiring/netlist';

export interface ConnectionRow {
  from: string;
  to: string;
  type: string;
  color: string;
}

export function bomRows(p: Project, t: TFn) {
  const groups = new Map<string, { name: string; variant: string; names: string[] }>();
  for (const c of p.components) {
    const def = getDef(c.type);
    if (!def) continue;
    const key = `${c.type}|${JSON.stringify(c.props)}`;
    const propStr = Object.entries(c.props)
      .map(([, v]) => (typeof v === 'number' && c.type === 'resistor' ? `${v} Ω` : String(v)))
      .join(', ');
    const g = groups.get(key) ?? { name: t(`comp.${def.i18n}.name`) + (propStr ? ` (${propStr})` : ''), variant: def.variant, names: [] };
    g.names.push(c.name);
    groups.set(key, g);
  }
  return [...groups.values()];
}

export function connectionRows(p: Project, t: TFn): ConnectionRow[] {
  const name = (c: string) => p.components.find((x) => x.id === c)?.name ?? c;
  const rows: ConnectionRow[] = [];
  for (const w of p.wires) {
    const a = findWorldPin(p, w.from.c, w.from.p);
    const b = findWorldPin(p, w.to.c, w.to.p);
    rows.push({
      from: `${name(w.from.c)} · ${a?.pin.label ?? w.from.p}`,
      to: `${name(w.to.c)} · ${b?.pin.label ?? w.to.p}`,
      type: w.kind === 'wire' ? t('conn.wire') : t(`wire.kind.${w.kind}`),
      color: t(`color.${w.color}`),
    });
  }
  for (const m of buildNetlist(p).matings) {
    const [pc, pp] = m.plug.split(':');
    const [sc, sp] = m.socket.split(':');
    const a = findWorldPin(p, pc, pp);
    const b = findWorldPin(p, sc, sp);
    rows.push({ from: `${name(pc)} · ${a?.pin.label ?? pp}`, to: `${name(sc)} · ${b?.pin.label ?? sp}`, type: t('conn.inserted'), color: '—' });
  }
  return rows;
}

function page(title: string, project: Project, t: TFn, table: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)} — ${esc(project.name)}</title>
<style>
body{font-family:Inter,Segoe UI,Arial,sans-serif;color:#0f1b33;margin:32px}
h1{font-size:20px;margin:0}h2{font-size:14px;color:#5b6b85;font-weight:500;margin:4px 0 18px}
table{border-collapse:collapse;width:100%;font-size:13px}th,td{border:1px solid #d9e0ea;padding:6px 8px;text-align:left;vertical-align:top}
th{background:#f2f5fa}tr:nth-child(even) td{background:#fafbfd}.foot{margin-top:18px;font-size:12px;color:#5b6b85}
.bar{height:6px;background:#0645C8;border-radius:3px;margin-bottom:16px;width:80px}
button{margin-bottom:16px;padding:6px 14px;border-radius:8px;border:1px solid #c9d3e2;background:#fff;cursor:pointer;font-weight:600}
@media print{button{display:none}body{margin:12mm}}
</style></head><body><div class="bar"></div><button onclick="window.print()">${esc(t('print'))}</button>
<h1>${esc(title)}</h1><h2>${esc(project.name)}</h2>${table}
<p class="foot">${esc(t('generated'))} · ${esc(t('app.slogan'))} · ${esc(t('status.notSimulated'))}</p></body></html>`;
}

export function bomHTML(p: Project, t: TFn): string {
  const rows = bomRows(p, t)
    .map((r) => `<tr><td>${r.names.length}</td><td><b>${esc(r.name)}</b></td><td>${esc(r.variant)}</td><td>${esc(r.names.join(', '))}</td></tr>`)
    .join('');
  return page(t('bom.title'), p, t, `<table><thead><tr><th>${esc(t('bom.qty'))}</th><th>${esc(t('bom.component'))}</th><th>${esc(t('bom.variant'))}</th><th>${esc(t('bom.names'))}</th></tr></thead><tbody>${rows}</tbody></table>`);
}

export function connectionsHTML(p: Project, t: TFn): string {
  const rows = connectionRows(p, t)
    .map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.from)}</td><td>${esc(r.to)}</td><td>${esc(r.type)}</td><td>${esc(r.color)}</td></tr>`)
    .join('');
  return page(
    t('conn.title'),
    p,
    t,
    `<table><thead><tr><th>#</th><th>${esc(t('conn.from'))}</th><th>${esc(t('conn.to'))}</th><th>${esc(t('conn.type'))}</th><th>${esc(t('conn.color'))}</th></tr></thead><tbody>${rows}</tbody></table>`,
  );
}

export function connectionsCSV(p: Project, t: TFn): string {
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const head = ['#', t('conn.from'), t('conn.to'), t('conn.type'), t('conn.color')].map(q).join(',');
  const body = connectionRows(p, t).map((r, i) => [String(i + 1), r.from, r.to, r.type, r.color].map(q).join(','));
  return '﻿' + [head, ...body].join('\r\n');
}

/** Opens a printable document in a new tab (falls back to download if pop-ups are blocked). */
export function openPrintable(html: string, filename: string): boolean {
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const w = window.open(url, '_blank');
  if (w) w.opener = null;
  else {
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  }
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
