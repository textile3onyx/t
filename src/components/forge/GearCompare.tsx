import { useMemo } from 'react';
import { openSlots } from '@/data/features';
import { gradeOf, type Equip } from '@/data/equipment';
import { play } from '@/core/sound';
import { equipDeltas } from '@/engine/forge';
import { useGame } from '@/store/gameStore';
import { HeroPortrait } from '../ui/HeroPortrait';
import { LockedSlot } from '../ui/LockedSlot';
import { Delta } from '../ui/bits';
import { CompareTable, EquipFace } from './equipView';

/** 선택한 슬롯에 이 장비를 끼웠을 때의 전투력 변화. 장비가 같으면 다시 계산하지 않는다. */
export function useDeltas(item: Equip): number[] {
  const gear = useGame((s) => s.gear);
  return useMemo(() => equipDeltas({ ...useGame.getState(), gear }, [item])[0] ?? [], [gear, item]);
}

/** 장비 한 개를 다섯 슬롯과 견주는 본문. 새 장비 창과 보관함이 함께 쓴다. */
export function GearCompare({ item, deltas }: { item: Equip; deltas: number[] }) {
  const gear = useGame((s) => s.gear);
  const heroes = useGame((s) => s.presets.stage.heroes);
  const slot = useGame((s) => s.selectedSlot);
  const open = useGame((s) => openSlots(s.unlocked));
  const enhance = gear[slot]?.enhance[item.part] ?? 0;
  const grade = gradeOf(item.grade);
  return (
    <>
      <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: `linear-gradient(100deg, ${grade.deep}, #0e1321 85%)` }}>
        <EquipFace item={item} part={item.part} className="size-16 animate-pop" iconSize={36} />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg leading-tight font-bold break-keep" style={{ color: grade.color }}>{item.name}</p>
          <p className="mt-0.5 text-[13px] text-bone-dim">{grade.name} 등급 · Lv.{item.level}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-bone-mute">전투력</p>
          <Delta value={deltas[slot] ?? 0} className="text-lg" />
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
                useGame.getState().selectSlot(i);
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
        <CompareTable before={gear[slot]?.items[item.part]} after={item} enhance={enhance} />
      </div>
      {enhance > 0 && <p className="mt-2 text-xs text-bone-mute">{slot + 1}번 슬롯의 강화 +{enhance}이 양쪽 수치에 반영되어 있습니다.</p>}
    </>
  );
}
