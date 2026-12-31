import { useEffect } from 'react';
import { cpTier } from '@/data/tiers';
import { useUi } from '@/store/uiStore';
import { TierBadge } from './ui/TierBadge';

/** 전투력 휘장이 승격한 순간 상단에서 내려오는 팡파르. 조작을 막지 않는다. */
export function TierToast() {
  const tier = useUi((s) => s.tierUp);
  useEffect(() => {
    if (tier === null) return;
    const timer = setTimeout(() => useUi.setState({ tierUp: null }), 3200);
    return () => clearTimeout(timer);
  }, [tier]);
  const def = tier === null ? null : cpTier(tier);
  if (!def || tier === null) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[calc(92px+env(safe-area-inset-top,0px))] z-50 flex justify-center px-4" role="status">
      <div
        key={tier}
        className="tier-up flex items-center gap-3 rounded-2xl px-5 py-2.5 shadow-[0_14px_36px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,240,210,0.4)]"
        style={{ background: `linear-gradient(100deg, ${def.colors[1]}, #0e1321 58%, ${def.colors[1]})` }}
      >
        <TierBadge tier={tier} size={46} />
        <span className="leading-tight">
          <span className="block text-xs font-bold text-bone-dim">전투력 휘장 승격</span>
          <span className="block font-display text-xl font-extrabold" style={{ color: def.colors[0] }}>{def.name}</span>
        </span>
      </div>
    </div>
  );
}
