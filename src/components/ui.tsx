import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { create } from 'zustand';
import { CircleAlert, CircleCheck, Info, X } from './icons';

export function cx(...c: (string | false | null | undefined)[]): string {
  return c.filter(Boolean).join(' ');
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';

export function Button({
  children,
  onClick,
  variant = 'secondary',
  className = '',
  type = 'button',
  disabled,
  title,
  ...rest
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: Variant;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  title?: string;
  'data-testid'?: string;
}) {
  const v: Record<Variant, string> = {
    primary: 'bg-brand text-white hover:bg-[#0538a3] shadow-sm',
    accent: 'bg-accent text-navy hover:brightness-95 shadow-sm',
    secondary: 'bg-panel text-fg border border-line hover:bg-hover',
    ghost: 'text-fg hover:bg-hover',
    danger: 'bg-[#d92d20] text-white hover:bg-[#b42318]',
  };
  return (
    <button
      type={type}
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cx('inline-flex items-center justify-center gap-2 rounded-lg px-3.5 h-9 text-sm font-semibold transition-colors disabled:opacity-50 disabled:pointer-events-none focus-ring', v[variant], className)}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconButton({
  label,
  onClick,
  children,
  active,
  disabled,
  className = '',
  tipSide = 'bottom',
  testId,
}: {
  label: string;
  onClick?: () => void;
  children: ReactNode;
  active?: boolean;
  disabled?: boolean;
  className?: string;
  tipSide?: 'bottom' | 'top' | 'left';
  testId?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      data-tip={label}
      data-tip-side={tipSide}
      data-testid={testId}
      disabled={disabled}
      onClick={onClick}
      className={cx(
        'tip relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-fg transition-colors disabled:opacity-35 disabled:pointer-events-none focus-ring',
        active ? 'bg-brand/12 text-brand dark:bg-brand/30 dark:text-white ring-1 ring-brand/40' : 'hover:bg-hover',
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Divider({ vertical = true }: { vertical?: boolean }) {
  return <span aria-hidden className={vertical ? 'mx-1 h-6 w-px bg-line' : 'my-1 h-px w-full bg-line'} />;
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      prev?.focus?.();
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-navy/50 backdrop-blur-[2px] p-0 sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cx('w-full max-h-[88dvh] overflow-hidden rounded-t-2xl sm:rounded-2xl bg-panel text-fg shadow-2xl border border-line flex flex-col outline-none', wide ? 'sm:max-w-3xl' : 'sm:max-w-lg')}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-base font-bold">{title}</h2>
          <IconButton label="×" onClick={onClose}>
            <X size={18} />
          </IconButton>
        </div>
        <div className="overflow-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

/** Lightweight dropdown menu anchored to a trigger. */
export function Dropdown({
  trigger,
  children,
  align = 'right',
  label,
  testId,
}: {
  trigger: (open: boolean) => ReactNode;
  children: (close: () => void) => ReactNode;
  align?: 'left' | 'right';
  label: string;
  testId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left?: number; right?: number; maxH: number } | null>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const place = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const top = r.bottom + 6;
    const maxH = Math.max(160, window.innerHeight - top - 10);
    setPos(align === 'right' ? { top, right: Math.max(8, window.innerWidth - r.right), maxH } : { top, left: Math.max(8, Math.min(r.left, window.innerWidth - 240)), maxH });
  };

  useEffect(() => {
    if (!open) return;
    place();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btnRef.current?.contains(t) || menuRef.current?.contains(t)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onResize = () => setOpen(false);
    window.addEventListener('pointerdown', onDown, true);
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointerdown', onDown, true);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <>
      <button ref={btnRef} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} data-testid={testId} onClick={() => setOpen(!open)} className="focus-ring shrink-0 rounded-lg">
        {trigger(open)}
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            style={{ position: 'fixed', top: pos.top, left: pos.left, right: pos.right, maxHeight: pos.maxH }}
            className="z-[80] min-w-[220px] overflow-y-auto rounded-xl border border-line bg-panel p-1.5 text-fg shadow-[0_12px_40px_rgba(7,27,61,.22)] thin-scroll dark:shadow-[0_12px_40px_rgba(0,0,0,.55)]"
          >
            {children(() => setOpen(false))}
          </div>,
          document.body,
        )}
    </>
  );
}

export function MenuItem({ children, onClick, icon, active, testId }: { children: ReactNode; onClick: () => void; icon?: ReactNode; active?: boolean; testId?: string }) {
  return (
    <button
      type="button"
      role="menuitem"
      data-testid={testId}
      onClick={onClick}
      className={cx('flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-hover focus-ring', active && 'font-semibold text-brand dark:text-accent')}
    >
      {icon && <span className="text-muted">{icon}</span>}
      <span className="flex-1">{children}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ toasts */
interface Toast {
  id: number;
  text: string;
  kind: 'ok' | 'error' | 'info';
}
interface ToastState {
  toasts: Toast[];
  push: (text: string, kind?: Toast['kind']) => void;
  remove: (id: number) => void;
}
let tid = 0;
export const useToasts = create<ToastState>()((set, get) => ({
  toasts: [],
  push: (text, kind = 'ok') => {
    const id = ++tid;
    set({ toasts: [...get().toasts, { id, text, kind }] });
    setTimeout(() => get().remove(id), 3800);
  },
  remove: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export function toast(text: string, kind: Toast['kind'] = 'ok') {
  useToasts.getState().push(text, kind);
}

export function Toasts() {
  const toasts = useToasts((s) => s.toasts);
  return (
    <div className="pointer-events-none fixed bottom-20 left-1/2 z-[60] flex -translate-x-1/2 flex-col items-center gap-2 md:bottom-12" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-sm font-medium text-white shadow-xl ring-1 ring-white/10">
          {t.kind === 'ok' ? <CircleCheck size={16} className="text-[#4ade80]" /> : t.kind === 'error' ? <CircleAlert size={16} className="text-[#f87171]" /> : <Info size={16} className="text-accent" />}
          {t.text}
        </div>
      ))}
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</span>
      {children}
    </label>
  );
}

export const inputCls = 'w-full h-9 rounded-lg border border-line bg-panel2 px-2.5 text-sm text-fg outline-none focus:border-brand focus:ring-2 focus:ring-brand/25';
