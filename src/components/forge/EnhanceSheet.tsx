import { ENHANCE_BONUS, ENHANCE_CAP, enhanceCost, gradeOf, PART_IDS, PARTS, type PartId } from '@/data/equipment';
import { play } from '@/core/sound';
import { useHeroName } from '@/hooks/useHeroName';
import { useGame } from '@/store/gameStore';
import { RepeatButton } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Num } from '../ui/bits';
import { EquipFace } from './equipView';

/** 지금 재화로 올릴 수 있는 부위 중 강화 레벨이 가장 낮은 곳 */
function cheapest(slot: number): PartId | null {
  const s = useGame.getState();
  let best: PartId | null = null;
  let low = Infinity;
  for (const part of PART_IDS) {
    const level = s.gear[slot]?.enhance[part] ?? 0;
    const cost = enhanceCost(level, 1);
    if (level < low && level < ENHANCE_CAP && s.stone >= cost.stone && s.gold >= cost.gold) {
      best = part;
      low = level;
    }
  }
  return best;
}

function PartRow({ slot, part }: { slot: number; part: PartId }) {
  const item = useGame((s) => s.gear[slot]?.items[part]);
  const level = useGame((s) => s.gear[slot]?.enhance[part] ?? 0);
  const stone = useGame((s) => s.stone);
  const gold = useGame((s) => s.gold);
  const enhance = useGame((s) => s.enhance);
  const cost = enhanceCost(level, 1);
  const maxed = level >= ENHANCE_CAP;
  return (
    <li className="flex items-center gap-3 rounded-xl bg-soot-800 p-2">
      <EquipFace item={item} part={part} className="size-11" iconSize={25} />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-1.5 text-sm font-bold">
          {PARTS[part].name} <span className="text-ember">+{level}</span>
          {item && <span className="truncate text-xs font-semibold" style={{ color: gradeOf(item.grade).color }}>{gradeOf(item.grade).name} Lv.{item.level}</span>}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold">
          <GameIcon name="stone" size={14} /><span className={stone < cost.stone ? 'text-blood' : 'text-bone-dim'}><Num value={cost.stone} /></span>
          <GameIcon name="gold" size={14} className="ml-1" /><span className={gold < cost.gold ? 'text-blood' : 'text-bone-dim'}><Num value={cost.gold} /></span>
        </p>
      </div>
      <RepeatButton
        variant="primary"
        className="w-[72px] shrink-0 !px-0"
        disabled={maxed || stone < cost.stone || gold < cost.gold}
        aria-label={`${PARTS[part].name} 강화`}
        onPress={() => {
          const ok = enhance(slot, part, 1);
          play(ok ? 'enhance' : 'error');
          return ok;
        }}
      >
        {maxed ? '최대' : '+1 강화'}
      </RepeatButton>
    </li>
  );
}

/** 선택한 출격 슬롯의 여섯 부위를 한자리에서 강화한다. */
export function EnhanceSheet({ slot, onClose }: { slot: number; onClose: () => void }) {
  const hero = useGame((s) => s.presets.stage.heroes[slot]);
  const stone = useGame((s) => s.stone);
  const gold = useGame((s) => s.gold);
  const can = useGame((s) => s.gear[slot] !== undefined) && cheapest(slot) !== null;
  const nameOf = useHeroName();
  return (
    <Sheet
      title={`${slot + 1}번 슬롯 강화${hero ? ` · ${nameOf(hero)}` : ''}`}
      onClose={onClose}
      footer={
        <>
          <p className="mb-2 flex items-center gap-1.5 text-[13px] text-bone-dim">
            <GameIcon name="stone" size={16} /><span className="sr-only">강화석</span><b className="text-bone"><Num value={stone} /></b>
            <GameIcon name="gold" size={16} className="ml-2" /><span className="sr-only">골드</span><b className="text-bone"><Num value={gold} /></b>
            <span className="ml-auto">1강마다 주 능력치 +{Math.round(ENHANCE_BONUS * 100)}%</span>
          </p>
          <RepeatButton
            size="lg"
            variant="primary"
            className="w-full"
            disabled={!can}
            onPress={() => {
              const part = cheapest(slot);
              const ok = part !== null && useGame.getState().enhance(slot, part, 1);
              play(ok ? 'enhance' : 'error');
              return ok;
            }}
          >
            {can ? '낮은 부위부터 강화' : '강화석이나 골드가 모자랍니다'}
          </RepeatButton>
        </>
      }
    >
      <ul className="space-y-1.5">{PART_IDS.map((p) => <PartRow key={p} slot={slot} part={p} />)}</ul>
      <p className="mt-3 text-[13px] leading-relaxed text-bone-mute">강화는 장비가 아니라 {slot + 1}번 슬롯에 남습니다. 비어 있는 부위도 미리 올려 둘 수 있습니다. 버튼을 누르고 있으면 계속 강화합니다.</p>
    </Sheet>
  );
}
