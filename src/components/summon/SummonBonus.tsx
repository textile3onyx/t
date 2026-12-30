import { ChevronRight } from 'lucide-react';
import { RARITY } from '@/data/heroes';
import { MILEAGE, SUMMON_LEVEL_REWARDS, summonLevel } from '@/data/summon';
import { showGain } from '@/hooks/navigate';
import { useGame, type SummonResult } from '@/store/gameStore';
import type { PickRarity } from '@/store/types';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { RewardLine } from '../ui/rewardView';
import { Bar } from '../ui/bits';

const PICK_ICON = { SR: 'pickSR', SSR: 'pickSSR', UR: 'pickUR' } as const;

/** 소환 레벨 보상, 확정 소환권, 마일리지 천장 */
export function SummonBonus({ onResults }: { onResults: (list: SummonResult[] | null) => void }) {
  const count = useGame((s) => s.summonCount);
  const claimed = useGame((s) => s.summonClaimed);
  const picks = useGame((s) => s.picks);
  const mileage = useGame((s) => s.mileage);
  const { claimSummonLevel, usePick, useMileage } = useGame.getState();
  const level = summonLevel(count);
  const reward = SUMMON_LEVEL_REWARDS[claimed];
  const ready = claimed < level - 1;
  const next = MILEAGE.find((m) => mileage < m.cost) ?? MILEAGE.at(-1);
  const owned = (['SR', 'SSR', 'UR'] as const).filter((r) => picks[r] > 0);
  return (
    <div className="mt-2 space-y-1.5">
      {owned.map((r: PickRarity) => (
        <button key={r} type="button" onClick={() => onResults(usePick(r))} className="flex min-h-14 w-full items-center gap-3 rounded-xl bg-[linear-gradient(100deg,#4a2c10,#211a22_80%)] px-3 text-left">
          <GameIcon name={PICK_ICON[r]} size={30} />
          <span className="min-w-0 flex-1 text-sm font-bold"><span style={{ color: RARITY[r].color }}>{r}</span> 확정 소환권 {picks[r]}장</span>
          <span className="flex items-center text-[13px] font-extrabold text-gold">사용<ChevronRight size={16} aria-hidden="true" /></span>
        </button>
      ))}
      {reward && (
        <div className="flex items-center gap-3 rounded-xl bg-soot-850 py-2 pr-2 pl-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold">소환 Lv.{claimed + 2} 달성 보상</p>
            <RewardLine reward={reward} size={15} className="mt-0.5 text-[13px]" />
          </div>
          <Button variant={ready ? 'primary' : 'secondary'} className="w-[76px] shrink-0 !px-0" sfx={null} disabled={!ready} onClick={() => showGain(claimSummonLevel(), '소환 레벨 보상')}>{ready ? '받기' : `Lv.${claimed + 2}`}</Button>
        </div>
      )}
      <div className="rounded-xl bg-soot-850 px-3 py-2.5">
        <p className="flex items-center gap-1.5 text-sm font-bold">
          <GameIcon name="mileage" size={18} />소환 마일리지 {mileage.toLocaleString('en-US')}
          <span className="ml-auto text-xs font-medium text-bone-mute">소환 1회마다 1점</span>
        </p>
        {next && <Bar value={mileage / next.cost} color={RARITY[next.rarity].color} className="mt-1.5 h-2" label={`${next.rarity} 확정까지`} />}
        <div className="mt-2 flex gap-1.5">
          {MILEAGE.map((m) => (
            <Button key={m.rarity} size="sm" className="min-h-11 flex-1 flex-col !gap-0.5 !px-1" sfx={null} disabled={mileage < m.cost} onClick={() => onResults(useMileage(m.rarity))}>
              <span style={{ color: RARITY[m.rarity].color }}>{m.rarity} 확정</span>
              <span className="text-xs font-semibold">{m.cost.toLocaleString('en-US')}점</span>
            </Button>
          ))}
        </div>
      </div>
    </div>
  );
}
