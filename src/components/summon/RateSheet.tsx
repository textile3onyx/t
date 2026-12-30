import { useState } from 'react';
import { RARITIES, RARITY, SUMMON_POOL } from '@/data/heroes';
import { SUMMON_MAX, SUMMON_THRESHOLDS, summonLevel, summonRow } from '@/data/summon';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';

export function RateSheet({ onClose }: { onClose: () => void }) {
  const count = useGame((s) => s.summonCount);
  const level = summonLevel(count);
  const [view, setView] = useState(level);
  const row = summonRow(view);
  return (
    <Sheet title="소환 확률" onClose={onClose}>
      <div className="flex items-center justify-between rounded-xl bg-soot-800 p-1">
        <Button size="sm" variant="quiet" disabled={view <= 1} onClick={() => setView(view - 1)}>이전</Button>
        <p className="font-bold">소환 레벨 {view}{view === level && <span className="ml-2 text-[13px] text-ember">현재</span>}</p>
        <Button size="sm" variant="quiet" disabled={view >= SUMMON_MAX} onClick={() => setView(view + 1)}>다음</Button>
      </div>
      <ul className="mt-2 space-y-1.5">
        {RARITIES.map((r, i) => {
          const rate = row[i] ?? 0;
          return (
            <li key={r} className="rounded-xl bg-soot-800 px-3 py-2.5">
              <p className="flex items-baseline justify-between">
                <span className="font-display text-base font-extrabold" style={{ color: RARITY[r].color }}>{r}</span>
                <span className="text-base font-extrabold">{rate === 0 ? <span className="text-sm font-semibold text-bone-mute">잠김</span> : `${rate}%`}</span>
              </p>
              <p className="mt-0.5 text-[13px] text-bone-dim">
                {SUMMON_POOL[r].map((h) => h.name).join(', ')}
                {rate > 0 && <span className="text-bone-mute"> (각 {(rate / SUMMON_POOL[r].length).toFixed(3)}%)</span>}
              </p>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] text-bone-mute">
        누적 {count.toLocaleString('en-US')}회. 소환 레벨 {view}은 누적 {(SUMMON_THRESHOLDS[view - 1] ?? 0).toLocaleString('en-US')}회부터 적용됩니다. 확률은 한 장마다 따로 계산하며, 도중에 레벨이 오르면 바로 반영됩니다.
      </p>
    </Sheet>
  );
}
