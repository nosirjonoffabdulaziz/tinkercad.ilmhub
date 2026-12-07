import { describe, expect, it } from 'vitest';
import { useEditor } from '../../src/stores/editorStore';
import { newProject } from '../../src/utils/project';
import { parseProject, ImportError } from '../../src/utils/importer';
import { buildCircuitSVG, projectJSON } from '../../src/utils/exporters';
import { TEMPLATES } from '../../src/templates';

describe('editor store', () => {
  it('add / wire / undo / redo / delete / duplicate', () => {
    const st = () => useEditor.getState();
    st().load(newProject('t'));
    const a = st().addComponent('led_5mm', { x: 0, y: 0 })!;
    const b = st().addComponent('resistor', { x: 100, y: 0 })!;
    st().startWire({ c: a, p: 'anode' });
    st().addBend({ x: 50, y: 50 });
    const w = st().finishWire({ c: b, p: '1' });
    expect(w).toBeTruthy();
    expect(st().project!.wires[0].points).toEqual([{ x: 50, y: 50 }]);
    expect(st().project!.wires[0].color).toBe('green');
    st().undo();
    expect(st().project!.wires.length).toBe(0);
    st().redo();
    expect(st().project!.wires.length).toBe(1);
    st().setSelection([{ kind: 'comp', id: a }, { kind: 'comp', id: b }]);
    st().duplicateSelection();
    expect(st().project!.components.length).toBe(4);
    expect(st().project!.wires.length).toBe(2);
    st().setSelection([{ kind: 'comp', id: a }]);
    st().deleteSelection();
    expect(st().project!.components.length).toBe(3);
    expect(st().project!.wires.length).toBe(1);
    st().undo();
    expect(st().project!.wires.length).toBe(2);
  });
  it('auto colour: red for supply, black for ground', () => {
    const st = () => useEditor.getState();
    st().load(newProject('t'));
    const u = st().addComponent('arduino_uno_r3', { x: 0, y: 0 })!;
    const m = st().addComponent('hc_sr04', { x: 0, y: -200 })!;
    st().startWire({ c: m, p: 'VCC' });
    st().finishWire({ c: u, p: '5V' });
    st().startWire({ c: m, p: 'GND' });
    st().finishWire({ c: u, p: 'GND_T' });
    expect(st().project!.wires.map((w) => w.color)).toEqual(['red', 'black']);
  });
  it('rotation is stored and a drag transaction is a single undo step', () => {
    const st = () => useEditor.getState();
    st().load(newProject('t'));
    const a = st().addComponent('led_5mm', { x: 0, y: 0 })!;
    st().rotateSelection(1);
    expect(st().project!.components[0].rot).toBe(90);
    const pastLen = st().past.length;
    st().beginTx();
    for (let i = 1; i <= 5; i++) st().live((d) => ({ ...d, components: d.components.map((c) => (c.id === a ? { ...c, x: c.x + 10 } : c)) }));
    st().endTx(true);
    expect(st().past.length).toBe(pastLen + 1);
    st().undo();
    expect(st().project!.components[0].rot).toBe(90);
  });
});

describe('JSON import / export', () => {
  it('round-trips a template project', () => {
    const p = newProject('Svetofor', TEMPLATES[1].build());
    const { project, skipped } = parseProject(projectJSON(p));
    expect(skipped).toBe(0);
    expect(project.components.length).toBe(p.components.length);
    expect(project.wires).toEqual(p.wires);
    expect(project.id === p.id).toBe(false);
  });
  it('rejects malformed and unsupported files', () => {
    const code = (s: string) => {
      try {
        parseProject(s);
        return 'ok';
      } catch (e) {
        return (e as ImportError).code;
      }
    };
    expect(code('not json')).toBe('invalid');
    expect(code('{"schema":"other"}')).toBe('invalid');
    expect(code('{"schema":"ilmhub-circuits","version":99,"components":[]}')).toBe('unsupported');
  });
  it('skips unknown parts and dangling wires, sanitises props and text', () => {
    const raw = {
      schema: 'ilmhub-circuits',
      version: 1,
      name: 'x<script>alert(1)</script>',
      components: [
        { id: 'a', type: 'led_5mm', x: 0, y: 0, rot: 45, name: 'LED1', props: { color: 'javascript:alert(1)' } },
        { id: 'b', type: 'evil', x: 0, y: 0 },
        { id: 'c', type: 'lcd1602_i2c', x: 0, y: 0, rot: 0, name: 'LCD', props: { line1: '<img src=x onerror=alert(1)>' } },
      ],
      wires: [{ id: 'w', from: { c: 'a', p: 'anode' }, to: { c: 'b', p: 'x' }, color: 'red' }],
      notes: [{ id: 'n', x: 0, y: 0, text: '<b>hi</b>' }],
    };
    const { project, skipped } = parseProject(JSON.stringify(raw));
    expect(skipped).toBe(2);
    expect(project.components[0].rot).toBe(0);
    expect(project.components[0].props.color).toBe('red');
    const svg = buildCircuitSVG(project).svg;
    expect(svg.includes('<img')).toBe(false);
    expect(svg.includes('&lt;img')).toBe(true);
    expect(svg.includes('<b>')).toBe(false);
  });
});
