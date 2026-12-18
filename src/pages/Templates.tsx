import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../i18n';
import { TEMPLATES, type Level } from '../templates';
import { getDef } from '../library/registry';
import { buildCircuitSVG } from '../utils/exporters';
import { useSvgPreview } from '../hooks/useSvgPreview';
import { newProject } from '../utils/project';
import { saveProject } from '../stores/projectsRepo';
import { navigate } from '../hooks/useHashRoute';
import { Button } from '../components/ui';
import { Cable, FolderOpen } from '../components/icons';

export function Templates() {
  const t = useT();
  const items = useMemo(
    () =>
      TEMPLATES.map((tpl) => {
        const data = tpl.build();
        const counts = new Map<string, number>();
        for (const c of data.components) {
          const d = getDef(c.type);
          if (!d) continue;
          counts.set(d.i18n, (counts.get(d.i18n) ?? 0) + 1);
        }
        return { tpl, data, counts, svg: buildCircuitSVG(data, { padding: 20 }).svg };
      }),
    [],
  );

  const [level, setLevel] = useState<Level | 'all'>('all');
  const shown = items.filter((x) => level === 'all' || x.tpl.level === level);

  const open = async (id: string) => {
    const it = items.find((x) => x.tpl.id === id);
    if (!it) return;
    const fresh = it.tpl.build();
    const p = newProject(t(`tpl.${id}.name`), fresh, id);
    await saveProject(p);
    navigate(`/editor/${p.id}`);
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-16 sm:px-6">
      <div className="mt-6">
        <h1 className="text-2xl font-extrabold tracking-tight">{t('templates.title')}</h1>
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" data-testid="tpl-levels">
        {(['all', 'easy', 'medium', 'hard'] as const).map((l) => (
          <button
            key={l}
            type="button"
            role="tab"
            aria-selected={level === l}
            onClick={() => setLevel(l)}
            data-testid={`tpl-level-${l}`}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold ring-1 transition-colors ${level === l ? 'bg-brand text-white ring-brand' : 'bg-panel ring-line hover:bg-hover'}`}
          >
            {t(`tpl.level.${l}`)}
            <span className="ml-1.5 opacity-70">{l === 'all' ? items.length : items.filter((x) => x.tpl.level === l).length}</span>
          </button>
        ))}
      </div>
      <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map(({ tpl, data, counts, svg }) => (
          <li key={tpl.id} className="flex flex-col overflow-hidden rounded-xl border border-line bg-panel shadow-sm" data-testid={`tpl-${tpl.id}`}>
            <div className="relative aspect-[16/10] bg-canvas bg-[radial-gradient(var(--grid)_1px,transparent_1px)] [background-size:14px_14px]">
              <span className="absolute left-3 top-3 rounded-full bg-navy px-2 py-0.5 text-xs font-bold text-accent">{String(items.findIndex((x) => x.tpl.id === tpl.id) + 1).padStart(2, '0')}</span>
              <span className={`absolute right-3 top-3 rounded-full px-2 py-0.5 text-xs font-bold ${LEVEL_CLS[tpl.level]}`}>{t(`tpl.level.${tpl.level}`)}</span>
              <Preview svg={svg} />
            </div>
            <div className="flex flex-1 flex-col border-t border-line p-4">
              <h2 className="font-bold">{t(`tpl.${tpl.id}.name`)}</h2>
              <div className="mt-0.5 text-xs text-muted">{t(tpl.board === 'long' ? 'tpl.boardLong' : 'tpl.boardShort')}</div>
              <p className="mt-1 text-sm text-muted">{t(`tpl.${tpl.id}.desc`)}</p>
              <div className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted">{t('templates.components')}</div>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {[...counts.entries()].map(([k, n]) => (
                  <li key={k} className="rounded-md bg-panel2 px-2 py-0.5 text-xs ring-1 ring-line">
                    {n > 1 ? `${n} × ` : ''}
                    {t(`comp.${k}.name`)}
                  </li>
                ))}
              </ul>
              <div className="mt-auto flex items-center justify-between pt-4">
                <span className="flex items-center gap-1.5 text-xs text-muted">
                  <Cable size={14} /> {t('templates.wires', { n: data.wires.length })}
                </span>
                <Button variant="primary" onClick={() => open(tpl.id)} data-testid={`open-tpl-${tpl.id}`}>
                  <FolderOpen size={16} /> {t('templates.open')}
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}

const LEVEL_CLS: Record<Level, string> = {
  easy: 'bg-emerald-600 text-white',
  medium: 'bg-amber-500 text-navy',
  hard: 'bg-rose-600 text-white',
};

/** Preview drawn only once the card scrolls into view (30 previews with embedded part pictures are heavy). */
function Preview({ svg }: { svg: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || seen) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) {
        setSeen(true);
        io.disconnect();
      }
    }, { rootMargin: '300px' });
    io.observe(el);
    return () => io.disconnect();
  }, [seen]);
  const url = useSvgPreview(seen ? svg : '');
  return (
    <div ref={ref} className="absolute inset-0">
      {url ? <img src={url} alt="" className="absolute inset-0 h-full w-full object-contain p-4" draggable={false} /> : null}
    </div>
  );
}
