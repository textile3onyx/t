import { Archive } from 'lucide-react';
import type { ForgeRun } from '@/engine/forge';
import { gradeOf } from '@/data/equipment';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Num } from '../ui/bits';
import { EquipFace } from './equipView';
import { BestButton, useBest } from './StashSheet';

/** 여러 개를 한 번에 단조한 결과. 남긴 장비는 이미 보관함에 있고 나머지는 분해가 끝났다. */
export function ResultSheet({ run, count, onAgain, onStash, onClose }: { run: ForgeRun; count: number; onAgain: () => void; onStash: () => void; onClose: () => void }) {
  const box = useGame((s) => s.box);
  const best = useBest();
  const kept = run.opened.filter((x) => x.kept).length;
  const rows = [...run.opened].sort((a, b) => Number(b.kept) - Number(a.kept) || b.item.grade - a.item.grade);
  const next = Math.min(count, box);
  return (
    <Sheet
      title="단조 결과"
      onClose={onClose}
      footer={
        <div className="flex gap-2">
          <Button size="lg" variant={best ? 'secondary' : 'primary'} className="flex-1 flex-col !gap-0.5 !px-1" sfx={null} disabled={box < 1} onClick={onAgain}>
            {next > 0 ? `${next}개 더 단조` : '보따리 없음'}
            <span className="flex items-center gap-1 text-xs font-semibold"><GameIcon name="box" size={14} />{box.toLocaleString('en-US')}</span>
          </Button>
          {best ? <BestButton /> : (
            <Button size="lg" className="flex-1" onClick={onStash}><Archive size={17} aria-hidden="true" />보관함 보기</Button>
          )}
        </div>
      }
    >
      <p className="text-sm">
        <b>{run.opened.length}개</b>를 단조해 {kept === run.opened.length ? '모두 보관함에 넣었습니다.' : kept > 0 ? <><b className="text-patina">{kept}개</b>를 보관함에 넣고 나머지는 분해했습니다.</> : '모두 분해했습니다.'}
      </p>
      {run.gold > 0 && <p className="mt-1 flex items-center gap-1 text-[13px] text-bone-dim"><GameIcon name="gold" size={14} /><b className="text-bone">+<Num value={run.gold} /></b></p>}
      {run.full && <p className="mt-2 rounded-lg bg-[#4a1a1c] px-3 py-2 text-[13px] text-[#ffd9d4]">보관함이 가득 차서 멈췄습니다. 쓰지 않는 장비를 분해해 주세요.</p>}
      <ul className="mt-3 grid grid-cols-6 gap-1.5">
        {rows.map(({ item, kept: keep }) => (
          <li key={item.id} className={`animate-pop text-center ${keep ? '' : 'opacity-40'}`}>
            <EquipFace item={item} part={item.part} className="aspect-square w-full" iconSize="62%" />
            <span className="mt-0.5 block truncate text-[11px] leading-4 font-bold" style={{ color: gradeOf(item.grade).color }}>{gradeOf(item.grade).name}</span>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
