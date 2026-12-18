import type { CircuitData, ComponentInstance, PinDef } from '../types';
import { getDef } from '../library/registry';
import { resolveInternalNets, resolvePins } from '../utils/geometry';
import { buildNetlist, pinKey, type Netlist } from '../wiring/netlist';

export type Level = 'error' | 'warning' | 'info';

export interface Finding {
  level: Level;
  key: string;
  vars: Record<string, string | number>;
  comps: string[];
}

interface PinInfo {
  comp: ComponentInstance;
  pin: PinDef;
  key: string;
}

/**
 * Basic design checks based on verified pin metadata.
 * These are NOT an electrical simulation: they only look at how pins are joined.
 */
export function runChecks(data: CircuitData, nl: Netlist = buildNetlist(data)): Finding[] {
  const out: Finding[] = [];
  const info = new Map<string, PinInfo>();
  const compById = new Map(data.components.map((c) => [c.id, c]));
  for (const c of data.components) {
    const def = getDef(c.type);
    if (!def) continue;
    for (const p of resolvePins(def, c.props)) info.set(pinKey(c.id, p.id), { comp: c, pin: p, key: pinKey(c.id, p.id) });
  }
  const label = (pi: PinInfo) => `${pi.comp.name}.${pi.pin.label}`;
  const netPins = (key: string): PinInfo[] => {
    const idx = nl.netOf.get(key);
    if (idx === undefined) return [info.get(key)].filter(Boolean) as PinInfo[];
    return nl.nets[idx].map((k) => info.get(k)).filter(Boolean) as PinInfo[];
  };
  const isBreadboard = (c: ComponentInstance) => !!getDef(c.type)?.isBreadboard;

  // ---------------------------------------------------------------- net level
  for (const net of nl.nets) {
    const pins = net.map((k) => info.get(k)).filter(Boolean) as PinInfo[];
    const sources = pins.filter((p) => p.pin.kind === 'power_out' && p.pin.voltage !== undefined);
    const grounds = pins.filter((p) => p.pin.kind === 'ground');
    if (sources.length && grounds.length) {
      out.push({ level: 'error', key: 'check.short', vars: { a: label(sources[0]), b: label(grounds[0]) }, comps: [sources[0].comp.id, grounds[0].comp.id] });
    }
    const volts = [...new Set(sources.map((s) => s.pin.voltage as number))];
    if (volts.length > 1) {
      const a = sources.find((s) => s.pin.voltage === volts[0]) as PinInfo;
      const b = sources.find((s) => s.pin.voltage === volts[1]) as PinInfo;
      out.push({ level: 'error', key: 'check.voltageConflict', vars: { a: `${label(a)} (${a.pin.voltage} V)`, b: `${label(b)} (${b.pin.voltage} V)` }, comps: [a.comp.id, b.comp.id] });
    }
    if (sources.length) {
      const vmaxSrc = sources.reduce((m, s) => ((s.pin.voltage as number) > (m.pin.voltage as number) ? s : m));
      for (const p of pins) {
        if (p.pin.kind === 'power_in' && p.pin.vmax !== undefined && (vmaxSrc.pin.voltage as number) > p.pin.vmax + 0.01 && p.comp.id !== vmaxSrc.comp.id) {
          out.push({ level: 'error', key: 'check.overvoltage', vars: { comp: p.comp.name, pin: p.pin.label, vmax: p.pin.vmax, v: vmaxSrc.pin.voltage as number, src: label(vmaxSrc) }, comps: [p.comp.id] });
        }
      }
    }
  }

  // ---------------------------------------------------------------- component level
  for (const c of data.components) {
    const def = getDef(c.type);
    if (!def || def.accessory || def.isBreadboard) continue;
    const pins = resolvePins(def, c.props);
    const keys = pins.map((p) => pinKey(c.id, p.id));
    const internal = resolveInternalNets(def, c.props);
    const internallyJoined = (a: string, b: string) => internal.some((n) => n.includes(a) && n.includes(b));
    // a pin counts as connected if it, or a pin internally joined to it, has an external connection
    const pinConnected = (p: PinDef) => {
      if (nl.connected.has(pinKey(c.id, p.id))) return true;
      return internal.some((n) => n.includes(p.id) && n.some((o) => nl.connected.has(pinKey(c.id, o))));
    };
    const used = keys.some((k) => nl.connected.has(k));
    if (!used) continue;

    for (const p of pins) {
      if (!p.required) continue;
      const k = pinKey(c.id, p.id);
      if (!pinConnected(p)) {
        out.push({ level: 'warning', key: 'check.unconnected', vars: { comp: c.name, pin: p.label }, comps: [c.id] });
        continue;
      }
      const others = netPins(k).filter((o) => o.comp.id !== c.id && !isBreadboard(o.comp));
      if (p.kind === 'power_in' && !others.some((o) => o.pin.kind === 'power_out')) {
        out.push({ level: 'warning', key: 'check.noSupply', vars: { comp: c.name, pin: p.label }, comps: [c.id] });
      }
      if (p.kind === 'ground' && !others.some((o) => o.pin.kind === 'ground')) {
        out.push({ level: 'warning', key: 'check.noGround', vars: { comp: c.name, pin: p.label }, comps: [c.id] });
      }
    }

    // pins that only reach breadboard holes (e.g. the unpowered half of a split rail)
    for (const p of pins) {
      const k = pinKey(c.id, p.id);
      if (!nl.connected.has(k)) continue;
      const others = netPins(k).filter((o) => o.comp.id !== c.id && !isBreadboard(o.comp));
      const viaBoard = netPins(k).some((o) => isBreadboard(o.comp));
      // an unused optional pin (e.g. a module's spare D0 output) sitting in an empty breadboard strip is fine
      if (viaBoard && !others.length && p.required) out.push({ level: 'warning', key: 'check.floating', vars: { comp: c.name, pin: p.label }, comps: [c.id] });
    }

    // 3.3 V logic module on 5 V Arduino I/O
    if (pins.some((p) => p.tags?.includes('3.3 V logic'))) {
      for (const p of pins.filter((pp) => pp.tags?.includes('3.3 V logic'))) {
        const ard = netPins(pinKey(c.id, p.id)).find((o) => o.comp.type === 'arduino_uno_r3' && (o.pin.kind === 'digital' || o.pin.kind === 'analog'));
        if (ard) {
          out.push({ level: 'info', key: 'check.logic33', vars: { comp: c.name, pin: ard.pin.label }, comps: [c.id] });
          break;
        }
      }
    }

    // LED current limiting
    if (def.ledLike) {
      const hasR = (pid: string) => netPins(pinKey(c.id, pid)).some((o) => o.comp.id !== c.id && getDef(o.comp.type)?.resistive);
      const conn = (pid: string) => nl.connected.has(pinKey(c.id, pid));
      if (c.type === 'led_5mm') {
        if (conn('anode') && conn('cathode') && !hasR('anode') && !hasR('cathode')) out.push({ level: 'warning', key: 'check.ledResistor', vars: { comp: c.name }, comps: [c.id] });
      } else {
        const colourPins = ['r', 'g', 'b'].filter(conn);
        if (conn('com') && colourPins.length && !hasR('com') && colourPins.some((pid) => !hasR(pid))) {
          out.push({ level: 'warning', key: 'check.ledResistor', vars: { comp: c.name }, comps: [c.id] });
        }
      }
    }

    // Breadboard placement
    const bbMates = new Map<string, string>(); // pin id -> hole key
    for (const m of nl.matings) {
      const [pc, pp] = m.plug.split(':');
      if (pc !== c.id) continue;
      const [sc] = m.socket.split(':');
      const target = compById.get(sc);
      if (target && isBreadboard(target)) bbMates.set(pp, m.socket);
    }
    if (bbMates.size) {
      const plugPins = pins.filter((p) => p.mate === 'plug');
      if (plugPins.some((p) => !bbMates.has(p.id))) out.push({ level: 'warning', key: 'check.bbPartial', vars: { comp: c.name }, comps: [c.id] });
      const entries = [...bbMates.entries()];
      let reported = false;
      for (let i = 0; i < entries.length && !reported; i++)
        for (let j = i + 1; j < entries.length && !reported; j++) {
          const [pa, ha] = entries[i];
          const [pb, hb] = entries[j];
          if (internallyJoined(pa, pb)) continue;
          const [bbA, holeA] = ha.split(':');
          const [bbB, holeB] = hb.split(':');
          if (bbA !== bbB) continue;
          const bb = compById.get(bbA) as ComponentInstance;
          const bbDef = getDef(bb.type);
          const strips = bbDef ? resolveInternalNets(bbDef, bb.props) : [];
          if (strips.some((s) => s.includes(holeA) && s.includes(holeB))) {
            const la = pins.find((p) => p.id === pa)?.label ?? pa;
            const lb = pins.find((p) => p.id === pb)?.label ?? pb;
            out.push({ level: 'error', key: 'check.bbSameStrip', vars: { comp: c.name, a: la, b: lb }, comps: [c.id] });
            reported = true;
          }
        }
    }

    const contactNets = ['NC', 'COM', 'NO'].filter((pid) => nl.connected.has(pinKey(c.id, pid)));
    // a low-voltage load (9 V battery circuit) needs no mains warning
    const lowVoltage = contactNets.some((pid) => netPins(pinKey(c.id, pid)).some((o) => o.comp.type === 'battery_9v_connector'));
    if (c.type === 'relay_ky019' && contactNets.length && !lowVoltage) {
      out.push({ level: 'info', key: 'check.relay', vars: {}, comps: [c.id] });
    }
  }

  // ---------------------------------------------------------------- Arduino power source
  for (const c of data.components.filter((x) => x.type === 'arduino_uno_r3')) {
    const keys = ['5V', 'VIN', 'USB', 'DC_POS'].map((p) => pinKey(c.id, p));
    const used = resolvePins(getDef(c.type)!, c.props).some((p) => nl.connected.has(pinKey(c.id, p.id)));
    if (!used) continue;
    const powered = keys.some((k) => netPins(k).some((o) => o.comp.id !== c.id && o.pin.kind === 'power_out'));
    if (!powered) out.push({ level: 'info', key: 'check.noPowerSource', vars: { comp: c.name }, comps: [c.id] });
  }

  const order: Record<Level, number> = { error: 0, warning: 1, info: 2 };
  return out.sort((a, b) => order[a.level] - order[b.level]);
}
