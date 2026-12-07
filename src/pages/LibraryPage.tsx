import { useMemo, useState } from 'react';
import { useT } from '../i18n';
import { CATEGORIES, LIBRARY, defaultProps, getDef, type LibraryEntry } from '../library/registry';
import { resolvePins } from '../utils/geometry';
import { Modal, cx, inputCls } from '../components/ui';
import { Search, TriangleAlert } from '../components/icons';
import { CompThumb } from '../library/CompThumb';

export function LibraryPage() {
  const t = useT();
  const [cat, setCat] = useState<string>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<LibraryEntry | null>(null);
  const list = useMemo(
    () =>
      LIBRARY.filter((e) => (cat === 'all' || e.category === cat) && (t(`comp.${e.i18n}.name`) + ' ' + e.id + ' ' + (e.type ?? '')).toLowerCase().includes(q.trim().toLowerCase())),
    [cat, q, t],
  );
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-16 sm:px-6">
      <div className="mt-6">
        <h1 className="text-2xl font-extrabold tracking-tight">{t('library.title')}</h1>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <div className="relative w-full sm:w-72">
          <Search size={16} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className={cx(inputCls, 'pl-8')} placeholder={t('panel.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('panel.search')} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {['all', ...CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={cx('rounded-full px-3 py-1 text-[13px] font-semibold ring-1 focus-ring', cat === c ? 'bg-brand text-white ring-brand' : 'bg-panel text-fg ring-line hover:bg-hover')}
            >
              {c === 'all' ? t('panel.all') : t(`cat.${c}`)}
            </button>
          ))}
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {list.map((e) => {
          const def = e.type ? getDef(e.type) : undefined;
          const pins = def ? resolvePins(def, { ...defaultProps(def), ...(e.props ?? {}) }) : [];
          return (
            <li key={e.id}>
              <button type="button" onClick={() => setOpen(e)} className="flex h-full w-full flex-col rounded-xl border border-line bg-panel text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-ring">
                <div className="relative flex h-32 items-center justify-center rounded-t-xl bg-canvas p-3">
                  <span className="absolute left-2 top-2 rounded-full bg-navy px-1.5 py-0.5 text-[10px] font-bold text-accent">{String(e.kitNo).padStart(2, '0')}</span>
                  <CompThumb entry={e} className="max-h-full max-w-full" />
                </div>
                <div className="border-t border-line px-3 py-2.5">
                  <div className="text-sm font-semibold leading-snug">{t(`comp.${e.i18n}.name`)}</div>
                  <div className="mt-0.5 text-xs text-muted">{e.wireKind ? t(`wire.kind.${e.wireKind}`) : pins.length ? t('library.pins', { n: pins.length }) : t('library.noPins')}</div>
                </div>
              </button>
            </li>
          );
        })}
      </ul>
      <PinoutModal entry={open} onClose={() => setOpen(null)} />
    </main>
  );
}

function PinoutModal({ entry, onClose }: { entry: LibraryEntry | null; onClose: () => void }) {
  const t = useT();
  const def = entry?.type ? getDef(entry.type) : undefined;
  const props = def ? { ...defaultProps(def), ...(entry?.props ?? {}) } : {};
  const pins = def ? resolvePins(def, props) : [];
  const showPins = def && !def.isBreadboard;
  const descKey = entry ? (hasDesc(entry.i18n) ? `comp.${entry.i18n}.desc` : def ? `comp.${def.i18n}.desc` : '') : '';
  return (
    <Modal open={!!entry} onClose={onClose} title={entry ? t(`comp.${entry.i18n}.name`) : ''} wide>
      {entry && (
        <div>
          <p className="text-sm text-muted">{t(descKey)}</p>
          {def && (
            <div className="mt-3 rounded-xl bg-canvas p-3">
              <svg viewBox={`-30 -16 ${def.w + 60} ${def.h + 32}`} className="mx-auto max-h-[300px] w-full">
                <g dangerouslySetInnerHTML={{ __html: def.render(props) }} />
                {showPins &&
                  pins.map((p) => (
                    <g key={p.id}>
                      <circle cx={p.x} cy={p.y} r={2.6} fill="#FFC400" stroke="#071B3D" strokeWidth={0.8} />
                    </g>
                  ))}
              </svg>
            </div>
          )}
          {def && (
            <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1 text-sm sm:grid-cols-[160px_1fr]">
              <dt className="font-semibold text-muted">{t('props.variant')}</dt>
              <dd>{def.variant}</dd>
              <dt className="font-semibold text-muted">{t('props.source')}</dt>
              <dd className="text-muted">{def.source}</dd>
            </dl>
          )}
          {def && !def.pinOrderVerified && (
            <p className="mt-3 flex gap-2 rounded-lg bg-[#fff4d6] px-3 py-2 text-[13px] text-[#7a5300] dark:bg-[#3a2c06] dark:text-[#ffd666]">
              <TriangleAlert size={16} className="mt-0.5 shrink-0" /> {t('props.unverified')}
            </p>
          )}
          {showPins && pins.length > 0 && (
            <>
              <h3 className="mt-4 text-sm font-bold">{t('library.pinout')}</h3>
              <div className="mt-2 overflow-auto rounded-lg border border-line">
                <table className="w-full text-left text-[13px]">
                  <tbody>
                    {pins.map((p) => (
                      <tr key={p.id} className="border-b border-line last:border-0">
                        <td className="whitespace-nowrap px-3 py-1.5 font-mono font-semibold">{p.label}</td>
                        <td className="px-3 py-1.5">{t(`role.${p.kind}`)}</td>
                        <td className="px-3 py-1.5 text-muted">{t(`pin.mate.${p.mate}`)}</td>
                        <td className="px-3 py-1.5 text-muted">{[p.voltage !== undefined ? `${p.voltage} V` : '', p.vmax !== undefined ? `≤ ${p.vmax} V` : '', ...(p.tags ?? []).filter((x) => !/^[a-z+\-]+$/.test(x))].filter(Boolean).join(' · ')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {def?.isBreadboard && <p className="mt-3 text-sm">{t('comp.breadboard.desc')}</p>}
        </div>
      )}
    </Modal>
  );
}

const DESC_KEYS = new Set(['jumperMM', 'jumperMF', 'jumperFF']);
function hasDesc(i18n: string) {
  return !['ledRed', 'ledGreen', 'ledYellow', 'ledBlue', 'buzzerActive', 'buzzerPassive'].includes(i18n) || DESC_KEYS.has(i18n);
}
