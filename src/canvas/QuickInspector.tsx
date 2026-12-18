import { useEffect, useState, type ReactNode } from 'react';
import { useEditor } from '../stores/editorStore';
import { useT } from '../i18n';
import { getDef } from '../library/registry';
import { PropControl } from '../editor/PropertiesPanel';
import { ColorSwatches } from '../editor/Toolbar';
import { inputCls } from '../components/ui';
import { X } from '../components/icons';

/**
 * Small floating inspector in the top-right corner of the canvas (like Tinkercad's): the name and the few
 * settings of the selected part, or the colour of the selected wire. No descriptions — just what you edit.
 */
export function QuickInspector() {
  const t = useT();
  const selection = useEditor((s) => s.selection);
  const propsOpen = useEditor((s) => s.propsOpen);
  const sidebarOpen = useEditor((s) => s.sidebarOpen);
  const project = useEditor((s) => s.project);
  const [hidden, setHidden] = useState<string | null>(null);
  const one = selection.length === 1 ? selection[0] : null;
  const key = one ? `${one.kind}:${one.id}` : '';
  useEffect(() => setHidden(null), [key]);

  if (!one || !project || hidden === key || (propsOpen && sidebarOpen) || one.kind === 'note') return null;

  const close = () => setHidden(key);
  const st = useEditor.getState();

  if (one.kind === 'wire') {
    const w = project.wires.find((x) => x.id === one.id);
    if (!w) return null;
    return (
      <Card title={t('wire.color')} onClose={close}>
        <ColorSwatches value={w.color} onPick={(c) => c !== 'auto' && st.updateWire(w.id, { color: c })} />
      </Card>
    );
  }

  const inst = project.components.find((c) => c.id === one.id);
  const def = inst && getDef(inst.type);
  if (!inst || !def) return null;
  return (
    <Card title={t(`comp.${def.i18n}.name`)} onClose={close}>
      <Row label={t('props.name')}>
        <NameInput key={inst.id} value={inst.name} onCommit={(v) => st.setComponentName(inst.id, v)} />
      </Row>
      {(def.props ?? []).filter((p) => !p.hidden).map((p) => (
        <Row key={p.key} label={t(p.label)}>
          <PropControl def={p} value={inst.props[p.key]} onChange={(v) => st.setComponentProps(inst.id, { [p.key]: v })} />
        </Row>
      ))}
    </Card>
  );
}

function Card({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div
      className="ih-pop absolute right-3 top-3 z-10 hidden w-[264px] overflow-hidden rounded-lg border border-line bg-panel shadow-[0_8px_24px_rgb(15_23_42/0.12)] md:block"
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => e.stopPropagation()}
      data-testid="quick-inspector"
    >
      <div className="flex items-center justify-between gap-2 bg-[#1f8fe0] py-1.5 pl-3 pr-1.5 text-[13px] font-semibold text-white">
        <span className="truncate">{title}</span>
        <button type="button" onClick={onClose} className="rounded p-0.5 text-white/80 hover:bg-white/15 hover:text-white" aria-label="×">
          <X size={14} />
        </button>
      </div>
      <div className="space-y-2 p-2.5">{children}</div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[72px_1fr] items-start gap-2">
      <span className="pt-2 text-xs font-medium text-muted">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

function NameInput({ value, onCommit }: { value: string; onCommit: (v: string) => void }) {
  const [v, setV] = useState(value);
  useEffect(() => setV(value), [value]);
  return (
    <input
      className={inputCls}
      value={v}
      maxLength={40}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => v.trim() && v !== value && onCommit(v.trim())}
      onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
    />
  );
}
