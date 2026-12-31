import { Shield, HeartCrack } from 'lucide-react';
import { ELEMENTS } from '@/data/elements';
import { getHero } from '@/data/heroes';
import { useUi } from '@/store/uiStore';
import { useFormat } from '../ui/bits';

/** 출격한 동료마다 초당 피해량, 딜 비중, 받은 피해와 보호막이 막은 양을 겹쳐 보여 준다. */
export function DamageMeterPanel() {
  const on = useUi((s) => s.meterOn);
  const rows = useUi((s) => s.meter);
  const shifted = useUi((s) => s.optionsOpen);
  const f = useFormat();
  if (!on) return null;
  const top = Math.max(1, ...rows.map((r) => r.dealt));
  const total = rows.reduce((sum, r) => sum + r.dps, 0);
  return (
    <div className={`pointer-events-none absolute right-[52px] w-[min(214px,calc(100%-108px))] rounded-[3px] bg-soot-950/80 px-2 pt-1.5 pb-1.5 ${shifted ? 'top-[82px] [@media(max-height:700px)]:top-[74px]' : 'top-[46px]'}`} role="group" aria-label="실시간 피해량">
      <p className="flex items-baseline justify-between text-[11px] leading-none font-bold text-bone-dim">
        실시간 DPS<span className="font-display text-[14px] font-extrabold text-[#ffdca8]">{f(total)}</span>
      </p>
      <ul className="mt-1.5 flex flex-col gap-[3px]">
        {rows.map((r) => {
          const color = ELEMENTS[getHero(r.key).element].color;
          return (
            <li key={r.uid} className={`text-[10px] leading-[11px] font-semibold ${r.alive ? '' : 'opacity-45'}`}>
              <span className="relative flex h-[13px] items-center justify-between gap-1 overflow-hidden rounded-[3px] bg-white/8 px-1">
                <span className="absolute inset-y-0 left-0 origin-left opacity-60 transition-transform duration-300" style={{ width: '100%', transform: `scaleX(${r.dealt / top})`, background: color }} />
                <span className="relative min-w-0 truncate font-bold text-white [text-shadow:0_0_3px_#000,0_1px_1px_#000]">{r.name}</span>
                <span className="relative shrink-0 font-bold text-white [text-shadow:0_0_3px_#000,0_1px_1px_#000]">{f(r.dps)}/초 · {Math.round(r.share * 100)}%</span>
              </span>
              <span className="mt-px flex gap-2 pl-1 text-bone-dim [@media(max-height:700px)]:hidden">
                <span className="flex items-center gap-0.5"><HeartCrack size={9} className="text-blood" aria-hidden="true" /><span className="sr-only">받은 피해 </span>{f(r.taken)}</span>
                <span className="flex items-center gap-0.5"><Shield size={9} className="text-[#9fc3ff]" aria-hidden="true" /><span className="sr-only">보호막 흡수 </span>{f(r.absorbed)}</span>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
