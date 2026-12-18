import { useEditor } from '../stores/editorStore';
import { saveProject } from '../stores/projectsRepo';
import type { TFn } from '../i18n';
import { buildCircuitSVG, downloadBlob, inlinePartImages, projectJSON, safeFileName, svgToPngBlob } from '../utils/exporters';
import { bomHTML, connectionsCSV, connectionsHTML, openPrintable } from './reports';
import { toast } from '../components/ui';

/** Persist the open project now. */
export async function saveNow(): Promise<boolean> {
  const st = useEditor.getState();
  const p = st.project;
  if (!p) return false;
  st.setSaveState('saving');
  try {
    const rev = st.revision;
    const updated = { ...p, updatedAt: Date.now() };
    await saveProject(updated);
    // only mark saved if nothing changed meanwhile
    if (useEditor.getState().revision === rev) useEditor.getState().setSaveState('saved');
    return true;
  } catch {
    useEditor.getState().setSaveState('error');
    return false;
  }
}

export async function exportAs(kind: 'png' | 'svg' | 'json' | 'bom' | 'connections' | 'csv', t: TFn) {
  const p = useEditor.getState().project;
  if (!p) return;
  const base = safeFileName(p.name);
  try {
    if ((kind === 'png' || kind === 'svg') && !p.components.length && !p.notes.length) {
      toast(t('export.empty'), 'info');
      return;
    }
    if (kind === 'svg') {
      const { svg } = buildCircuitSVG(p, { background: '#ffffff', title: p.name });
      downloadBlob(new Blob([await inlinePartImages(svg)], { type: 'image/svg+xml' }), `${base}.svg`);
    } else if (kind === 'png') {
      const { svg, width, height } = buildCircuitSVG(p, { background: '#ffffff', title: p.name });
      downloadBlob(await svgToPngBlob(svg, width, height, 2), `${base}.png`);
    } else if (kind === 'json') {
      downloadBlob(new Blob([projectJSON(p)], { type: 'application/json' }), `${base}.ilmhub.json`);
    } else if (kind === 'bom') {
      openPrintable(bomHTML(p, t), `${base}-components.html`);
    } else if (kind === 'connections') {
      openPrintable(connectionsHTML(p, t), `${base}-connections.html`);
    } else if (kind === 'csv') {
      downloadBlob(new Blob([connectionsCSV(p, t)], { type: 'text/csv;charset=utf-8' }), `${base}-connections.csv`);
    }
    toast(t('export.done'));
  } catch {
    toast(t('export.failed'), 'error');
  }
}
