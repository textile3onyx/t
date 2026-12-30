import { REWARD_KEYS, REWARD_NAME, type Reward, type RewardKey } from '@/data/rewards';
import { killGold } from '@/data/stages';
import { useGame } from '@/store/gameStore';
import { GameIcon, type CurrencyIcon } from './GameIcon';
import { useFormat } from './bits';

const ICON: Record<RewardKey, CurrencyIcon> = {
  kills: 'gold', dia: 'dia', ticket: 'ticket', box: 'box', stone: 'stone', scroll: 'scroll', memory: 'memory', haste: 'haste',
  pickup: 'pickup', relicTicket: 'relicTicket', coin: 'duel', essence: 'essence', guildCoin: 'guildCoin', key: 'key', pickSR: 'pickSR', pickSSR: 'pickSSR', pickUR: 'pickUR',
};

export interface RewardItem {
  key: RewardKey;
  icon: CurrencyIcon;
  name: string;
  amount: number;
}

/** 보상 꾸러미를 아이콘과 실제 수량으로 푼다. 골드는 현재 스테이지 기준으로 환산한다. */
export function useRewardItems(reward: Reward): RewardItem[] {
  const stage = useGame((s) => s.stage);
  return REWARD_KEYS.flatMap((key) => {
    const n = reward[key] ?? 0;
    return n > 0 ? [{ key, icon: ICON[key], name: REWARD_NAME[key], amount: key === 'kills' ? Math.ceil(n * killGold(stage)) : n }] : [];
  });
}

/** 한 줄로 늘어놓는 작은 보상 표시 */
export function RewardLine({ reward, size = 15, className = '' }: { reward: Reward; size?: number; className?: string }) {
  const items = useRewardItems(reward);
  const f = useFormat();
  return (
    <span className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 font-bold ${className}`}>
      {items.map((i) => (
        <span key={i.key} className="flex items-center gap-1 whitespace-nowrap">
          <GameIcon name={i.icon} size={size} />
          <span className="sr-only">{i.name}</span>
          {f(i.amount)}
        </span>
      ))}
    </span>
  );
}

/** 칸으로 늘어놓는 큰 보상 표시 */
export function RewardTiles({ reward, className = '' }: { reward: Reward; className?: string }) {
  const items = useRewardItems(reward);
  const f = useFormat();
  return (
    <ul className={`flex flex-wrap justify-center gap-2 ${className}`}>
      {items.map((i, n) => (
        <li key={i.key} className="flex w-[74px] animate-pop flex-col items-center gap-1 rounded-xl bg-soot-950/70 px-1 py-2.5" style={{ animationDelay: `${n * 45}ms`, animationFillMode: 'backwards' }}>
          <GameIcon name={i.icon} size={30} />
          <span className="text-[15px] leading-none font-extrabold">{f(i.amount)}</span>
          <span className="text-xs leading-none text-bone-dim">{i.name}</span>
        </li>
      ))}
    </ul>
  );
}
