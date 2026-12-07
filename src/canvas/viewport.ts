import type { CircuitData, Point, ViewState } from '../types';
import { circuitBounds } from '../utils/exporters';
import { useEditor } from '../stores/editorStore';
import { getDef } from '../library/registry';
import { instanceBounds } from '../utils/geometry';

/** Size of the canvas element in CSS pixels (kept up to date by the Canvas). */
export const canvasSize = { w: 900, h: 600 };

export const MIN_ZOOM = 0.15;
export const MAX_ZOOM = 8;

export const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));

export function screenToWorld(view: ViewState, sx: number, sy: number): Point {
  return { x: (sx - view.x) / view.zoom, y: (sy - view.y) / view.zoom };
}

export function worldToScreen(view: ViewState, wx: number, wy: number): Point {
  return { x: wx * view.zoom + view.x, y: wy * view.zoom + view.y };
}

export function fitView(data: CircuitData, w = canvasSize.w, h = canvasSize.h, margin = 40): ViewState {
  const box = circuitBounds(data);
  if (!box) return { x: w / 2 - 200, y: h / 2 - 120, zoom: 1 };
  const zoom = clampZoom(Math.min((w - margin * 2) / Math.max(box.w, 40), (h - margin * 2) / Math.max(box.h, 40), 3));
  return { zoom, x: w / 2 - (box.x + box.w / 2) * zoom, y: h / 2 - (box.y + box.h / 2) * zoom };
}

export function fitToScreen() {
  const st = useEditor.getState();
  if (st.project) st.setView(fitView(st.project));
}

export function zoomBy(factor: number, cx = canvasSize.w / 2, cy = canvasSize.h / 2) {
  const st = useEditor.getState();
  const v = st.view;
  const zoom = clampZoom(v.zoom * factor);
  const k = zoom / v.zoom;
  st.setView({ zoom, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
}

export function resetView() {
  useEditor.getState().setView({ x: 40, y: 40, zoom: 1 });
}

export function viewCenterWorld(): Point {
  return screenToWorld(useEditor.getState().view, canvasSize.w / 2, canvasSize.h / 2);
}

export function centerOn(p: Point) {
  const st = useEditor.getState();
  const z = st.view.zoom;
  st.setView({ x: canvasSize.w / 2 - p.x * z, y: canvasSize.h / 2 - p.y * z });
}

/**
 * Make sure a freshly placed part is fully on screen: zoom out if it would not fit,
 * then pan just enough to bring it into view. Never zooms in.
 */
export function ensureVisible(b: { x: number; y: number; w: number; h: number }, margin = 36) {
  const st = useEditor.getState();
  const { w, h } = canvasSize;
  let { zoom, x, y } = st.view;
  const fit = Math.min((w - margin * 2) / Math.max(b.w, 1), (h - margin * 2) / Math.max(b.h, 1));
  if (zoom > fit) {
    const z = clampZoom(fit);
    const cx = b.x + b.w / 2;
    const cy = b.y + b.h / 2;
    st.setView({ zoom: z, x: w / 2 - cx * z, y: h / 2 - cy * z });
    return;
  }
  const sx1 = b.x * zoom + x;
  const sy1 = b.y * zoom + y;
  const sx2 = (b.x + b.w) * zoom + x;
  const sy2 = (b.y + b.h) * zoom + y;
  if (sx1 < margin) x += margin - sx1;
  else if (sx2 > w - margin) x -= sx2 - (w - margin);
  if (sy1 < margin) y += margin - sy1;
  else if (sy2 > h - margin) y -= sy2 - (h - margin);
  if (x !== st.view.x || y !== st.view.y) st.setView({ x, y });
}

/** Keep the component with this id fully visible (used after adding a part). */
export function revealComponent(id: string | null) {
  if (!id) return;
  const p = useEditor.getState().project;
  const c = p?.components.find((k) => k.id === id);
  const def = c && getDef(c.type);
  if (c && def) ensureVisible(instanceBounds(c, def));
}
