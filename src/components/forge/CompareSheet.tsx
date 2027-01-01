import { Archive, Hammer } from 'lucide-react';
import { dismantleValue, PARTS, STASH_MAX, type Equip } from '@/data/equipment';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Num } from '../ui/bits';
import { GearCompare, useDeltas } from './GearCompare';

/** 새 장비를 보여 주고 장착·분해·보관 가운데 하나를 고르게 하는 창 */
export function CompareSheet({ item }: { item: Equip }) {
  const slot = useGame((s) => s.selectedSlot);
  const before = useGame((s) => s.gear[s.selectedSlot]?.items[item.part]);
  const autoOn = useGame((s) => s.autoForge.on);
  const stored = useGame((s) => s.stash.length);
  const { equipPending, dismantlePending, storePending, setAutoForge } = useGame.getState();
  const deltas = useDeltas(item);
  const delta = deltas[slot] ?? 0;
  const scrap = dismantleValue(item);
  const oldScrap = before ? dismantleValue(before) : null;

  return (
    <Sheet
      title={<>새 {PARTS[item.part].name} 획득</>}
      onClose={() => undefined}
      dismissible={false}
      footer={
        <>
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
              className="flex-1 flex-col !gap-1 !px-2 whitespace-nowrap"
              variant={delta > 0 ? 'primary' : 'secondary'}
              sfx={null}
              data-tour="compare-equip"
              onClick={() => {
                play('equip');
                equipPending(slot);
              }}
            >
              {before ? '장착 후 기존 분해' : `${slot + 1}번 슬롯에 장착`}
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
          <div className="mt-1.5 flex gap-2">
            {autoOn && <Button size="sm" variant="quiet" className="flex-1" onClick={() => setAutoForge({ on: false })}>자동 단조 끄기</Button>}
            <Button size="sm" variant="quiet" className="flex-1" disabled={stored >= STASH_MAX} onClick={() => void storePending()}>
              <Archive size={14} aria-hidden="true" />{stored >= STASH_MAX ? '보관함이 가득 찼습니다' : '보관함에 넣기'}
            </Button>
          </div>
        </>
      }
    >
      <GearCompare item={item} deltas={deltas} />
    </Sheet>
  );
}
