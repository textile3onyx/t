import { Check, Hammer } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { dismantleValue, gradeOf, GRADES, PARTS, STASH_MAX, type Equip } from '@/data/equipment';
import { play } from '@/core/sound';
import { equipDeltas, wearBest } from '@/engine/forge';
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
  useEffect(() => {
    useGame.getState().seeStash();
    return () => useGame.getState().seeStash();
  }, []);
  // 등급별로 나누고, 같은 등급에서는 강해지는 장비가 앞에 온다.
  const groups = useMemo(() => {
    const s = { ...useGame.getState(), stash, gear };
    const deltas = equipDeltas(s, stash);
    const heroes = s.presets.stage.heroes;
    const rows = stash.map((item, i) => {
      let best = { slot: s.selectedSlot, delta: 0 };
      deltas[i]?.forEach((delta, slot) => {
        if (heroes[slot] && delta > best.delta) best = { slot, delta };
      });
      return { item, ...best };
    });
    return GRADES.map((g, grade) => ({
      name: g.name, color: g.color, grade,
      rows: rows.filter((x) => x.item.grade === grade).sort((a, b) => b.delta - a.delta || b.item.level - a.item.level),
    })).filter((g) => g.rows.length > 0).reverse();
  }, [stash, gear]);
  const open = stash.find((x) => x.id === picked);
  if (open) return <StoredSheet item={open} onClose={() => setPicked(null)} />;

  const list = chosen ? stash.filter((x) => chosen.has(x.id)) : [];
  const stronger = chosen ? groups.reduce((sum, g) => sum + g.rows.filter((x) => x.delta > 0 && chosen.has(x.item.id)).length, 0) : 0;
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
            <Button size="lg" className="flex-1" disabled={stash.length === 0} onClick={() => setChosen(new Set())}>일괄 분해</Button>
            <BestButton />
          </div>
        )
      }
    >
      <p className="text-[13px] text-bone-dim">
        {chosen
          ? '등급을 누르면 그 등급을 모두 고릅니다. 장비를 하나씩 눌러 넣거나 뺄 수도 있습니다.'
          : stash.length === 0 ? '보관한 장비가 없습니다. 여러 개씩 단조하거나 자동으로 단조하면 여기에 모입니다.' : '▲는 가장 어울리는 슬롯에 끼웠을 때 오르는 전투력입니다.'}
      </p>
      {chosen && (
        <div className="mt-2 flex gap-1" role="group" aria-label="등급별로 고르기">
          {[...groups].reverse().map((g) => {
            const on = g.rows.every((x) => chosen.has(x.item.id));
            return (
              <button
                key={g.grade}
                type="button"
                aria-pressed={on}
                aria-label={`${g.name} ${g.rows.length}개 모두 고르기`}
                onClick={() => {
                  play('tap');
                  const next = new Set(chosen);
                  for (const { item } of g.rows) if (on) next.delete(item.id); else next.add(item.id);
                  setChosen(next);
                }}
                className="flex min-h-11 flex-1 flex-col items-center justify-center rounded-lg text-[13px] leading-tight font-bold"
                style={on ? { background: g.color, color: '#0c111e' } : { background: '#0b0f1c', color: g.color }}
              >
                {g.name}<span className="text-[11px] font-semibold">{g.rows.length}</span>
              </button>
            );
          })}
        </div>
      )}
      {stronger > 0 && <p className="mt-2 rounded-lg bg-[#4a1a1c] px-3 py-2 text-[13px] text-[#ffd9d4]">고른 장비 가운데 {stronger}개는 지금 낀 장비보다 강합니다. 취소하고 [추천 장착]부터 누르면 안전합니다.</p>}
      {groups.map((g) => (
        <section key={g.grade} className="mt-3">
          <h3 className="text-[13px] font-bold" style={{ color: g.color }}>{g.name} <span className="text-bone-mute">{g.rows.length}</span></h3>
          <ul className="mt-1 grid grid-cols-6 gap-1.5">
            {g.rows.map(({ item, slot, delta }) => {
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
                    className={`relative block w-full text-center ${chosen && chosen.size > 0 && !on ? 'opacity-45' : ''}`}
                  >
                    <EquipFace item={item} part={item.part} className="aspect-square w-full" iconSize="62%" />
                    {on && <span className="absolute top-0.5 right-0.5 grid size-5 place-items-center rounded-full bg-ember-deep text-white"><Check size={13} aria-hidden="true" /></span>}
                    <span className="mt-0.5 block text-[11px] leading-4 tracking-tight whitespace-nowrap [@media(max-width:389px)]:text-[10px]">{delta > 0 ? <Delta value={delta} /> : <span className="text-bone-mute">Lv.{item.level}</span>}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </Sheet>
  );
}
