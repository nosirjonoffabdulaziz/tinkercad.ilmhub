import { useLayoutEffect, useReducer } from 'react';
import { create } from 'zustand';
import type {
  CircuitData,
  ComponentInstance,
  Note,
  PinRef,
  Point,
  Project,
  PropValue,
  Rotation,
  SelectionItem,
  ViewState,
  Wire,
  WireColor,
  WireKind,
  WireRoute,
} from '../types';
import { defaultProps, getDef, sanitizeProps } from '../library/registry';
import { uid } from '../utils/id';
import { nextName } from '../utils/project';
import { instanceBounds, localToWorld, nextRotation, pivotOf, snap, unionRect, type Rect } from '../utils/geometry';
import { findWorldPin, worldPins } from '../wiring/netlist';
import { PinIndex } from '../wiring/pinIndex';
import { socketFit } from '../wiring/socketFit';

export type Tool = 'select' | 'pan' | 'wire';
export type SaveState = 'saved' | 'dirty' | 'saving' | 'error';

export interface PendingWire {
  from: PinRef;
  points: Point[];
}

const HISTORY_LIMIT = 100;
export const SIGNAL_COLORS: WireColor[] = ['green', 'yellow', 'blue', 'orange', 'purple', 'white', 'brown', 'gray'];

interface EditorState {
  project: Project | null;
  selection: SelectionItem[];
  tool: Tool;
  wireKind: WireKind;
  wireColor: WireColor | 'auto';
  route: WireRoute;
  view: ViewState;
  pending: PendingWire | null;
  past: CircuitData[];
  future: CircuitData[];
  /** true while a drag transaction is open */
  txOpen: boolean;
  revision: number;
  saveState: SaveState;
  showGrid: boolean;
  snapGrid: boolean;
  sidebarOpen: boolean;
  /** Properties panel is shown only on request (double-click or toolbar). */
  propsOpen: boolean;

  load: (p: Project) => void;
  close: () => void;
  setTool: (t: Tool) => void;
  setWireKind: (k: WireKind) => void;
  setWireColor: (c: WireColor | 'auto') => void;
  setRoute: (r: WireRoute) => void;
  setView: (v: Partial<ViewState>) => void;
  setSelection: (s: SelectionItem[]) => void;
  toggleSelect: (s: SelectionItem) => void;
  setSaveState: (s: SaveState) => void;
  toggleGrid: () => void;
  toggleSnap: () => void;
  setSidebar: (open: boolean) => void;
  setPropsOpen: (open: boolean) => void;
  renameProject: (name: string) => void;

  /** Apply a change with a history entry. */
  commit: (fn: (d: CircuitData) => CircuitData) => void;
  /** Open a drag transaction (single history entry). */
  beginTx: () => void;
  /** Update during a transaction without new history entries. */
  live: (fn: (d: CircuitData) => CircuitData) => void;
  endTx: (changed: boolean) => void;
  undo: () => void;
  redo: () => void;

  addComponent: (type: string, at: Point, props?: Record<string, PropValue>) => string | null;
  rotateSelection: (dir: 1 | -1) => void;
  duplicateSelection: () => void;
  deleteSelection: () => void;
  setComponentProps: (id: string, props: Record<string, PropValue>) => void;
  setComponentName: (id: string, name: string) => void;
  setComponentRotation: (id: string, rot: Rotation) => void;

  startWire: (from: PinRef) => void;
  addBend: (p: Point) => void;
  cancelWire: () => void;
  finishWire: (to: PinRef) => string | null;
  updateWire: (id: string, patch: Partial<Pick<Wire, 'color' | 'kind' | 'route' | 'points'>>) => void;

  addNote: (at: Point) => string;
  updateNote: (id: string, patch: Partial<Note>) => void;
}

const dataOf = (p: Project): CircuitData => ({ components: p.components, wires: p.wires, notes: p.notes });

function autoColor(data: CircuitData, from: PinRef, to: PinRef): WireColor {
  const a = findWorldPin(data, from.c, from.p)?.pin;
  const b = findWorldPin(data, to.c, to.p)?.pin;
  const kinds = [a, b].map((p) => p?.kind);
  const tags = [a, b].flatMap((p) => p?.tags ?? []);
  if (kinds.includes('ground') || tags.includes('rail-')) return 'black';
  if (kinds.includes('power_out') || kinds.includes('power_in') || tags.includes('rail+')) return 'red';
  return SIGNAL_COLORS[data.wires.length % SIGNAL_COLORS.length];
}

export const useEditor = create<EditorState>()((set, get) => {
  const apply = (fn: (d: CircuitData) => CircuitData, history: boolean) => {
    const st = get();
    if (!st.project) return;
    const before = dataOf(st.project);
    const after = fn(before);
    if (after === before) return;
    set({
      project: { ...st.project, ...after },
      past: history ? [...st.past.slice(-HISTORY_LIMIT + 1), before] : st.past,
      future: history ? [] : st.future,
      revision: st.revision + 1,
      saveState: 'dirty',
    });
  };

  const selectedIds = (kind: SelectionItem['kind']) =>
    new Set(
      get()
        .selection.filter((s) => s.kind === kind)
        .map((s) => s.id),
    );

  return {
    project: null,
    selection: [],
    tool: 'select',
    wireKind: 'wire',
    wireColor: 'auto',
    route: 'straight',
    view: { x: 40, y: 40, zoom: 1 },
    pending: null,
    past: [],
    future: [],
    txOpen: false,
    revision: 0,
    saveState: 'saved',
    showGrid: false,
    snapGrid: true,
    sidebarOpen: true,
    propsOpen: false,

    load: (p) => set({ project: p, selection: [], past: [], future: [], pending: null, revision: 0, saveState: 'saved', tool: 'select', propsOpen: false }),
    close: () => set({ project: null, selection: [], past: [], future: [], pending: null }),
    setTool: (t) => set({ tool: t, pending: t === 'pan' ? null : get().pending }),
    setWireKind: (k) => set({ wireKind: k }),
    setWireColor: (c) => set({ wireColor: c }),
    setRoute: (r) => set({ route: r }),
    setView: (v) => set({ view: { ...get().view, ...v } }),
    setSelection: (s) => set({ selection: s }),
    toggleSelect: (s) => {
      const sel = get().selection;
      const has = sel.some((x) => x.kind === s.kind && x.id === s.id);
      set({ selection: has ? sel.filter((x) => !(x.kind === s.kind && x.id === s.id)) : [...sel, s] });
    },
    setSaveState: (s) => set({ saveState: s }),
    toggleGrid: () => set({ showGrid: !get().showGrid }),
    toggleSnap: () => set({ snapGrid: !get().snapGrid }),
    setSidebar: (open) => set({ sidebarOpen: open }),
    setPropsOpen: (open) => set({ propsOpen: open }),
    renameProject: (name) => {
      const p = get().project;
      if (!p) return;
      const clean = name.replace(/[\u0000-\u001f]/g, '').slice(0, 80);
      set({ project: { ...p, name: clean || p.name }, revision: get().revision + 1, saveState: 'dirty' });
    },

    commit: (fn) => apply(fn, true),
    beginTx: () => {
      const st = get();
      if (!st.project || st.txOpen) return;
      set({ past: [...st.past.slice(-HISTORY_LIMIT + 1), dataOf(st.project)], future: [], txOpen: true });
    },
    live: (fn) => apply(fn, false),
    endTx: (changed) => {
      const st = get();
      if (!st.txOpen) return;
      set({ txOpen: false, past: changed ? st.past : st.past.slice(0, -1) });
    },
    undo: () => {
      const st = get();
      if (!st.project || !st.past.length) return;
      const prev = st.past[st.past.length - 1];
      set({
        project: { ...st.project, ...prev },
        past: st.past.slice(0, -1),
        future: [dataOf(st.project), ...st.future].slice(0, HISTORY_LIMIT),
        selection: [],
        pending: null,
        revision: st.revision + 1,
        saveState: 'dirty',
      });
    },
    redo: () => {
      const st = get();
      if (!st.project || !st.future.length) return;
      const next = st.future[0];
      set({
        project: { ...st.project, ...next },
        past: [...st.past, dataOf(st.project)],
        future: st.future.slice(1),
        selection: [],
        pending: null,
        revision: st.revision + 1,
        saveState: 'dirty',
      });
    },

    addComponent: (type, at, props) => {
      const def = getDef(type);
      const st = get();
      if (!def || !st.project) return null;
      const id = uid('c');
      const pv = pivotOf(def);
      const x = st.snapGrid ? snap(at.x - pv.x) : at.x - pv.x;
      const y = st.snapGrid ? snap(at.y - pv.y) : at.y - pv.y;
      const inst: ComponentInstance = {
        id,
        type,
        x,
        y,
        rot: 0,
        name: nextName(type, st.project.components),
        props: sanitizeProps(def, { ...defaultProps(def), ...(props ?? {}) }),
      };
      apply((d) => ({ ...d, components: def.isBreadboard ? [inst, ...d.components] : [...d.components, inst] }), true);
      set({ selection: [{ kind: 'comp', id }], propsOpen: false });
      return id;
    },

    rotateSelection: (dir) => {
      const ids = selectedIds('comp');
      if (!ids.size) return;
      apply((d) => {
        const sel = d.components.filter((c) => ids.has(c.id));
        if (sel.length === 1) {
          const c0 = sel[0];
          let rc: ComponentInstance = { ...c0, rot: nextRotation(c0.rot, dir) };
          // a part with legs is re-seated so its legs drop into the nearest breadboard holes again
          if (!getDef(c0.type)?.isBreadboard && worldPins(rc).some((p) => p.pin.mate === 'plug')) {
            const fit = socketFit(rc, new PinIndex(d.components.filter((c) => c.id !== c0.id)), 7);
            if (fit) rc = { ...rc, x: rc.x + fit.dx, y: rc.y + fit.dy, props: fit.props ? { ...rc.props, ...fit.props } : rc.props };
          }
          return { ...d, components: d.components.map((c) => (c.id === c0.id ? rc : c)) };
        }
        // rotate group around common centre (snapped to grid)
        let box: Rect | null = null;
        for (const c of sel) {
          const def = getDef(c.type);
          if (def) box = unionRect(box, instanceBounds(c, def));
        }
        if (!box) return d;
        const cx = snap(box.x + box.w / 2);
        const cy = snap(box.y + box.h / 2);
        const rotPt = (p: Point): Point => (dir === 1 ? { x: cx - (p.y - cy), y: cy + (p.x - cx) } : { x: cx + (p.y - cy), y: cy - (p.x - cx) });
        const components = d.components.map((c) => {
          if (!ids.has(c.id)) return c;
          const def = getDef(c.type);
          if (!def) return c;
          const pv = pivotOf(def);
          const centre = localToWorld(c, def, pv.x, pv.y);
          const nc = rotPt(centre);
          return { ...c, rot: nextRotation(c.rot, dir), x: nc.x - pv.x, y: nc.y - pv.y };
        });
        const wires = d.wires.map((w) => (ids.has(w.from.c) && ids.has(w.to.c) ? { ...w, points: w.points.map(rotPt) } : w));
        return { ...d, components, wires };
      }, true);
    },

    duplicateSelection: () => {
      const st = get();
      if (!st.project) return;
      const compIds = selectedIds('comp');
      const noteIds = selectedIds('note');
      const wireIds = selectedIds('wire');
      if (!compIds.size && !noteIds.size && !wireIds.size) return;
      const map = new Map<string, string>();
      const newSel: SelectionItem[] = [];
      const OFF = 30;
      apply((d) => {
        const comps: ComponentInstance[] = [];
        let all = [...d.components];
        for (const c of d.components) {
          if (!compIds.has(c.id)) continue;
          const id = uid('c');
          map.set(c.id, id);
          const nc = { ...c, id, x: c.x + OFF, y: c.y + OFF, props: { ...c.props }, name: nextName(c.type, all) };
          comps.push(nc);
          all = [...all, nc];
          newSel.push({ kind: 'comp', id });
        }
        const wires: Wire[] = [];
        for (const w of d.wires) {
          const both = map.has(w.from.c) && map.has(w.to.c);
          if (both) {
            const id = uid('w');
            wires.push({ ...w, id, from: { c: map.get(w.from.c) as string, p: w.from.p }, to: { c: map.get(w.to.c) as string, p: w.to.p }, points: w.points.map((p) => ({ x: p.x + OFF, y: p.y + OFF })) });
          } else if (wireIds.has(w.id) && !compIds.size) {
            // duplicating a lone wire: same endpoints, offset bends (parallel connection)
            const id = uid('w');
            wires.push({ ...w, id, points: w.points.map((p) => ({ x: p.x + OFF / 3, y: p.y + OFF / 3 })) });
            newSel.push({ kind: 'wire', id });
          }
        }
        const notes: Note[] = [];
        for (const n of d.notes) {
          if (!noteIds.has(n.id)) continue;
          const id = uid('n');
          notes.push({ ...n, id, x: n.x + OFF, y: n.y + OFF });
          newSel.push({ kind: 'note', id });
        }
        return { components: [...d.components, ...comps], wires: [...d.wires, ...wires], notes: [...d.notes, ...notes] };
      }, true);
      set({ selection: newSel });
    },

    deleteSelection: () => {
      const compIds = selectedIds('comp');
      const wireIds = selectedIds('wire');
      const noteIds = selectedIds('note');
      if (!compIds.size && !wireIds.size && !noteIds.size) return;
      apply(
        (d) => ({
          components: d.components.filter((c) => !compIds.has(c.id)),
          // wires attached to deleted components are removed with them
          wires: d.wires.filter((w) => !wireIds.has(w.id) && !compIds.has(w.from.c) && !compIds.has(w.to.c)),
          notes: d.notes.filter((n) => !noteIds.has(n.id)),
        }),
        true,
      );
      set({ selection: [] });
    },

    setComponentProps: (id, props) =>
      apply((d) => {
        const c = d.components.find((x) => x.id === id);
        const def = c && getDef(c.type);
        if (!c || !def) return d;
        const nextProps = sanitizeProps(def, { ...c.props, ...props });
        // drop wires whose pin no longer exists (e.g. variant change)
        const updated = { ...c, props: nextProps };
        const pins = new Set((typeof def.pins === 'function' ? def.pins(nextProps) : def.pins).map((p) => p.id));
        return {
          ...d,
          components: d.components.map((x) => (x.id === id ? updated : x)),
          wires: d.wires.filter((w) => !((w.from.c === id && !pins.has(w.from.p)) || (w.to.c === id && !pins.has(w.to.p)))),
        };
      }, true),
    setComponentName: (id, name) =>
      apply((d) => ({ ...d, components: d.components.map((c) => (c.id === id ? { ...c, name: name.replace(/[\u0000-\u001f]/g, '').slice(0, 40) } : c)) }), true),
    setComponentRotation: (id, rot) => apply((d) => ({ ...d, components: d.components.map((c) => (c.id === id ? { ...c, rot } : c)) }), true),

    startWire: (from) => set({ pending: { from, points: [] }, selection: [] }),
    addBend: (p) => {
      const pw = get().pending;
      if (pw) set({ pending: { ...pw, points: [...pw.points, p] } });
    },
    cancelWire: () => set({ pending: null }),
    finishWire: (to) => {
      const st = get();
      const pw = st.pending;
      if (!pw || !st.project) return null;
      if (pw.from.c === to.c && pw.from.p === to.p) {
        set({ pending: null });
        return null;
      }
      const data = dataOf(st.project);
      const dup = data.wires.some(
        (w) => (w.from.c === pw.from.c && w.from.p === pw.from.p && w.to.c === to.c && w.to.p === to.p) || (w.to.c === pw.from.c && w.to.p === pw.from.p && w.from.c === to.c && w.from.p === to.p),
      );
      if (dup) {
        set({ pending: null });
        return null;
      }
      const id = uid('w');
      const wire: Wire = {
        id,
        from: pw.from,
        to,
        points: pw.points,
        color: st.wireColor === 'auto' ? autoColor(data, pw.from, to) : st.wireColor,
        kind: st.wireKind,
        route: st.route,
      };
      apply((d) => ({ ...d, wires: [...d.wires, wire] }), true);
      set({ pending: null, selection: [{ kind: 'wire', id }] });
      return id;
    },
    updateWire: (id, patch) => apply((d) => ({ ...d, wires: d.wires.map((w) => (w.id === id ? { ...w, ...patch } : w)) }), true),

    addNote: (at) => {
      const id = uid('n');
      apply((d) => ({ ...d, notes: [...d.notes, { id, x: snap(at.x), y: snap(at.y), w: 160, text: '' }] }), true);
      set({ selection: [{ kind: 'note', id }] });
      return id;
    },
    updateNote: (id, patch) =>
      apply(
        (d) => ({
          ...d,
          notes: d.notes.map((n) => (n.id === id ? { ...n, ...patch, text: (patch.text ?? n.text).slice(0, 2000) } : n)),
        }),
        true,
      ),
  };
});

export const editorData = (): CircuitData | null => {
  const p = useEditor.getState().project;
  return p ? dataOf(p) : null;
};

/**
 * Subscribe to the whole editor store except some fast-changing keys (e.g. the view while panning),
 * so toolbars and panels do not re-render on every pointer move.
 */
export function useEditorExcept(...ignore: (keyof EditorState)[]): EditorState {
  const [, force] = useReducer((x: number) => x + 1, 0);
  useLayoutEffect(
    () =>
      useEditor.subscribe((s, prev) => {
        for (const k in s) {
          const key = k as keyof EditorState;
          if (!ignore.includes(key) && s[key] !== prev[key]) {
            force();
            return;
          }
        }
      }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  return useEditor.getState();
}
