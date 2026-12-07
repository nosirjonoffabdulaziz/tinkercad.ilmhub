import { LOGO_VIEWBOX, LOGO_WHITE, LOGO_YELLOW } from '../assets/logoPaths';

/** Official IlmHub mark (white book-arch + yellow diamond), no background. */
export function LogoMark({ size = 30, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox={LOGO_VIEWBOX} height={size} width={size * 0.93} className={className} role="img" aria-label="IlmHub">
      <path fill="#FFFFFF" fillRule="evenodd" d={LOGO_WHITE} />
      <path fill="#FFC400" d={LOGO_YELLOW} />
    </svg>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="flex items-center gap-2.5 select-none">
      <LogoMark size={compact ? 26 : 30} />
      {!compact && (
        <span className="leading-none">
          <span className="block text-[15px] font-bold tracking-tight text-white">IlmHub</span>
          <span className="block text-[11px] font-semibold tracking-[0.14em] text-[#FFC400] uppercase">Circuits</span>
        </span>
      )}
    </span>
  );
}
