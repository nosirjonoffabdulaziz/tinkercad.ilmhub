import { useEditor } from './stores/editorStore';
import { worldToScreen } from './canvas/viewport';
import { findWorldPin } from './wiring/netlist';
import { buildNetlist } from './wiring/netlist';

/**
 * Read-only helpers for end-to-end tests (Playwright). They expose nothing that is
 * not already visible in the page and do not modify state.
 */
export function installTestHooks() {
  const api = {
    state: () => useEditor.getState(),
    /** client (viewport) coordinates of a pin, by component name and pin id */
    pinClient(compName: string, pinId: string) {
      const st = useEditor.getState();
      const p = st.project;
      const comp = p?.components.find((c) => c.name === compName);
      if (!p || !comp) return null;
      const wp = findWorldPin(p, comp.id, pinId);
      const el = document.querySelector('[data-testid="canvas"]');
      if (!wp || !el) return null;
      const r = el.getBoundingClientRect();
      const s = worldToScreen(st.view, wp.x, wp.y);
      return { x: r.left + s.x, y: r.top + s.y };
    },
    connected(compName: string, pinId: string, otherName: string, otherPin: string) {
      const p = useEditor.getState().project;
      if (!p) return false;
      const a = p.components.find((c) => c.name === compName);
      const b = p.components.find((c) => c.name === otherName);
      if (!a || !b) return false;
      const nl = buildNetlist(p);
      const na = nl.netOf.get(`${a.id}:${pinId}`);
      return na !== undefined && na === nl.netOf.get(`${b.id}:${otherPin}`);
    },
  };
  (window as unknown as { __ilmhub: typeof api }).__ilmhub = api;
}
