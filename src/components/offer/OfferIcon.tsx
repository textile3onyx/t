import { Gift } from 'lucide-react';
import { play } from '@/core/sound';
import { offerView } from '@/data/offers';
import { useNow } from '@/hooks/useNow';
import { countdown } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 전투 화면 왼쪽 위 하늘에 떠 있는 특가 아이콘. DPS 창이 열리면 그림만 남는다. 가장 먼저 끝나는 특가의 남은 시간을 보여 준다. */
export function OfferIcon() {
  const offers = useGame((s) => s.offers);
  const special = useUi((s) => s.hud.mode !== 'stage' && s.hud.mode !== 'boss');
  const meter = useUi((s) => s.meterOn);
  const now = useNow(offers.length > 0);
  const live = offers.filter((o) => o.until > now && offerView(o.id)).sort((a, b) => a.until - b.until);
  const first = live[0];
  if (!first || special) return null;
  return (
    <button
      type="button"
      onClick={() => {
        play('tap');
        useUi.setState({ offer: first.id });
      }}
      aria-label={`기간 한정 특가 ${live.length}개, ${countdown((first.until - now) / 1000)} 남음`}
      className="absolute top-[46px] left-[52px] flex h-[22px] animate-retry items-center gap-1 rounded-full bg-linear-to-b from-[#ffd76a] to-[#e2582a] px-1.5 text-[11px] leading-none font-extrabold whitespace-nowrap text-[#3a1204] before:absolute before:-inset-x-1 before:-inset-y-2.5"
    >
      <Gift size={14} strokeWidth={2.6} aria-hidden="true" />
      {!meter && <span>특가 {countdown((first.until - now) / 1000)}</span>}
      {live.length > 1 && <b className="grid size-4 place-items-center rounded-full bg-[#7c1408] text-[10px] text-white">{live.length}</b>}
    </button>
  );
}
