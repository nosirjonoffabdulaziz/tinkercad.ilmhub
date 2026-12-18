import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type DragEvent as RDragEvent, type MouseEvent as RMouseEvent, type PointerEvent as RPointerEvent } from 'react';
import type { CircuitData, ComponentInstance, Point, SelectionItem, WorldPin } from '../types';
import { useEditor } from '../stores/editorStore';
import { getDef, LIBRARY } from '../library/registry';
import { PinIndex } from '../wiring/pinIndex';
import { buildNetlist, netMembers, pointsToRoundedPath, worldPins, findWorldPin } from '../wiring/netlist';
import { WIRE_DARK, WIRE_HEX } from '../wiring/colors';
import { pivotOf } from '../utils/geometry';
import { panelDrag } from '../library/ComponentPanel';
import { QuickInspector } from './QuickInspector';
import { instanceBounds, normRect, rectsIntersect, snap, distToSegment } from '../utils/geometry';
import { noteHeight } from '../utils/exporters';
import { canvasSize, clampZoom, fitToScreen, revealComponent, screenToWorld } from './viewport';
import { ComponentsLayer, NotesLayer, WiresLayer, selectionSets } from './layers';
import { PinTooltip } from './PinTooltip';
import { useT } from '../i18n';

/** The fields of a pointer event the canvas needs (moves are coalesced to one per frame). */
type PEv = { clientX: number; clientY: number; pointerId: number; pointerType: string };

type Mode =
  | { kind: 'none' }
  | { kind: 'pan'; sx: number; sy: number; vx: number; vy: number }
  | { kind: 'pinpress'; pin: WorldPin; sx: number; sy: number; pointerType: string }
  | { kind: 'drag'; start: Point; sx: number; sy: number; comps: Map<string, Point>; notes: Map<string, Point>; wires: Map<string, Point[]>; moved: boolean; magnet: { id: string; idx: PinIndex } | null }
  | { kind: 'marquee'; start: Point; sx: number; sy: number; additive: boolean }
  | { kind: 'empty'; sx: number; sy: number; world: Point; pointerType: string; vx: number; vy: number; panning: boolean }
  | { kind: 'bend'; wire: string; idx: number; moved: boolean }
  | { kind: 'pinch'; d0: number; mid0: Point; view0: { x: number; y: number; zoom: number } };

/**
 * Pull a part so its plug pins (legs, header pins) drop exactly into nearby sockets (breadboard holes,
 * female headers). Returns the correction and the sockets that receive a pin.
 */
function socketSnap(inst: ComponentInstance, idx: PinIndex, r: number): { dx: number; dy: number; keys: string[] } | null {
  const plugs = worldPins(inst).filter((p) => p.pin.mate === 'plug');
  if (!plugs.length) return null;
  const notSocket = (q: WorldPin) => q.pin.mate !== 'socket';
  let best: { dx: number; dy: number; d: number } | null = null;
  for (const wp of plugs) {
    const s = idx.nearest(wp.x, wp.y, r, notSocket);
    if (s) {
      const d = Math.hypot(s.x - wp.x, s.y - wp.y);
      if (!best || d < best.d) best = { dx: s.x - wp.x, dy: s.y - wp.y, d };
    }
  }
  if (!best) return null;
  const keys: string[] = [];
  for (const wp of plugs) {
    const s = idx.nearest(wp.x + best.dx, wp.y + best.dy, 0.8, notSocket);
    if (s) keys.push(s.key);
  }
  return { dx: best.dx, dy: best.dy, keys };
}

const isTypingTarget = (el: EventTarget | null) => {
  const e = el as HTMLElement | null;
  return !!e && (e.tagName === 'INPUT' || e.tagName === 'TEXTAREA' || e.tagName === 'SELECT' || e.isContentEditable);
};

export function Canvas() {
  const t = useT();
  const project = useEditor((s) => s.project);
  const selection = useEditor((s) => s.selection);
  const tool = useEditor((s) => s.tool);
  const view = useEditor((s) => s.view);
  const pending = useEditor((s) => s.pending);
  const showGrid = useEditor((s) => s.showGrid);

  const wrapRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef<Mode>({ kind: 'none' });
  const pointers = useRef(new Map<number, Point>());
  const spaceHeld = useRef(false);
  const [hover, setHover] = useState<WorldPin | null>(null);
  const [pinnedTip, setPinnedTip] = useState<WorldPin | null>(null);
  const [cursor, setCursor] = useState<Point | null>(null);
  const [marquee, setMarquee] = useState<{ a: Point; b: Point } | null>(null);
  /** Breadboard holes that will receive the legs of the part being dragged / dropped. */
  const [dropHoles, setDropHolesState] = useState<string[] | null>(null);
  const dropKey = useRef('');
  const setDropHoles = (k: string[] | null) => {
    const key = k ? k.join('|') : '';
    if (key === dropKey.current) return;
    dropKey.current = key;
    setDropHolesState(k && k.length ? k : null);
  };
  const [dragging, setDragging] = useState(false);

  const components = project?.components ?? EMPTY_C;
  const wires = project?.wires ?? EMPTY_W;
  const notes = project?.notes ?? EMPTY_N;
  const data: CircuitData = useMemo(() => ({ components, wires, notes }), [components, wires, notes]);
  // The pin index is rebuilt lazily (only when a pin lookup happens), not on every drag frame.
  const pinIndexRef = useRef<{ comps: ComponentInstance[]; idx: PinIndex } | null>(null);
  const getPinIndex = useCallback(() => {
    const comps = useEditor.getState().project?.components ?? EMPTY_C;
    if (pinIndexRef.current?.comps !== comps) pinIndexRef.current = { comps, idx: new PinIndex(comps) };
    return pinIndexRef.current.idx;
  }, []);
  // Net highlighting / junctions may lag a frame behind while dragging; this keeps dragging smooth.
  const deferredData = useDeferredValue(data);
  const netlist = useMemo(() => buildNetlist(deferredData), [deferredData]);
  const sel = useMemo(() => selectionSets(selection), [selection]);

  /* -------------------------------------------------- sizing */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      canvasSize.w = el.clientWidth;
      canvasSize.h = el.clientHeight;
    });
    ro.observe(el);
    canvasSize.w = el.clientWidth;
    canvasSize.h = el.clientHeight;
    return () => ro.disconnect();
  }, []);

  /* -------------------------------------------------- helpers */
  const localPoint = useCallback((e: { clientX: number; clientY: number }): Point => {
    const r = wrapRef.current?.getBoundingClientRect();
    return { x: e.clientX - (r?.left ?? 0), y: e.clientY - (r?.top ?? 0) };
  }, []);

  const toWorld = useCallback((e: { clientX: number; clientY: number }) => {
    const p = localPoint(e);
    return screenToWorld(useEditor.getState().view, p.x, p.y);
  }, [localPoint]);

  /** True when a socket pin (hole) holds a plug pin of component `compId` (then the hole is "its" pin). */
  const isPlugOf = (p: WorldPin, compId: string) => {
    if (p.pin.mate !== 'socket') return false;
    const inst = useEditor.getState().project?.components.find((c) => c.id === compId);
    return !!inst && worldPins(inst).some((q) => Math.abs(q.x - p.x) < 0.5 && Math.abs(q.y - p.y) < 0.5);
  };

  /** While drawing a wire: snap the free end level with / under the last point and report guide lines. */
  const alignToLast = (w: Point): { p: Point; gx: number | null; gy: number | null } => {
    const st = useEditor.getState();
    const pd = st.pending;
    if (!pd || !st.project) return { p: w, gx: null, gy: null };
    const last = pd.points.length ? pd.points[pd.points.length - 1] : findWorldPin(st.project, pd.from.c, pd.from.p);
    if (!last) return { p: w, gx: null, gy: null };
    const tol = 6 / st.view.zoom;
    const p = { ...w };
    let gx: number | null = null;
    let gy: number | null = null;
    if (Math.abs(w.x - last.x) < tol) p.x = gx = last.x;
    if (Math.abs(w.y - last.y) < tol) p.y = gy = last.y;
    return { p, gx, gy };
  };

  const pinAt = useCallback(
    (w: Point, pointerType: string) => {
      const z = useEditor.getState().view.zoom;
      const touch = pointerType !== 'mouse';
      const r = touch ? Math.min(7, Math.max(4, 16 / z)) : Math.min(6, Math.max(2.5, 8 / z));
      return getPinIndex().nearest(w.x, w.y, r);
    },
    [getPinIndex],
  );

  /* -------------------------------------------------- wheel zoom (non-passive) */
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const st = useEditor.getState();
      const p = localPoint(e);
      if (e.shiftKey && !e.ctrlKey) {
        st.setView({ x: st.view.x - e.deltaY, y: st.view.y - e.deltaX });
        return;
      }
      const factor = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016));
      const zoom = clampZoom(st.view.zoom * factor);
      const k = zoom / st.view.zoom;
      st.setView({ zoom, x: p.x - (p.x - st.view.x) * k, y: p.y - (p.y - st.view.y) * k });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [localPoint]);

  /* -------------------------------------------------- space-to-pan */
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTypingTarget(e.target)) {
        spaceHeld.current = true;
        e.preventDefault();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === 'Space') spaceHeld.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  /* -------------------------------------------------- drag start helper */
  const startDrag = (start: Point, sx: number, sy: number) => {
    const st = useEditor.getState();
    if (!st.project) return;
    const s = selectionSets(st.selection);
    const comps = new Map<string, Point>();
    for (const c of st.project.components) if (s.comps.has(c.id)) comps.set(c.id, { x: c.x, y: c.y });
    // moving a breadboard carries the parts plugged into it (like lifting a real breadboard)
    const boards = new Set([...comps.keys()].filter((id) => getDef(st.project!.components.find((c) => c.id === id)?.type ?? '')?.isBreadboard));
    if (boards.size) {
      const nl = buildNetlist(st.project);
      for (const m of nl.matings) {
        if (!boards.has(m.socket.split(':')[0])) continue;
        const cid = m.plug.split(':')[0];
        const inst = st.project.components.find((c) => c.id === cid);
        if (inst && !comps.has(cid)) comps.set(cid, { x: inst.x, y: inst.y });
      }
    }
    const notesM = new Map<string, Point>();
    for (const n of st.project.notes) if (s.notes.has(n.id)) notesM.set(n.id, { x: n.x, y: n.y });
    const wiresM = new Map<string, Point[]>();
    for (const w of st.project.wires) if (comps.has(w.from.c) && comps.has(w.to.c)) wiresM.set(w.id, w.points.map((p) => ({ ...p })));
    let magnet: { id: string; idx: PinIndex } | null = null;
    if (comps.size === 1 && !notesM.size) {
      const id = [...comps.keys()][0];
      const inst = st.project.components.find((c) => c.id === id);
      if (inst && worldPins(inst).some((p) => p.pin.mate === 'plug')) magnet = { id, idx: new PinIndex(st.project.components.filter((c) => c.id !== id)) };
    }
    modeRef.current = { kind: 'drag', start, sx, sy, comps, notes: notesM, wires: wiresM, moved: false, magnet };
  };

  const selectItem = (item: SelectionItem, additive: boolean) => {
    const st = useEditor.getState();
    const already = st.selection.some((x) => x.kind === item.kind && x.id === item.id);
    if (additive) st.toggleSelect(item);
    else if (!already) st.setSelection([item]);
  };

  /* -------------------------------------------------- pointer handlers */
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    if (isTypingTarget(document.activeElement)) (document.activeElement as HTMLElement).blur();
    wrapRef.current?.setPointerCapture?.(e.pointerId);
    const lp = localPoint(e);
    pointers.current.set(e.pointerId, lp);
    const st = useEditor.getState();
    if (pointers.current.size === 2) {
      // second finger: switch to pinch, abort any drag transaction
      const cur = modeRef.current;
      if (cur.kind === 'drag' && cur.moved) st.endTx(true);
      const [p1, p2] = [...pointers.current.values()];
      modeRef.current = { kind: 'pinch', d0: Math.hypot(p1.x - p2.x, p1.y - p2.y), mid0: { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }, view0: { ...st.view } };
      return;
    }
    if (pointers.current.size > 2) return;
    setPinnedTip(null);
    const w = screenToWorld(st.view, lp.x, lp.y);
    if (tool === 'pan' || spaceHeld.current || e.button === 1 || e.button === 2) {
      modeRef.current = { kind: 'pan', sx: lp.x, sy: lp.y, vx: st.view.x, vy: st.view.y };
      return;
    }
    const hitEl = (e.target as Element).closest?.('[data-hit]') as SVGElement | null;
    const hit = hitEl?.dataset.hit;
    const hitId = hitEl?.dataset.id ?? '';
    if (hit === 'bend') {
      st.beginTx();
      modeRef.current = { kind: 'bend', wire: hitId, idx: Number(hitEl?.dataset.idx ?? 0), moved: false };
      return;
    }
    // a pin under another part (e.g. breadboard holes under an LED body) does not count
    const rawPin = hit !== 'note' ? pinAt(w, e.pointerType) : null;
    const pin = rawPin && (hit !== 'comp' || rawPin.comp === hitId || isPlugOf(rawPin, hitId)) ? rawPin : null;
    if (pin) {
      modeRef.current = { kind: 'pinpress', pin, sx: lp.x, sy: lp.y, pointerType: e.pointerType };
      return;
    }
    if (hit === 'comp' || hit === 'note') {
      if (st.pending) {
        modeRef.current = { kind: 'empty', sx: lp.x, sy: lp.y, world: w, pointerType: e.pointerType, vx: st.view.x, vy: st.view.y, panning: false };
        return;
      }
      selectItem({ kind: hit, id: hitId }, e.shiftKey || e.ctrlKey || e.metaKey);
      startDrag(w, lp.x, lp.y);
      return;
    }
    if (hit === 'wire' && !st.pending) {
      selectItem({ kind: 'wire', id: hitId }, e.shiftKey || e.ctrlKey || e.metaKey);
      modeRef.current = { kind: 'none' };
      return;
    }
    // empty canvas: drag moves the view; Shift + drag draws a selection box
    if (e.pointerType === 'mouse' && !st.pending && e.shiftKey) {
      modeRef.current = { kind: 'marquee', start: w, sx: lp.x, sy: lp.y, additive: e.shiftKey };
      return;
    }
    modeRef.current = { kind: 'empty', sx: lp.x, sy: lp.y, world: w, pointerType: e.pointerType, vx: st.view.x, vy: st.view.y, panning: false };
  };

  /* Pointer moves arrive up to 1000×/s with gaming / high-rate mice: handle at most one per frame. */
  const moveQueue = useRef(new Map<number, PEv>());
  const moveRaf = useRef(0);
  const flushMoves = () => {
    if (moveRaf.current) cancelAnimationFrame(moveRaf.current);
    moveRaf.current = 0;
    const evs = [...moveQueue.current.values()];
    moveQueue.current.clear();
    for (const ev of evs) handleMove(ev);
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    moveQueue.current.set(e.pointerId, { clientX: e.clientX, clientY: e.clientY, pointerId: e.pointerId, pointerType: e.pointerType });
    if (!moveRaf.current) moveRaf.current = requestAnimationFrame(flushMoves);
  };
  useEffect(() => () => cancelAnimationFrame(moveRaf.current), []);

  const handleMove = (e: PEv) => {
    const lp = localPoint(e);
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, lp);
    const st = useEditor.getState();
    const m = modeRef.current;
    const w = screenToWorld(st.view, lp.x, lp.y);

    if (m.kind === 'pinch') {
      const pts = [...pointers.current.values()];
      if (pts.length < 2) return;
      const [p1, p2] = pts;
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      const mid = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const zoom = clampZoom(m.view0.zoom * (d / Math.max(1, m.d0)));
      const wx = (m.mid0.x - m.view0.x) / m.view0.zoom;
      const wy = (m.mid0.y - m.view0.y) / m.view0.zoom;
      st.setView({ zoom, x: mid.x - wx * zoom, y: mid.y - wy * zoom });
      return;
    }
    if (m.kind === 'pan') {
      st.setView({ x: m.vx + lp.x - m.sx, y: m.vy + lp.y - m.sy });
      return;
    }
    if (m.kind === 'empty') {
      const dist = Math.hypot(lp.x - m.sx, lp.y - m.sy);
      if (m.panning || dist > (m.pointerType === 'mouse' ? 3 : 6)) {
        m.panning = true;
        st.setView({ x: m.vx + lp.x - m.sx, y: m.vy + lp.y - m.sy });
      }
      if (st.pending) setCursor(w);
      return;
    }
    if (m.kind === 'pinpress') {
      if (Math.hypot(lp.x - m.sx, lp.y - m.sy) > (m.pointerType === 'mouse' ? 4 : 9)) {
        // dragging from a pin moves its component
        if (st.pending) {
          modeRef.current = { kind: 'empty', sx: m.sx, sy: m.sy, world: w, pointerType: m.pointerType, vx: st.view.x, vy: st.view.y, panning: true };
          return;
        }
        selectItem({ kind: 'comp', id: m.pin.comp }, false);
        startDrag(screenToWorld(st.view, m.sx, m.sy), m.sx, m.sy);
      }
      return;
    }
    if (m.kind === 'drag') {
      if (!m.moved) {
        if (Math.hypot(lp.x - m.sx, lp.y - m.sy) < 3) return;
        m.moved = true;
        st.beginTx();
        setDragging(true);
      }
      let dx = w.x - m.start.x;
      let dy = w.y - m.start.y;
      if (st.snapGrid) {
        dx = snap(dx);
        dy = snap(dy);
      }
      // legs snap into breadboard holes while dragging (magnet), with the target holes highlighted
      if (m.magnet) {
        const o = m.comps.get(m.magnet.id);
        const cur = st.project?.components.find((c) => c.id === m.magnet!.id);
        if (o && cur) {
          const res = socketSnap({ ...cur, x: o.x + dx, y: o.y + dy }, m.magnet.idx, 7);
          if (res) {
            dx += res.dx;
            dy += res.dy;
          }
          setDropHoles(res?.keys ?? null);
        }
      }
      st.live((d) => ({
        components: d.components.map((c) => {
          const o = m.comps.get(c.id);
          return o && (c.x !== o.x + dx || c.y !== o.y + dy) ? { ...c, x: o.x + dx, y: o.y + dy } : c;
        }),
        notes: d.notes.map((n) => {
          const o = m.notes.get(n.id);
          return o ? { ...n, x: o.x + dx, y: o.y + dy } : n;
        }),
        wires: d.wires.map((wi) => {
          const o = m.wires.get(wi.id);
          return o ? { ...wi, points: o.map((p) => ({ x: p.x + dx, y: p.y + dy })) } : wi;
        }),
      }));
      return;
    }
    if (m.kind === 'bend') {
      m.moved = true;
      const p = st.snapGrid ? { x: snap(w.x, 5), y: snap(w.y, 5) } : w;
      st.live((d) => ({ ...d, wires: d.wires.map((wi) => (wi.id === m.wire ? { ...wi, points: wi.points.map((q, i) => (i === m.idx ? p : q)) } : wi)) }));
      return;
    }
    if (m.kind === 'marquee') {
      if (Math.hypot(lp.x - m.sx, lp.y - m.sy) > 3) setMarquee({ a: m.start, b: w });
      return;
    }
    // idle hover
    if (e.pointerType === 'mouse') {
      let pin = pinAt(w, 'mouse');
      if (pin) {
        const under = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-hit]') as SVGElement | null;
        const id = under?.dataset.hit === 'comp' ? under.dataset.id : undefined;
        if (id && pin.comp !== id && !isPlugOf(pin, id)) pin = null;
      }
      setHover((h) => (h?.key === pin?.key ? h : pin));
    }
    if (st.pending) setCursor(w);
  };

  const finishPointer = (e: RPointerEvent<HTMLDivElement>, cancelled = false) => {
    if (moveQueue.current.size) flushMoves();
    pointers.current.delete(e.pointerId);
    const st = useEditor.getState();
    const m = modeRef.current;
    const lp = localPoint(e);
    if (m.kind === 'pinch') {
      if (pointers.current.size === 0) modeRef.current = { kind: 'none' };
      return;
    }
    modeRef.current = { kind: 'none' };
    if (cancelled) {
      setDragging(false);
      setDropHoles(null);
      if (m.kind === 'drag' && m.moved) st.endTx(true);
      if (m.kind === 'bend') st.endTx(m.moved);
      setMarquee(null);
      return;
    }
    if (m.kind === 'pinpress') {
      const pin = m.pin;
      if (m.pointerType !== 'mouse') setPinnedTip(pin);
      if (st.pending) {
        if (st.pending.from.c === pin.comp && st.pending.from.p === pin.pin.id) st.cancelWire();
        else st.finishWire({ c: pin.comp, p: pin.pin.id });
      } else {
        st.startWire({ c: pin.comp, p: pin.pin.id });
        setCursor(screenToWorld(st.view, lp.x, lp.y));
      }
      return;
    }
    if (m.kind === 'drag') {
      if (m.moved) {
        if (!m.magnet && !st.snapGrid && m.comps.size === 1) snapToSockets([...m.comps.keys()][0]);
        st.endTx(true);
      }
      setDragging(false);
      setDropHoles(null);
      return;
    }
    if (m.kind === 'bend') {
      st.endTx(m.moved);
      return;
    }
    if (m.kind === 'marquee') {
      setMarquee(null);
      const w = screenToWorld(st.view, lp.x, lp.y);
      if (Math.hypot(lp.x - m.sx, lp.y - m.sy) <= 3) {
        if (!m.additive) st.setSelection([]);
        return;
      }
      const r = normRect(m.start, w);
      const items: SelectionItem[] = [];
      const p = st.project;
      if (!p) return;
      for (const c of p.components) {
        const def = getDef(c.type);
        if (def && !def.isBreadboard && rectsIntersect(r, instanceBounds(c, def))) items.push({ kind: 'comp', id: c.id });
      }
      // breadboards only when fully enclosed (they are big)
      for (const c of p.components) {
        const def = getDef(c.type);
        if (def?.isBreadboard) {
          const b = instanceBounds(c, def);
          if (b.x >= r.x && b.y >= r.y && b.x + b.w <= r.x + r.w && b.y + b.h <= r.y + r.h) items.push({ kind: 'comp', id: c.id });
        }
      }
      for (const n of p.notes) if (rectsIntersect(r, { x: n.x, y: n.y, w: n.w, h: noteHeight(n.text, n.w) })) items.push({ kind: 'note', id: n.id });
      st.setSelection(m.additive ? [...st.selection, ...items] : items);
      return;
    }
    if (m.kind === 'empty') {
      if (m.panning) return;
      if (st.pending) {
        const w = screenToWorld(st.view, lp.x, lp.y);
        st.addBend(alignToLast(st.snapGrid ? { x: snap(w.x, 5), y: snap(w.y, 5) } : w).p);
      } else st.setSelection([]);
    }
  };

  /** Snap a freely positioned component so its plug pins sit exactly in nearby sockets. */
  const snapToSockets = (compId: string) => {
    const st = useEditor.getState();
    const p = st.project;
    if (!p) return;
    const comp = p.components.find((c) => c.id === compId);
    if (!comp) return;
    const idx = new PinIndex(p.components.filter((c) => c.id !== compId));
    let best: { dx: number; dy: number; d: number } | null = null;
    for (const wp of worldPins(comp)) {
      if (wp.pin.mate !== 'plug') continue;
      const s = idx.nearest(wp.x, wp.y, 6, (q) => q.pin.mate !== 'socket');
      if (s) {
        const d = Math.hypot(s.x - wp.x, s.y - wp.y);
        if (!best || d < best.d) best = { dx: s.x - wp.x, dy: s.y - wp.y, d };
      }
    }
    if (best && best.d > 0.01) st.live((d) => ({ ...d, components: d.components.map((c) => (c.id === compId ? { ...c, x: c.x + best!.dx, y: c.y + best!.dy } : c)) }));
  };

  const onDoubleClick = (e: RMouseEvent) => {
    const st = useEditor.getState();
    // with pointer capture the event target is the canvas itself, so look up what is under the cursor
    const under = document.elementFromPoint(e.clientX, e.clientY) ?? (e.target as Element);
    const hitEl = under.closest?.('[data-hit]') as SVGElement | null;
    const w = toWorld(e);
    if (hitEl?.dataset.hit === 'comp') {
      st.setSelection([{ kind: 'comp', id: hitEl.dataset.id as string }]);
      st.setPropsOpen(true);
      st.setSidebar(true);
      return;
    }
    if (hitEl?.dataset.hit === 'bend') {
      const id = hitEl.dataset.id as string;
      const idx = Number(hitEl.dataset.idx);
      const wire = st.project?.wires.find((x) => x.id === id);
      if (wire) st.updateWire(id, { points: wire.points.filter((_, i) => i !== idx) });
      return;
    }
    if (hitEl?.dataset.hit === 'wire' && st.project) {
      const id = hitEl.dataset.id as string;
      const wire = st.project.wires.find((x) => x.id === id);
      if (!wire) return;
      const a = findWorldPin(st.project, wire.from.c, wire.from.p);
      const b = findWorldPin(st.project, wire.to.c, wire.to.p);
      if (!a || !b) return;
      const pts = [a, ...wire.points, b];
      let bestI = 0;
      let bestD = Infinity;
      for (let i = 0; i < pts.length - 1; i++) {
        const d = distToSegment(w, pts[i], pts[i + 1]);
        if (d < bestD) {
          bestD = d;
          bestI = i;
        }
      }
      const np = st.snapGrid ? { x: snap(w.x, 5), y: snap(w.y, 5) } : w;
      const points = [...wire.points];
      points.splice(bestI, 0, np);
      st.updateWire(id, { points });
      st.setSelection([{ kind: 'wire', id }]);
    }
  };

  /* -------------------------------------------------- drag & drop from the component panel */
  /** Where a part dragged from the panel would land (its legs pulled into nearby holes). */
  const dropTarget = (type: string, w: Point) => {
    const st = useEditor.getState();
    const def = getDef(type);
    if (!def || !st.project) return null;
    const pv = pivotOf(def);
    const x = st.snapGrid ? snap(w.x - pv.x) : w.x - pv.x;
    const y = st.snapGrid ? snap(w.y - pv.y) : w.y - pv.y;
    const res = socketSnap({ id: '__drop', type, x, y, rot: 0, name: '', props: {} }, getPinIndex(), 7);
    return { at: { x: x + (res?.dx ?? 0) + pv.x, y: y + (res?.dy ?? 0) + pv.y }, keys: res?.keys ?? null };
  };
  const onDragOver = (e: RDragEvent) => {
    if (e.dataTransfer.types.includes('text/x-ilmhub-entry')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      const entry = panelDrag.entry;
      if (entry?.type) setDropHoles(dropTarget(entry.type, toWorld(e))?.keys ?? null);
    }
  };
  const onDragLeave = () => setDropHoles(null);
  const onDrop = (e: RDragEvent) => {
    const id = e.dataTransfer.getData('text/x-ilmhub-entry');
    const entry = LIBRARY.find((x) => x.id === id);
    if (!entry) return;
    e.preventDefault();
    const st = useEditor.getState();
    if (entry.wireKind) {
      st.setWireKind(entry.wireKind);
      st.setTool('wire');
      return;
    }
    setDropHoles(null);
    panelDrag.entry = null;
    if (entry.type) {
      const target = dropTarget(entry.type, toWorld(e));
      revealComponent(st.addComponent(entry.type, target?.at ?? toWorld(e), entry.props));
    }
  };

  /* -------------------------------------------------- escape cancels transient state */
  useEffect(() => {
    if (!pending) setCursor(null);
  }, [pending]);

  /* -------------------------------------------------- overlays */
  const highlightKeys = useMemo(() => {
    const p = hover ?? pinnedTip;
    if (!p) return [] as string[];
    return netMembers(netlist, p.key);
  }, [hover, pinnedTip, netlist]);

  const highlightPts = useMemo(() => {
    const out: { x: number; y: number; key: string }[] = [];
    if (highlightKeys.length > 1) {
      const set = new Set(highlightKeys);
      for (const c of components) for (const wp of worldPins(c)) if (set.has(wp.key)) out.push({ x: wp.x, y: wp.y, key: wp.key });
    }
    return out;
  }, [highlightKeys, components]);

  const showAllPins = tool === 'wire' || !!pending;
  const pinMarkers = useMemo(() => {
    if (!showAllPins) return [] as WorldPin[];
    const out: WorldPin[] = [];
    for (const c of components) {
      const def = getDef(c.type);
      if (!def || def.isBreadboard) continue;
      out.push(...worldPins(c));
    }
    return out;
  }, [showAllPins, components]);

  const junctions = useMemo(() => {
    const mated = new Set(netlist.matings.flatMap((m) => [m.plug, m.socket]));
    const out: Point[] = [];
    for (const [key, count] of netlist.wireCount) {
      if (count >= 2 || (count >= 1 && mated.has(key))) {
        const [c, p] = key.split(':');
        const wp = findWorldPin(deferredData, c, p);
        if (wp) out.push(wp);
      }
    }
    return out;
  }, [netlist, deferredData]);

  const pendingStart = pending ? findWorldPin(data, pending.from.c, pending.from.p) : null;
  const align = pending && cursor && !hover ? alignToLast(cursor) : null;
  const pendingEnd = hover && pending ? { x: hover.x, y: hover.y } : align?.p ?? null;
  const pendingPath = pendingStart ? pointsToRoundedPath([pendingStart, ...(pending?.points ?? []), ...(pendingEnd ? [pendingEnd] : [])]) : '';
  const wireColor = useEditor((s) => s.wireColor);
  const previewColor = wireColor === 'auto' ? 'green' : wireColor;

  /** Holes that will receive legs, plus the other holes of the same 5-hole strip (Tinkercad-style). */
  const holePts = useMemo(() => {
    if (!dropHoles) return null;
    const byKey = new Map<string, WorldPin>();
    for (const c of components) if (getDef(c.type)?.isBreadboard) for (const wp of worldPins(c)) byKey.set(wp.key, wp);
    const main: WorldPin[] = [];
    const mates: WorldPin[] = [];
    const seen = new Set<string>();
    for (const k of dropHoles) {
      const p = byKey.get(k);
      if (!p) continue;
      main.push(p);
      seen.add(k);
    }
    for (const k of dropHoles)
      for (const m of netMembers(netlist, k)) {
        if (seen.has(m)) continue;
        seen.add(m);
        const p = byKey.get(m);
        if (p) mates.push(p);
      }
    return { main, mates };
  }, [dropHoles, components, netlist]);

  const gridStep = view.zoom * 10 < 7 ? 50 : 10;
  const gs = gridStep * view.zoom;
  const tipPin = hover ?? pinnedTip;

  return (
    <div
      ref={wrapRef}
      data-testid="canvas"
      className="relative h-full w-full touch-none select-none overflow-hidden bg-canvas outline-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finishPointer(e)}
      onPointerCancel={(e) => finishPointer(e, true)}
      onPointerLeave={() => {
        moveQueue.current.clear();
        setHover(null);
      }}
      onDoubleClick={onDoubleClick}
      onContextMenu={(e) => e.preventDefault()}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      tabIndex={0}
      aria-label="Circuit canvas"
      role="application"
    >
      <svg className="canvas-svg absolute inset-0 h-full w-full" xmlns="http://www.w3.org/2000/svg">
        {showGrid && (
          <>
            <defs>
              <pattern id="ih-grid" width={gs} height={gs} patternUnits="userSpaceOnUse" x={view.x % gs} y={view.y % gs}>
                <circle cx={0.75} cy={0.75} r={view.zoom > 2.5 ? 1.1 : 0.85} fill="var(--grid)" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#ih-grid)" />
          </>
        )}
        <g transform={`translate(${view.x} ${view.y}) scale(${view.zoom})`}>
          <ComponentsLayer components={components} selected={sel.comps} />
          <WiresLayer data={data} selected={sel.wires} />
          <NotesLayer notes={notes} selected={sel.notes} />
          <g pointerEvents="none">
            {junctions.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r={3.1} fill="#0f172a" stroke="#fff" strokeWidth={0.9} />
            ))}
            {pinMarkers.map((p) => (
              <rect key={p.key} x={p.x - 2.6} y={p.y - 2.6} width={5.2} height={5.2} rx={1} fill="rgba(255,196,0,.25)" stroke="#d99a00" strokeWidth={0.8} />
            ))}
            {highlightPts.map((p) => (
              <rect key={p.key} x={p.x - 3} y={p.y - 3} width={6} height={6} rx={1.2} fill="rgba(34,197,94,.35)" stroke="#16a34a" strokeWidth={1.1} />
            ))}
            {tipPin && <rect x={tipPin.x - 3.2} y={tipPin.y - 3.2} width={6.4} height={6.4} fill="#e5262b" stroke="#fff" strokeWidth={0.9} />}
            {align?.gx != null && <line x1={align.gx} y1={-1e5} x2={align.gx} y2={1e5} stroke="#4aa3f0" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
            {align?.gy != null && <line x1={-1e5} y1={align.gy} x2={1e5} y2={align.gy} stroke="#4aa3f0" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
            {pendingPath && (
              <>
                <path d={pendingPath} fill="none" stroke={WIRE_DARK[previewColor]} strokeWidth={3.9} strokeLinecap="round" strokeLinejoin="round" />
                <path d={pendingPath} fill="none" stroke={WIRE_HEX[previewColor]} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
              </>
            )}
            {pendingEnd && !hover && (
              <g stroke="#f5b400" strokeWidth={1.3} strokeLinecap="round" vectorEffect="non-scaling-stroke">
                <path d={`M${pendingEnd.x - 5} ${pendingEnd.y}H${pendingEnd.x - 2}M${pendingEnd.x + 2} ${pendingEnd.y}H${pendingEnd.x + 5}M${pendingEnd.x} ${pendingEnd.y - 5}V${pendingEnd.y - 2}M${pendingEnd.x} ${pendingEnd.y + 2}V${pendingEnd.y + 5}`} />
              </g>
            )}
            {holePts?.mates.map((p) => (
              <circle key={p.key} cx={p.x} cy={p.y} r={3.1} fill="rgba(34,197,94,.12)" stroke="#22c55e" strokeWidth={1.1} />
            ))}
            {holePts?.main.map((p) => (
              <circle key={p.key} cx={p.x} cy={p.y} r={3.4} fill="rgba(34,197,94,.3)" stroke="#16a34a" strokeWidth={1.6} />
            ))}
            {marquee && (() => {
              const r = normRect(marquee.a, marquee.b);
              return <rect x={r.x} y={r.y} width={r.w} height={r.h} fill="rgba(6,69,200,.08)" stroke="#0645C8" strokeWidth={1} strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />;
            })()}
          </g>
        </g>
      </svg>

      {tipPin && <PinTooltip pin={tipPin} view={view} />}

      <button
        type="button"
        onPointerDown={(e) => e.stopPropagation()}
        onClick={fitToScreen}
        data-tip={t('tool.fit')}
        data-tip-side="bottom"
        aria-label={t('tool.fit')}
        className="absolute left-3 top-3 z-10 inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-panel/90 text-muted shadow-sm backdrop-blur transition-colors hover:bg-hover hover:text-fg"
        data-testid="canvas-fit"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
        </svg>
      </button>
      {!dragging && !pending && <QuickInspector />}

      {pending && (
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-[#2b3445]/85 px-3 py-1 text-[11px] font-medium text-white shadow-sm" data-testid="wire-banner">
          {t('wire.drawing')}
        </div>
      )}
      {!components.length && !notes.length && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-8">
          <p className="max-w-sm rounded-2xl border border-dashed border-line bg-panel/80 px-5 py-4 text-center text-sm text-muted backdrop-blur">{t('editor.empty')}</p>
        </div>
      )}
    </div>
  );
}

const EMPTY_C: ComponentInstance[] = [];
const EMPTY_W: CircuitData['wires'] = [];
const EMPTY_N: CircuitData['notes'] = [];
