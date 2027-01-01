import { Check, Hammer } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { dismantleValue, gradeOf, KEEP_GRADE, PARTS, STASH_MAX, type Equip } from '@/data/equipment';
import { play } from '@/core/sound';
import { equipDeltas, spareItems, wearBest } from '@/engine/forge';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Delta, Num } from '../ui/bits';
import { EquipFace } from './equipView';
import { GearCompare, useDeltas } from './GearCompare';

/** 보관함을 가장 좋게 나눠 입혔을 때의 결과. 장비가 그대로면 다시 계산하지 않는다. */
export function useBest() {
  const stash = useGame((s) => s.stash);
  const gear = useGame((s) => s.gear);
  return useMemo(() => wearBest({ ...useGame.getState(), stash, gear }), [stash, gear]);
}

/** 보관함의 장비를 가장 어울리는 슬롯에 한 번에 끼운다. 내려온 장비는 보관함에 남는다. */
export function BestButton() {
  const best = useBest();
  return (
    <Button
      size="lg"
      variant="primary"
      className="flex-1 flex-col !gap-0.5 !px-1"
      sfx={null}
      disabled={!best}
      onClick={() => {
        const done = useGame.getState().equipBest();
        play(done ? 'equip' : 'error');
        if (done) useUi.getState().toast(`장비 ${done.count}개를 갈아 끼웠습니다.`, 'good');
      }}
    >
      추천 장착
      <span className="flex items-center gap-1 text-xs font-semibold">{best ? <>{best.count}개 · 전투력 ▲<Num value={best.gain} /></> : '더 강한 장비 없음'}</span>
    </Button>
  );
}

/** 보관한 장비 한 개. 끼고 있던 장비는 분해하지 않고 보관함과 맞바꾼다. */
function StoredSheet({ item, onClose }: { item: Equip; onClose: () => void }) {
  const slot = useGame((s) => s.selectedSlot);
  const before = useGame((s) => s.gear[s.selectedSlot]?.items[item.part]);
  const deltas = useDeltas(item);
  const scrap = dismantleValue(item);
  const up = (deltas[slot] ?? 0) > 0;
  return (
    <Sheet
      title={`보관한 ${PARTS[item.part].name}`}
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <Button
            size="lg" className="flex-1 flex-col !gap-1" variant={up ? 'secondary' : 'primary'} sfx={null}
            onClick={() => {
              play('scrap');
              useGame.getState().dismantleStored([item.id]);
              onClose();
            }}
          >
            분해
            <span className="flex items-center gap-1.5 text-xs font-semibold opacity-90">
              <GameIcon name="gold" size={13} /><Num value={scrap.gold} />
              <Hammer size={12} aria-label="화로 경험치" /> +{scrap.exp}
            </span>
          </Button>
          <Button
            size="lg" className="flex-1 flex-col !gap-1" variant={up ? 'primary' : 'secondary'} sfx={null}
            onClick={() => {
              play(useGame.getState().equipStored(item.id, slot) ? 'equip' : 'error');
              onClose();
            }}
          >
            {slot + 1}번 슬롯에 장착
            <span className="text-xs font-semibold opacity-90">{before ? '끼던 장비는 보관함으로' : '빈 부위에 바로 장착'}</span>
          </Button>
        </div>
      }
    >
      <GearCompare item={item} deltas={deltas} />
    </Sheet>
  );
}

export function StashSheet({ onClose }: { onClose: () => void }) {
  const stash = useGame((s) => s.stash);
  const gear = useGame((s) => s.gear);
  const [picked, setPicked] = useState<string | null>(null);
  /** 일괄 분해에서 고른 장비. null이면 고르는 중이 아니다 */
  const [chosen, setChosen] = useState<ReadonlySet<string> | null>(null);
  /** 쓸 일이 없어진 전설 이상. 미리 골라 두지는 않고, 한 번에 고를 수 있게만 한다 */
  const [rare, setRare] = useState<readonly string[]>([]);
  useEffect(() => {
    useGame.getState().seeStash();
    return () => useGame.getState().seeStash();
  }, []);
  // 강해지는 장비가 앞에, 그다음은 높은 등급이 앞에 온다.
  const rows = useMemo(() => {
    const s = { ...useGame.getState(), stash, gear };
    const deltas = equipDeltas(s, stash);
    const heroes = s.presets.stage.heroes;
    return stash
      .map((item, i) => {
        let best = { slot: s.selectedSlot, delta: 0 };
        deltas[i]?.forEach((delta, slot) => {
          if (heroes[slot] && delta > best.delta) best = { slot, delta };
        });
        return { item, ...best };
      })
      .sort((a, b) => b.delta - a.delta || b.item.grade - a.item.grade || b.item.level - a.item.level);
  }, [stash, gear]);
  const open = stash.find((x) => x.id === picked);
  if (open) return <StoredSheet item={open} onClose={() => setPicked(null)} />;

  const list = chosen ? stash.filter((x) => chosen.has(x.id)) : [];
  const gold = list.reduce((sum, x) => sum + dismantleValue(x).gold, 0);
  return (
    <Sheet
      title={<>장비 보관함 <span className="ml-1 font-sans text-[13px] font-semibold text-bone-mute">{stash.length}/{STASH_MAX}</span></>}
      onClose={onClose}
      footer={
        chosen ? (
          <div className="flex gap-2">
            <Button size="lg" className="flex-1" onClick={() => setChosen(null)}>취소</Button>
            <Button
              size="lg" variant="primary" className="flex-[1.6] flex-col !gap-0.5" sfx={null} disabled={list.length === 0}
              onClick={() => {
                const done = useGame.getState().dismantleStored(list.map((x) => x.id));
                play(done ? 'scrap' : 'error');
                setChosen(null);
              }}
            >
              {list.length}개 분해
              <span className="flex items-center gap-1 text-xs font-semibold"><GameIcon name="gold" size={13} /><Num value={gold} /></span>
            </Button>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button size="lg" className="flex-1" disabled={stash.length === 0} onClick={() => {
              const s = useGame.getState();
              setChosen(new Set(spareItems(s).map((x) => x.id)));
              setRare(spareItems(s, Infinity).filter((x) => x.grade >= KEEP_GRADE).map((x) => x.id));
            }}>일괄 분해</Button>
            <BestButton />
          </div>
        )
      }
    >
      <p className="text-[13px] text-bone-dim">
        {chosen
          ? '끼워도 강해지지 않는 장비를 골라 두었습니다. 눌러서 넣거나 빼세요. 전설 이상은 직접 골라야 합니다.'
          : stash.length === 0 ? '보관한 장비가 없습니다. 여러 개씩 단조하거나 자동으로 단조하면 남길 장비가 여기에 모입니다.' : '▲는 가장 어울리는 슬롯에 끼웠을 때 오르는 전투력입니다.'}
      </p>
      {chosen && rare.length > 0 && (
        <Button size="sm" className="mt-2 w-full" disabled={rare.every((id) => chosen.has(id))} onClick={() => setChosen(new Set([...chosen, ...rare]))}>
          쓸 일 없는 전설 이상 {rare.length}개도 고르기
        </Button>
      )}
      <ul className="mt-3 grid grid-cols-6 gap-1.5">
        {rows.map(({ item, slot, delta }) => {
          const on = chosen?.has(item.id) ?? false;
          return (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={chosen ? on : undefined}
                aria-label={`${gradeOf(item.grade).name} ${item.name} Lv.${item.level}`}
                onClick={() => {
                  play('tap');
                  if (chosen) {
                    const next = new Set(chosen);
                    if (!next.delete(item.id)) next.add(item.id);
                    setChosen(next);
                    return;
                  }
                  if (delta > 0) useGame.getState().selectSlot(slot);
                  setPicked(item.id);
                }}
                className={`relative block w-full text-center ${chosen && !on ? 'opacity-45' : ''}`}
              >
                <EquipFace item={item} part={item.part} className="aspect-square w-full" iconSize="62%" />
                {on && <span className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-ember-deep text-white"><Check size={13} aria-hidden="true" /></span>}
                <span className="mt-0.5 block truncate text-[11px] leading-4">{delta > 0 ? <Delta value={delta} /> : <span className="text-bone-mute">Lv.{item.level}</span>}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
