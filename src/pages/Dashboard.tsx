import { useEffect, useMemo, useRef, useState } from 'react';
import type { Project } from '../types';
import { useT, type TFn } from '../i18n';
import { deleteProject, listProjects, saveProject, storageAvailable } from '../stores/projectsRepo';
import { newProject } from '../utils/project';
import { uid } from '../utils/id';
import { buildCircuitSVG } from '../utils/exporters';
import { useSvgPreview } from '../hooks/useSvgPreview';
import { ImportError, MAX_IMPORT_BYTES, parseProject } from '../utils/importer';
import { navigate } from '../hooks/useHashRoute';
import { Button, Modal, inputCls, toast, cx } from '../components/ui';
import { ArrowUpDown, BookOpen, Copy, Cpu, FolderOpen, Info, LayoutTemplate, Pencil, Plus, Search, Trash2, Upload } from '../components/icons';

export function relTime(t: TFn, ts: number): string {
  const d = Date.now() - ts;
  if (d < 60_000) return t('time.justNow');
  if (d < 3_600_000) return t('time.minutes', { n: Math.round(d / 60_000) });
  if (d < 86_400_000) return t('time.hours', { n: Math.round(d / 3_600_000) });
  return t('time.days', { n: Math.round(d / 86_400_000) });
}

export async function importFromFile(file: File, t: TFn): Promise<Project | null> {
  if (file.size > MAX_IMPORT_BYTES) {
    toast(t('import.tooLarge'), 'error');
    return null;
  }
  try {
    const { project, skipped } = parseProject(await file.text());
    await saveProject(project);
    toast(skipped ? `${t('import.ok')} · ${t('import.skipped', { n: skipped })}` : t('import.ok'));
    return project;
  } catch (e) {
    if (e instanceof ImportError && e.code === 'unsupported') toast(t('import.unsupported', { v: e.detail }), 'error');
    else if (e instanceof ImportError && e.code === 'tooLarge') toast(t('import.tooLarge'), 'error');
    else toast(t('import.invalid'), 'error');
    return null;
  }
}

function Thumb({ p }: { p: Project }) {
  const svg = useMemo(() => (p.components.length || p.notes.length ? buildCircuitSVG(p, { padding: 24 }).svg : ''), [p]);
  const url = useSvgPreview(svg);
  const empty = !svg;
  return (
    <div className="relative aspect-[16/10] overflow-hidden rounded-t-xl bg-[radial-gradient(var(--grid)_1px,transparent_1px)] [background-size:14px_14px] bg-canvas">
      {!empty ? url && <img src={url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-contain p-3" draggable={false} /> : <Cpu className="absolute inset-0 m-auto text-muted/40" size={42} />}
    </div>
  );
}

export function Dashboard() {
  const t = useT();
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'modified' | 'name'>('modified');
  const [renaming, setRenaming] = useState<Project | null>(null);
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [nameDraft, setNameDraft] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const reload = () => listProjects().then(setProjects);
  useEffect(() => {
    reload();
  }, []);

  const shown = useMemo(() => {
    const list = (projects ?? []).filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
    return sort === 'name' ? [...list].sort((a, b) => a.name.localeCompare(b.name)) : list;
  }, [projects, q, sort]);

  const create = async () => {
    const p = newProject(t('dash.untitled'));
    await saveProject(p);
    navigate(`/editor/${p.id}`);
  };
  const duplicate = async (p: Project) => {
    const copy: Project = { ...JSON.parse(JSON.stringify(p)), id: uid('prj'), name: p.name + t('dash.copySuffix'), createdAt: Date.now(), updatedAt: Date.now() };
    await saveProject(copy);
    reload();
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-3 pb-16 sm:px-6">
      <section className="relative mt-5 overflow-hidden rounded-2xl bg-brand px-5 py-7 text-white sm:px-9 sm:py-9">
        <div aria-hidden className="absolute inset-0 opacity-[.13] [background-image:radial-gradient(#fff_1.2px,transparent_1.2px)] [background-size:18px_18px]" />
        <div className="relative max-w-2xl">
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{t('dash.hero.title')}</h1>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="accent" onClick={create} data-testid="new-circuit">
              <Plus size={17} /> {t('dash.new')}
            </Button>
            <Button className="!bg-white/12 !text-white !border-white/20 hover:!bg-white/20" onClick={() => navigate('/templates')}>
              <LayoutTemplate size={17} /> {t('dash.templatesCta')}
            </Button>
            <Button className="!bg-white/12 !text-white !border-white/20 hover:!bg-white/20" onClick={() => navigate('/library')}>
              <BookOpen size={17} /> {t('dash.libraryCta')}
            </Button>
          </div>
        </div>
      </section>

      <div className="mt-7 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-lg font-bold">{t('dash.title')}</h2>
        <div className="relative w-full sm:w-64">
          <Search size={16} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted" />
          <input className={cx(inputCls, 'pl-8')} placeholder={t('dash.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('dash.search')} />
        </div>
        <Button onClick={() => setSort(sort === 'modified' ? 'name' : 'modified')} title={t('dash.sort')}>
          <ArrowUpDown size={16} /> {sort === 'modified' ? t('dash.sort.modified') : t('dash.sort.name')}
        </Button>
        <Button onClick={() => fileRef.current?.click()}>
          <Upload size={16} /> {t('dash.import')}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (f && (await importFromFile(f, t))) reload();
          }}
        />
      </div>

      {!storageAvailable && (
        <p className="mt-3 flex items-start gap-2 rounded-xl border border-line bg-panel px-3.5 py-2.5 text-[13px] text-muted">
          <Info size={16} className="mt-0.5 shrink-0 text-brand dark:text-accent" />
          {t('error.storage')}
        </p>
      )}

      {projects && !shown.length && (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-panel px-6 py-14 text-center">
          <Cpu size={40} className="mx-auto text-muted/60" />
          <p className="mt-3 text-base font-bold">{t('dash.empty')}</p>
          <p className="mt-1 text-sm text-muted">{t('dash.emptyHint')}</p>
          <div className="mt-4 flex justify-center gap-2">
            <Button variant="primary" onClick={create}>
              <Plus size={16} /> {t('dash.new')}
            </Button>
            <Button onClick={() => navigate('/templates')}>
              <LayoutTemplate size={16} /> {t('dash.templatesCta')}
            </Button>
          </div>
        </div>
      )}

      <ul className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" data-testid="project-list">
        {shown.map((p) => (
          <li key={p.id} className="group flex flex-col rounded-xl border border-line bg-panel shadow-sm transition-shadow hover:shadow-md">
            <button type="button" className="text-left focus-ring rounded-t-xl" onClick={() => navigate(`/editor/${p.id}`)} aria-label={`${t('dash.open')}: ${p.name}`}>
              <Thumb p={p} />
            </button>
            <div className="flex flex-1 flex-col gap-0.5 border-t border-line px-3.5 py-3">
              <span className="truncate font-semibold" title={p.name}>
                {p.name}
              </span>
              <span className="text-xs text-muted">
                {t('dash.modified', { time: relTime(t, p.updatedAt) })} · {t('dash.components', { n: p.components.length })}
              </span>
              <div className="mt-2 flex gap-1">
                <Button variant="primary" className="h-8 flex-1 px-2 text-[13px]" onClick={() => navigate(`/editor/${p.id}`)}>
                  <FolderOpen size={15} /> {t('dash.open')}
                </Button>
                <Button
                  className="h-8 w-8 !px-0"
                  title={t('dash.rename')}
                  onClick={() => {
                    setNameDraft(p.name);
                    setRenaming(p);
                  }}
                >
                  <Pencil size={15} />
                </Button>
                <Button className="h-8 w-8 !px-0" title={t('dash.duplicate')} onClick={() => duplicate(p)}>
                  <Copy size={15} />
                </Button>
                <Button className="h-8 w-8 !px-0 hover:!text-[#d92d20]" title={t('dash.delete')} onClick={() => setDeleting(p)}>
                  <Trash2 size={15} />
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Modal open={!!renaming} onClose={() => setRenaming(null)} title={t('dash.rename')}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!renaming) return;
            await saveProject({ ...renaming, name: nameDraft.trim().slice(0, 80) || renaming.name, updatedAt: Date.now() });
            setRenaming(null);
            reload();
          }}
        >
          <input autoFocus className={inputCls} value={nameDraft} onChange={(e) => setNameDraft(e.target.value)} aria-label={t('editor.projectName')} maxLength={80} />
          <div className="mt-4 flex justify-end gap-2">
            <Button onClick={() => setRenaming(null)}>{t('common.cancel')}</Button>
            <Button variant="primary" type="submit">
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!deleting} onClose={() => setDeleting(null)} title={t('dash.delete')}>
        <p className="text-sm">{t('dash.deleteConfirm', { name: deleting?.name ?? '' })}</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button onClick={() => setDeleting(null)}>{t('common.cancel')}</Button>
          <Button
            variant="danger"
            data-testid="confirm-delete"
            onClick={async () => {
              if (!deleting) return;
              await deleteProject(deleting.id);
              setDeleting(null);
              reload();
            }}
          >
            <Trash2 size={15} /> {t('common.delete')}
          </Button>
        </div>
      </Modal>
    </main>
  );
}
