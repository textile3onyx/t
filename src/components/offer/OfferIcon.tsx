import { Zap } from 'lucide-react';
import { play } from '@/core/sound';
import { offerView } from '@/data/offers';
import { useNow } from '@/hooks/useNow';
import { countdown } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 왼쪽 아이콘 열 맨 아래의 특가. 아직 열어 보지 않은 특가가 있으면 불이 들어온다. 창은 눌러야만 뜬다. */
export function OfferIcon() {
  const offers = useGame((s) => s.offers);
  const now = useNow(offers.length > 0);
  const live = offers.filter((o) => o.until > now && offerView(o.id)).sort((a, b) => Number(a.seen) - Number(b.seen) || a.until - b.until);
  const first = live[0];
  if (!first) return null;
  const lit = !first.seen;
  const left = countdown((Math.min(...live.map((o) => o.until)) - now) / 1000);
  return (
    <button
      type="button"
      onClick={() => {
        play('tap');
        useUi.setState({ offer: first.id });
      }}
      aria-label={`기간 한정 특가 ${live.length}개, ${left} 남음${lit ? ', 새 특가' : ''}`}
      className={`relative flex h-[34px] w-[42px] shrink-0 flex-col items-center justify-center gap-[3px] rounded-[3px] text-[11px] leading-none font-extrabold [@media(max-height:700px)]:h-[27px] [@media(max-height:700px)]:gap-px [@media(max-height:700px)]:text-[10px] ${lit ? 'animate-retry bg-linear-to-b from-[#ffd76a] to-[#e2582a] text-[#3a1204] shadow-[inset_0_0_0_1px_#fff0b0]' : 'bg-soot-950/75 text-[#ffcf7a] shadow-[inset_0_0_0_1px_rgba(255,200,110,0.4)]'}`}
    >
      <span className="flex items-center gap-px"><Zap size={11} fill="currentColor" aria-hidden="true" />특가</span>
      <span className="text-[9px] tracking-tighter">{left}</span>
      {live.length > 1 && <b className="absolute -top-1 -right-1 grid size-[15px] place-items-center rounded-[3px] bg-[#9c1c0c] text-[10px] text-white">{live.length}</b>}
    </button>
  );
}
