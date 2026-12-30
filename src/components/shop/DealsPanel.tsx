import { Check, RefreshCw } from 'lucide-react';
import { useMemo } from 'react';
import { dealOffers, FREE_SUPPLY, REFRESH_DIA, REFRESH_MAX, type DealOffer } from '@/data/shop';
import { killGold } from '@/data/stages';
import { play } from '@/core/sound';
import { showGain } from '@/hooks/navigate';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Num, RedDot } from '../ui/bits';
import { RewardLine, useRewardItems } from '../ui/rewardView';
import { useDayLeft } from './useDayLeft';

function DealCard({ offer }: { offer: DealOffer }) {
  const { def, off, price } = offer;
  const sold = useGame((s) => s.shop.deals.includes(def.id));
  const stage = useGame((s) => s.stage);
  const wallet = useGame((s) => s[def.pay]);
  const buy = useGame((s) => s.buyDeal);
  const [item] = useRewardItems(def.reward);
  const rate = def.pay === 'gold' ? killGold(stage) : 1;
  const cost = Math.ceil(price * rate);
  return (
    <li className={`relative flex flex-col items-center overflow-hidden rounded-xl bg-soot-800 px-2 pt-3 pb-2 text-center ${sold ? 'opacity-55' : ''}`}>
      <span className="absolute top-0 left-0 rounded-br-lg bg-[#a3271f] px-1.5 py-0.5 text-xs font-extrabold text-white">-{Math.round(off * 100)}%</span>
      {item && <GameIcon name={item.icon} size={38} />}
      <p className="mt-1 text-[15px] leading-tight font-extrabold">{item?.name} {item?.amount.toLocaleString('en-US')}</p>
      <p className="mt-0.5 text-xs text-bone-mute">{def.name}</p>
      <Button
        variant={sold ? 'secondary' : 'primary'}
        className="mt-2 w-full flex-col !gap-0 !px-1"
        sfx={null}
        disabled={sold || wallet < cost}
        aria-label={`${item?.name} ${item?.amount} 구매`}
        onClick={() => showGain(buy(def.id), def.name)}
      >
        {sold ? (
          <span className="flex items-center gap-1"><Check size={15} aria-hidden="true" />구매함</span>
        ) : (
          <>
            <span className="text-xs leading-none font-medium line-through opacity-70"><Num value={Math.ceil(def.price * rate)} /></span>
            <span className="flex items-center gap-1 leading-tight"><GameIcon name={def.pay} size={15} /><Num value={cost} /></span>
          </>
        )}
      </Button>
    </li>
  );
}

/** 일일 특가와 암시장. 무료 보급, 할인 물건 여섯 개, 새로고침. */
export function DealsPanel() {
  const free = useGame((s) => s.shop.free);
  const seed = useGame((s) => s.shop.seed);
  const refreshed = useGame((s) => s.shop.refreshed);
  const unlocked = useGame((s) => s.unlocked);
  const dia = useGame((s) => s.dia);
  const { claimFree, refreshShop } = useGame.getState();
  const offers = useMemo(() => dealOffers(seed, unlocked), [seed, unlocked]);
  const left = useDayLeft();
  const spent = refreshed >= REFRESH_MAX;
  return (
    <>
      <section className="relative flex items-center gap-3 rounded-2xl bg-[linear-gradient(110deg,#5a2a16,#282029_75%)] p-3">
        <GameIcon name="box" size={42} />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-base font-bold">오늘의 무료 보급</h2>
          <RewardLine reward={FREE_SUPPLY} className="mt-0.5 text-sm" />
        </div>
        <Button data-tour="shop-free" variant="primary" sfx={null} className="w-[84px] shrink-0 !px-0" disabled={free} onClick={() => showGain(claimFree(), '오늘의 무료 보급')}>{free ? '내일 다시' : '무료 받기'}</Button>
        {!free && <RedDot className="top-1 right-1" />}
      </section>

      <div className="mt-4 flex items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-lg leading-tight font-bold">암시장</h2>
          <p className="text-[13px] text-bone-dim">{left} 뒤 새 물건</p>
        </div>
        <Button
          size="sm"
          sfx={null}
          disabled={spent || (refreshed > 0 && dia < REFRESH_DIA)}
          onClick={() => play(refreshShop() ? 'flip' : 'error')}
        >
          <RefreshCw size={14} aria-hidden="true" />
          {spent ? '오늘은 끝' : refreshed === 0 ? '무료 새로고침' : <><GameIcon name="dia" size={14} />{REFRESH_DIA} 새로고침 <span className="text-bone-mute">{refreshed}/{REFRESH_MAX}</span></>}
        </Button>
      </div>
      <ul className="mt-2 grid grid-cols-2 gap-2">{offers.map((o) => <DealCard key={`${seed}-${o.def.id}`} offer={o} />)}</ul>
    </>
  );
}
