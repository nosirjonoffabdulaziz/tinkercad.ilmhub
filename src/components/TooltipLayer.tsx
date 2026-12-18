import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

type Tip = { text: string; x: number; y: number; side: 'bottom' | 'top' | 'left' };

/**
 * One tooltip for the whole app, positioned `fixed` in a portal. Unlike CSS ::after tooltips it never
 * changes the size of its container, so toolbars cannot start scrolling or jumping on hover.
 */
export function TooltipLayer() {
  const [tip, setTip] = useState<Tip | null>(null);
  const timer = useRef(0);
  const current = useRef<Element | null>(null);
  const tipVisible = useRef(false);
  tipVisible.current = !!tip;

  useEffect(() => {
    if (!window.matchMedia?.('(hover: hover)').matches) return;
    const hide = () => {
      window.clearTimeout(timer.current);
      current.current = null;
      setTip(null);
    };
    const over = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = (e.target as Element | null)?.closest?.('[data-tip]') ?? null;
      if (el === current.current) return;
      window.clearTimeout(timer.current);
      current.current = el;
      if (!el) {
        setTip(null);
        return;
      }
      const show = () => {
        const text = el.getAttribute('data-tip');
        if (!text || !el.isConnected) return;
        const r = el.getBoundingClientRect();
        const side = (el.getAttribute('data-tip-side') as Tip['side']) || 'bottom';
        if (side === 'left') setTip({ text, side, x: r.left - 8, y: r.top + r.height / 2 });
        else if (side === 'top') setTip({ text, side, x: r.left + r.width / 2, y: r.top - 8 });
        else setTip({ text, side, x: r.left + r.width / 2, y: r.bottom + 8 });
      };
      // a short delay like native tooltips; instant when moving between neighbouring buttons
      if (tipVisible.current) show();
      else timer.current = window.setTimeout(show, 380);
    };
    document.addEventListener('pointerover', over, true);
    document.addEventListener('pointerdown', hide, true);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('blur', hide);
    return () => {
      document.removeEventListener('pointerover', over, true);
      document.removeEventListener('pointerdown', hide, true);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('blur', hide);
      window.clearTimeout(timer.current);
    };
  }, []);

  if (!tip) return null;
  const transform =
    tip.side === 'left' ? 'translate(-100%, -50%)' : tip.side === 'top' ? 'translate(-50%, -100%)' : 'translate(-50%, 0)';
  return createPortal(
    <div
      role="tooltip"
      className="ih-tip pointer-events-none fixed z-[200] whitespace-nowrap rounded-md bg-[#2b3445] px-2 py-1 text-xs font-medium text-white shadow-[0_4px_14px_rgb(0_0_0/0.18)] dark:bg-[#eef3fb] dark:text-[#0b1a33]"
      style={{ left: Math.max(4, Math.min(tip.x, window.innerWidth - 4)), top: tip.y, transform }}
    >
      {tip.text}
    </div>,
    document.body,
  );
}
