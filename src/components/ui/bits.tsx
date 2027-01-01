import { Star } from 'lucide-react';
import type { ReactNode } from 'react';
import { STAR_COLORS, STARS_PER_COLOR, starColor, starIndex } from '@/data/stars';
import { formatNumber, formatPercent } from '@/lib/format';
import { useGame } from '@/store/gameStore';

/** 표기 단위 설정을 구독하는 숫자 포맷터 */
export function useFormat(): (n: number) => string {
  const unit = useGame((s) => s.settings.unit);
  return (n) => formatNumber(n, unit);
}

export function Num({ value }: { value: number }) {
  const f = useFormat();
  return <>{f(value)}</>;
}

/** 증가는 초록 ▲, 감소는 빨강 ▼. 색만으로 구분하지 않도록 기호를 함께 쓴다. */
export function Delta({ value, percent, className = '' }: { value: number; percent?: boolean; className?: string }) {
  const f = useFormat();
  const size = Math.abs(value);
  if (percent ? size < 0.00005 : size < 0.5) return <span className={`text-bone-mute ${className}`}>-</span>;
  const up = value > 0;
  return (
    <span className={`font-bold whitespace-nowrap ${up ? 'text-patina' : 'text-blood'} ${className}`}>
      <span aria-hidden="true">{up ? '▲' : '▼'}</span>
      <span className="sr-only">{up ? '증가 ' : '감소 '}</span>
      {percent ? formatPercent(size) : f(size)}
    </span>
  );
}

export function Bar({ value, color, className = 'h-2', label }: { value: number; color: string; className?: string; label?: string }) {
  const ratio = Math.min(1, Math.max(0, value));
  return (
    <div className={`overflow-hidden rounded-full bg-black/50 ${className}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-[width] duration-200" style={{ width: `${ratio * 100}%`, background: color }} />
    </div>
  );
}

/** 별 다섯 칸. 새 색의 별이 앞에서부터 이전 색을 덮는다. 0이면 빈칸만 그린다. */
export function Stars({ star, size = 11 }: { star: number; size?: number }) {
  const color = starColor(star);
  const lit = star < 1 ? 0 : (starIndex(star) % STARS_PER_COLOR) + 1;
  return (
    <span className="inline-flex" role="img" aria-label={`${star}성`}>
      {Array.from({ length: STARS_PER_COLOR }, (_, i) => {
        const c = STAR_COLORS[i < lit ? color : color - 1];
        return <Star key={i} size={size} strokeWidth={1.6} fill={c?.color} color={c?.edge} className={c ? '' : 'fill-black/40 text-black/50'} />;
      })}
    </span>
  );
}

/** 받을 것이 있다는 빨간 점. 부모에 relative가 필요하다. */
export function RedDot({ className = '-top-0.5 -right-0.5' }: { className?: string }) {
  return (
    <span className={`pointer-events-none absolute size-3 rounded-full border-2 border-soot-850 bg-[#ff4338] ${className}`}>
      <span className="sr-only">확인할 내용 있음</span>
    </span>
  );
}

export function Segmented<T extends string | number>({
  value, options, onChange, label, className = '',
}: {
  value: T;
  options: readonly { value: T; label: ReactNode; badge?: boolean; tour?: string }[];
  onChange: (v: T) => void;
  label: string;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`flex rounded-[10px] bg-soot-950 p-1 ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          data-tour={o.tour}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative min-h-9 flex-1 rounded-[7px] px-2 text-[13px] font-bold transition-colors duration-150 ${o.value === value ? 'bg-soot-700 text-bone shadow-[inset_0_1px_0_rgba(255,240,220,0.16)]' : 'text-bone-mute hover:text-bone'}`}
        >
          {o.label}
          {o.badge && <RedDot className="top-0.5 right-0.5" />}
        </button>
      ))}
    </div>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (on: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className="grid h-11 w-14 shrink-0 place-items-center"
    >
      <span className={`relative block h-7 w-12 rounded-full transition-colors duration-150 ${on ? 'bg-ember-deep' : 'bg-soot-600'}`}>
        <span className={`absolute top-1 left-1 size-5 rounded-full bg-bone transition-transform duration-150 ${on ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  );
}
