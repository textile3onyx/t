import { Check, Crown, Lock } from 'lucide-react';
import { FEATURE_MAP, unlockMark } from '@/data/features';
import { RARITY } from '@/data/heroes';
import { TITLE_MAP } from '@/data/profile';
import { EXCHANGE, type ExchangeDef } from '@/data/shop';
import { MAX_STAR, SHARDS_PER_DUPLICATE } from '@/data/stars';
import { play } from '@/core/sound';
import { showGain } from '@/hooks/navigate';
import { useHeroName } from '@/hooks/useHeroName';
import { shardTargets, surplusEssence, useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { modsText } from '../hero/heroBits';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { useRewardItems } from '../ui/rewardView';

const PAY = {
  essence: { icon: 'essence', name: '영웅의 정수', how: '영웅을 ★6부터 승급할 때마다 얻습니다. ★20에 남은 조각도 바꿀 수 있습니다.' },
  coin: { icon: 'duel', name: '결투 주화', how: '결투를 하거나 매일 등급 보상을 받으면 얻습니다.' },
} as const;

function Row({ def }: { def: ExchangeDef }) {
  const wallet = useGame((s) => s[def.pay]);
  const used = useGame((s) => s.shop.weekly[def.id] ?? 0);
  const earned = useGame((s) => (def.title ? s.profile.earned.includes(def.title) : false));
  const targets = useGame((s) => (def.shards ? shardTargets(s.heroes, def.shards).length : 1));
  const locked = useGame((s) => (def.need && !s.unlocked.includes(def.need) ? FEATURE_MAP.get(def.need) : undefined));
  const nameOf = useHeroName();
  const [item] = useRewardItems(def.reward ?? {});
  const title = def.title ? TITLE_MAP.get(def.title) : undefined;
  const sold = earned || (def.limit !== undefined && used >= def.limit);
  const note = title
    ? modsText(title.mods)
    : def.shards
      ? targets > 0 ? `보유한 ${def.shards} 영웅 한 명의 조각 ${SHARDS_PER_DUPLICATE}개` : `★${MAX_STAR}이 아닌 ${def.shards} 영웅이 있어야 합니다`
      : '';
  const trade = () => {
    const got = useGame.getState().exchange(def.id);
    if (!got) return play('error');
    if ('reward' in got) return showGain(got.reward, def.name);
    play('rare');
    useUi.getState().toast('heroId' in got ? `${nameOf(got.heroId)} 조각 +${SHARDS_PER_DUPLICATE}` : `칭호 '${title?.name ?? ''}' 획득. 프로필에서 장착할 수 있습니다.`, 'good');
  };
  return (
    <li className="flex items-center gap-3 oriental-card p-2.5">
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-soot-950" style={def.shards ? { boxShadow: `inset 0 0 0 2px ${RARITY[def.shards].color}` } : undefined}>
        {item ? <GameIcon name={item.icon} size={28} /> : title ? <Crown size={24} style={{ color: title.color }} aria-hidden="true" /> : <GameIcon name={def.shards === 'UR' ? 'pickUR' : 'pickSSR'} size={28} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-tight font-bold">{title ? <>칭호 <span style={{ color: title.color }}>{title.name}</span></> : def.name}</p>
        {note && <p className="text-xs leading-snug text-bone-dim">{note}</p>}
        {def.limit !== undefined && <p className="text-xs text-bone-mute">이번 주 {used}/{def.limit}</p>}
      </div>
      <Button variant={sold || locked ? 'secondary' : 'primary'} sfx={null} className="w-[84px] shrink-0 !px-1" disabled={sold || !!locked || targets < 1 || wallet < def.price} aria-label={`${def.name} 교환, ${PAY[def.pay].name} ${def.price}`} onClick={trade}>
        {locked ? <span className="flex items-center gap-1 text-xs"><Lock size={13} aria-hidden="true" />{unlockMark(locked)}</span> : sold ? <><Check size={15} aria-hidden="true" />{earned ? '보유' : '완료'}</> : <><GameIcon name={PAY[def.pay].icon} size={16} />{def.price.toLocaleString('en-US')}</>}
      </Button>
    </li>
  );
}

function Counter({ pay }: { pay: 'essence' | 'coin' }) {
  const amount = useGame((s) => s[pay]);
  const p = PAY[pay];
  return (
    <section className="mt-4 first:mt-0">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">{pay === 'essence' ? '조각 교환소' : '결투장 상점'}</h2>
        <span className="flex items-center gap-1.5 text-sm font-bold"><GameIcon name={p.icon} size={18} /><span className="sr-only">{p.name}</span>{amount.toLocaleString('en-US')}</span>
      </div>
      <p className="text-[13px] text-bone-dim">{p.how}</p>
      {pay === 'essence' && <Surplus />}
      <ul className="mt-2 space-y-1.5">{EXCHANGE.filter((e) => e.pay === pay).map((e) => <Row key={e.id} def={e} />)}</ul>
    </section>
  );
}

function Surplus() {
  const essence = useGame((s) => surplusEssence(s.heroes));
  const sell = useGame((s) => s.sellSurplus);
  return (
    <Button
      size="lg"
      className="mt-2 w-full"
      sfx={null}
      disabled={essence < 1}
      onClick={() => showGain(sell() > 0 ? { essence } : null, '잉여 조각 교환')}
    >
      {essence > 0 ? <>잉여 조각 모두 바꾸기 <span className="flex items-center gap-1 text-[#d9c6ff]"><GameIcon name="essence" size={18} />+{essence.toLocaleString('en-US')}</span></> : '바꿀 잉여 조각이 없습니다'}
    </Button>
  );
}

/** 남는 조각과 결투 주화를 쓸모 있는 것으로 바꾼다. */
export function ExchangePanel() {
  return (
    <div>
      <Counter pay="essence" />
      <Counter pay="coin" />
    </div>
  );
}
