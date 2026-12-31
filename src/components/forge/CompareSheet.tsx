import { Hammer } from 'lucide-react';
import { useMemo } from 'react';
import { openSlots } from '@/data/features';
import { dismantleValue, gradeOf, PARTS, type Equip } from '@/data/equipment';
import { play } from '@/core/sound';
import { equipDelta, useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { HeroPortrait } from '../ui/HeroPortrait';
import { LockedSlot } from '../ui/LockedSlot';
import { Sheet } from '../ui/Sheet';
import { Delta, Num } from '../ui/bits';
import { CompareTable, EquipFace } from './equipView';

/** 새 장비 획득 시 반드시 [장착] 또는 [즉시 분해]를 고르게 하는 비교 시트 */
export function CompareSheet({ item }: { item: Equip }) {
  const gear = useGame((s) => s.gear);
  const heroes = useGame((s) => s.presets.stage.heroes);
  const slot = useGame((s) => s.selectedSlot);
  const open = useGame((s) => openSlots(s.unlocked));
  const autoOn = useGame((s) => s.autoForge.on);
  const { selectSlot, equipPending, dismantlePending, setAutoForge } = useGame.getState();
  // 슬롯 5개의 전투력 변화를 한꺼번에 보여 준다. 장비가 같으면 다시 계산하지 않는다.
  const deltas = useMemo(() => {
    const s = useGame.getState();
    return gear.map((_, i) => equipDelta(s, i, item));
  }, [gear, item]);

  const before = gear[slot]?.items[item.part];
  const enhance = gear[slot]?.enhance[item.part] ?? 0;
  const delta = deltas[slot] ?? 0;
  const scrap = dismantleValue(item);
  const oldScrap = before ? dismantleValue(before) : null;
  const grade = gradeOf(item.grade);

  return (
    <Sheet
      title={
        <>
          새 {PARTS[item.part].name} 획득
        </>
      }
      onClose={() => undefined}
      dismissible={false}
      footer={
        <div className="flex gap-2">
          <Button
            size="lg"
            className="flex-1 flex-col !gap-1"
            variant={delta > 0 ? 'secondary' : 'primary'}
            sfx={null}
            onClick={() => {
              play('scrap');
              dismantlePending();
            }}
          >
            즉시 분해
            <span className="flex items-center gap-1.5 text-xs font-semibold opacity-90">
              <GameIcon name="gold" size={13} />
              <Num value={scrap.gold} />
              <Hammer size={12} aria-label="화로 경험치" /> +{scrap.exp}
            </span>
          </Button>
          <Button
            size="lg"
            className="flex-1 flex-col !gap-1"
            variant={delta > 0 ? 'primary' : 'secondary'}
            sfx={null}
            data-tour="compare-equip"
            onClick={() => {
              play('equip');
              equipPending(slot);
            }}
          >
            {before ? '장착 후 기존 장비 분해' : `${slot + 1}번 슬롯에 장착`}
            <span className="flex items-center gap-1.5 text-xs font-semibold opacity-90">
              {oldScrap ? (
                <>
                  <GameIcon name="gold" size={13} />
                  <Num value={oldScrap.gold} />
                  <Hammer size={12} aria-label="화로 경험치" /> +{oldScrap.exp}
                </>
              ) : (
                '빈 부위에 바로 장착'
              )}
            </span>
          </Button>
        </div>
      }
    >
      <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: `linear-gradient(100deg, ${grade.deep}, #0e1321 85%)` }}>
        <EquipFace item={item} part={item.part} className="size-16 animate-pop" iconSize={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg leading-tight font-bold" style={{ color: grade.color }}>{item.name}</p>
          <p className="mt-0.5 text-[13px] text-bone-dim">{grade.name} 등급 · Lv.{item.level}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-bone-mute">전투력</p>
          <Delta value={delta} className="text-lg" />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-5 gap-1.5" role="group" aria-label="장착할 슬롯">
        {deltas.map((d, i) => {
          const hero = heroes[i];
          return (
            <button
              key={i}
              type="button"
              aria-pressed={i === slot}
              aria-label={`${i + 1}번 슬롯`}
              disabled={i >= open}
              onClick={() => {
                play('tap');
                selectSlot(i);
              }}
              className={`flex flex-col items-center gap-1 rounded-xl py-1.5 ${i === slot ? 'bg-soot-600' : 'bg-soot-800 hover:bg-soot-700'}`}
            >
              {i >= open ? <LockedSlot slot={i} className="size-10" /> : hero ? <HeroPortrait id={hero} className="size-10" /> : <span className="grid size-10 place-items-center rounded-[10px] bg-soot-950 text-bone-mute">{i + 1}</span>}
              {i < open ? <Delta value={d} className="text-xs" /> : <span className="text-xs text-bone-mute">잠김</span>}
            </button>
          );
        })}
      </div>

      <div className="mt-2">
        <CompareTable before={before} after={item} enhance={enhance} />
      </div>
      {enhance > 0 && <p className="mt-2 text-xs text-bone-mute">{slot + 1}번 슬롯의 강화 +{enhance}이 양쪽 수치에 반영되어 있습니다.</p>}
      {autoOn && (
        <Button size="sm" variant="quiet" className="mt-2 w-full" onClick={() => setAutoForge({ on: false })}>
          자동 벼리기 끄기
        </Button>
      )}
    </Sheet>
  );
}
