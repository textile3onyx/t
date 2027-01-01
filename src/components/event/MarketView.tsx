import { Check, Crown, Lock } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import { play } from '@/core/sound';
import { FEATURE_MAP, unlockMark } from '@/data/features';
import { RARITY } from '@/data/heroes';
import { CRATE_DIA, CRATE_SOURCES, cratesFrom, cratesToday, goodsOf, marketAt, type Good } from '@/data/market';
import { TITLE_MAP } from '@/data/profile';
import { MAX_STAR, SHARDS_PER_DUPLICATE } from '@/data/stars';
import type { ThemeId } from '@/data/stages';
import { showGain } from '@/hooks/navigate';
import { useHeroName } from '@/hooks/useHeroName';
import { useNow } from '@/hooks/useNow';
import { countdown } from '@/lib/time';
import { backgroundImage, onSheet, sceneImage } from '@/render/spriteAssets';
import { shardTargets, useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { modsText } from '../hero/heroBits';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { useRewardItems } from '../ui/rewardView';
import { EventBanner } from './EventBanner';

/** 지역 배경은 늦게 도착할 수 있다. 그동안은 밤거리가 대신한다. */
const useScene = (place: ThemeId) => useSyncExternalStore(onSheet, () => sceneImage(place) ?? backgroundImage());

/** 한 물건을 사는 데 필요한 것을 모두 읽는다. */
function useStall(good: Good) {
  const crates = useGame((s) => s.market.crates);
  const used = useGame((s) => s.market.bought[good.id] ?? 0);
  const earned = useGame((s) => (good.title ? s.profile.earned.includes(good.title) : false));
  const targets = useGame((s) => (good.shards ? shardTargets(s.heroes, good.shards).length : 1));
  const locked = useGame((s) => (good.need && !s.unlocked.includes(good.need) ? FEATURE_MAP.get(good.need) : undefined));
  const nameOf = useHeroName();
  const title = good.title ? TITLE_MAP.get(good.title) : undefined;
  const sold = earned || used >= good.limit;
  const buy = () => {
    const got = useGame.getState().tradeCrates(good.id);
    if (!got) return play('error');
    if ('reward' in got) return showGain(got.reward, '장터에서 교환');
    play('rare');
    useUi.getState().toast('heroId' in got ? `${nameOf(got.heroId)} 조각 +${SHARDS_PER_DUPLICATE}` : `칭호 '${title?.name ?? ''}' 획득. 프로필에서 장착할 수 있습니다.`, 'good');
  };
  const button = (
    <Button
      size="sm" variant={sold || locked ? 'secondary' : 'primary'} sfx={null} className="w-full !px-1" onClick={buy}
      disabled={sold || !!locked || targets < 1 || crates < good.price} aria-label={`${title?.name ?? good.name} 교환, 나무 궤 ${good.price}개`}
    >
      {locked ? <span className="flex items-center gap-1 text-xs"><Lock size={12} aria-hidden="true" />{unlockMark(locked)}</span>
        : sold ? <><Check size={14} aria-hidden="true" />{earned ? '보유' : '완료'}</>
          : <><GameIcon name="crate" size={16} />{good.price}</>}
    </Button>
  );
  return { left: good.limit - used, sold, targets, title, button };
}

/** 이 자리에서만 파는 물건 */
function Special({ good }: { good: Good }) {
  const { title, targets, button } = useStall(good);
  const [item] = useRewardItems(good.reward ?? {});
  const note = title ? modsText(title.mods)
    : good.shards ? (targets > 0 ? `보유한 ${good.shards} 한 명의 조각 ${SHARDS_PER_DUPLICATE}개` : `★${MAX_STAR}이 아닌 ${good.shards} 영웅 필요`)
      : 'SR 동료 한 명 확정';
  return (
    <li className="flex flex-col items-center gap-1 oriental-card !border-brass/60 px-2.5 pt-3 pb-2.5 text-center">
      <span className="grid size-12 place-items-center rounded-lg bg-soot-950" style={good.shards ? { boxShadow: `inset 0 0 0 2px ${RARITY[good.shards].color}` } : undefined}>
        {title ? <Crown size={27} style={{ color: title.color }} aria-hidden="true" /> : <GameIcon name={item?.icon ?? (good.shards === 'UR' ? 'pickUR' : 'pickSSR')} size={34} />}
      </span>
      <span className="mt-0.5 text-sm leading-tight font-bold" style={title ? { color: title.color } : undefined}>{title?.name ?? good.name}</span>
      <span className="text-xs leading-snug text-bone-dim">{title ? `칭호 · ${note}` : note}</span>
      <span className="mt-auto w-full pt-1">{button}</span>
    </li>
  );
}

function Staple({ good }: { good: Good }) {
  const { left, sold, button } = useStall(good);
  const [item] = useRewardItems(good.reward ?? {});
  return (
    <li className="flex flex-col items-center oriental-card px-1.5 pt-2.5 pb-2 text-center">
      <span className={`relative grid h-11 place-items-center ${sold ? 'opacity-35' : ''}`}>
        {item && <GameIcon name={item.icon} size={34} />}
        {item && item.amount > 1 && <b className="absolute -right-2 -bottom-1 text-[13px] leading-none [text-shadow:0_1px_2px_#000,0_0_3px_#000]">{item.amount}</b>}
      </span>
      <span className="mt-2 text-[13px] leading-tight font-bold">{good.name}</span>
      <span className="mt-0.5 mb-1.5 text-xs leading-none text-bone-mute">{left > 0 ? `${left}번 남음` : '다 바꿈'}</span>
      <span className="mt-auto w-full">{button}</span>
    </li>
  );
}

/** 도깨비 장터: 두 주마다 자리를 옮긴다. 하던 일을 하면 모이는 나무 궤로 물건을 바꾼다. */
export function MarketView() {
  const now = useNow(true, 1000);
  const market = marketAt(new Date(now));
  const crates = useGame((s) => s.market.crates);
  const counts = useGame((s) => s.daily.counts);
  const unlocked = useGame((s) => s.unlocked);
  const scene = useScene(market.place);
  const left = (market.end - now) / 1000;
  const sources = CRATE_SOURCES.filter((c) => !c.need || unlocked.includes(c.need));
  const goods = goodsOf(market);
  const special = goods.slice(0, market.special.length);
  return (
    <div>
      <EventBanner image={scene} title={market.name} line={market.line} side={left > 86400 ? `${Math.ceil(left / 86400)}일 남음` : `${countdown(left)} 남음`} />
      <div className="mt-2.5 flex items-center justify-between gap-2">
        <h3 className="font-display text-base font-bold">이번 장터에만</h3>
        <span className="flex items-center gap-1.5 text-[15px] font-extrabold"><GameIcon name="crate" size={22} /><span className="sr-only">가진 나무 궤</span>{crates.toLocaleString('en-US')}</span>
      </div>
      <ul className="mt-1.5 grid grid-cols-2 gap-2">{special.map((g) => <Special key={g.id} good={g} />)}</ul>
      <ul className="mt-2 grid grid-cols-3 gap-2">{goods.slice(special.length).map((g) => <Staple key={g.id} good={g} />)}</ul>

      <div className="mt-4 flex items-baseline justify-between gap-2">
        <h3 className="font-display text-base font-bold">나무 궤 모으기</h3>
        <span className="text-[13px] font-bold text-bone-dim">오늘 {cratesToday(counts)}/{sources.reduce((n, c) => n + c.max, 0)}</span>
      </div>
      <p className="text-[13px] leading-relaxed text-bone-dim">하던 일을 하면 저절로 모입니다. 장이 걷히면 남은 나무 궤는 하나에 여의주 {CRATE_DIA}개로 바뀝니다.</p>
      <ul className="mt-1.5 grid grid-cols-2 gap-x-4">
        {sources.map((c) => {
          const got = cratesFrom(c, counts);
          return (
            <li key={c.counter} className="flex items-center justify-between gap-2 py-1 text-[13px]">
              <span className={got >= c.max ? 'text-bone-mute' : ''}>{c.name}</span>
              <span className={`shrink-0 font-bold ${got >= c.max ? 'text-patina' : 'text-bone-dim'}`}>{got}/{c.max}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
