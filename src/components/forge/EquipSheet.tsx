import { ENHANCE_BONUS, ENHANCE_CAP, enhanceCost, enhanceMult, PARTS, type PartId } from '@/data/equipment';
import { MOD_LABEL } from '@/data/mods';
import { formatPercent } from '@/lib/format';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { RepeatButton } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Num } from '../ui/bits';
import { EquipFace, equipTitle, FLAT } from './equipView';

function EnhanceButton({ slot, part, count }: { slot: number; part: PartId; count: number }) {
  const level = useGame((s) => s.gear[slot]?.enhance[part] ?? 0);
  const stone = useGame((s) => s.stone);
  const gold = useGame((s) => s.gold);
  const enhance = useGame((s) => s.enhance);
  const cost = enhanceCost(level, count);
  const lack = stone < cost.stone || gold < cost.gold;
  return (
    <RepeatButton
      size="lg"
      variant={count === 1 ? 'primary' : 'secondary'}
      className="flex-1 flex-col !gap-1"
      disabled={lack || level + count > ENHANCE_CAP}
      onPress={() => {
        const ok = enhance(slot, part, count);
        play(ok ? 'level' : 'error');
        return ok;
      }}
    >
      강화 +{count}
      <span className="flex items-center gap-1.5 text-xs font-semibold">
        <GameIcon name="stone" size={13} />
        <span className={stone < cost.stone ? 'text-blood' : ''}><Num value={cost.stone} /></span>
        <GameIcon name="gold" size={13} />
        <span className={gold < cost.gold ? 'text-blood' : ''}><Num value={cost.gold} /></span>
      </span>
    </RepeatButton>
  );
}

export function EquipSheet({ slot, part, onClose }: { slot: number; part: PartId; onClose: () => void }) {
  const gear = useGame((s) => s.gear[slot]);
  const stone = useGame((s) => s.stone);
  const item = gear?.items[part];
  const level = gear?.enhance[part] ?? 0;
  const mult = enhanceMult(level);
  return (
    <Sheet
      title={`${slot + 1}번 슬롯 ${PARTS[part].name}`}
      onClose={onClose}
      footer={
        <>
          <p className="mb-2 flex items-center justify-between text-[13px] text-bone-dim">
            <span className="flex items-center gap-1.5"><GameIcon name="stone" size={15} /> 보유 강화석 <b className="text-bone"><Num value={stone} /></b></span>
            <span>1강마다 +{Math.round(ENHANCE_BONUS * 100)}%</span>
          </p>
          <div className="flex gap-2">
            <EnhanceButton slot={slot} part={part} count={10} />
            <EnhanceButton slot={slot} part={part} count={1} />
          </div>
        </>
      }
    >
      <div className="flex items-center gap-3">
        <EquipFace item={item} part={part} className="size-16" iconSize={36} />
        <div className="min-w-0">
          <p className="truncate font-display text-base font-bold">{item ? equipTitle(item) : '비어 있음'}</p>
          <p className="mt-1 text-[13px] text-bone-dim">
            강화 <b className="text-ember">+{level}</b> · 주 능력치 {Math.round(mult * 100)}%
          </p>
        </div>
      </div>
      {item ? (
        <dl className="mt-3 text-sm">
          {FLAT.filter(({ key }) => item[key] > 0).map(({ key, label }) => (
            <div key={key} className="flex justify-between border-t border-soot-700 py-1.5">
              <dt className="font-semibold">{label}</dt>
              <dd className="font-bold"><Num value={item[key] * mult} /></dd>
            </div>
          ))}
          {item.subs.map((s) => (
            <div key={s.key} className="flex justify-between border-t border-soot-700 py-1.5">
              <dt className="text-bone-dim">{MOD_LABEL[s.key]}</dt>
              <dd className="font-bold">+{formatPercent(s.value)}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-sm text-bone-dim">도깨비 보따리를 열어 장비를 장착하세요. 강화는 미리 해 둘 수 있습니다.</p>
      )}
      <p className="mt-3 text-[13px] leading-relaxed text-bone-mute">장비와 강화는 {slot + 1}번 출격 슬롯에 남습니다. 영웅을 바꿔도 그대로 이어집니다.</p>
    </Sheet>
  );
}
