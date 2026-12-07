import type { ViewState, WorldPin } from '../types';
import { worldToScreen } from './viewport';

/** Short pin name for the hover label: "VCC (red, 4.8–6 V)" → "VCC", "+ (VCC)" → "+ VCC". */
export function shortPinLabel(label: string): string {
  const m = label.match(/^(.*?)\s*\((.*)\)\s*$/);
  if (!m) return label;
  const base = m[1].trim();
  if (base.length <= 1) return `${base} ${m[2].split(/[,;]/)[0].trim()}`.trim();
  return base;
}

/** Small Tinkercad-style label with only the pin name, shown above the pin. */
export function PinTooltip({ pin, view }: { pin: WorldPin; view: ViewState }) {
  const s = worldToScreen(view, pin.x, pin.y);
  const below = s.y < 44;
  return (
    <div
      role="tooltip"
      data-testid="pin-tooltip"
      className="pointer-events-none absolute z-20 whitespace-nowrap rounded-md bg-[#2b3445] px-2 py-[3px] text-[12px] font-semibold leading-[18px] text-white shadow-[0_2px_8px_rgba(0,0,0,.25)] dark:bg-white dark:text-navy dark:shadow-[0_2px_10px_rgba(0,0,0,.6)]"
      style={{ left: s.x, top: below ? s.y + 12 : s.y - 12, transform: below ? 'translateX(-50%)' : 'translate(-50%,-100%)' }}
    >
      <span data-testid="pin-tooltip-label">{shortPinLabel(pin.pin.label)}</span>
      <span
        aria-hidden
        className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 bg-[#2b3445] dark:bg-white"
        style={below ? { top: -3 } : { bottom: -3 }}
      />
    </div>
  );
}
