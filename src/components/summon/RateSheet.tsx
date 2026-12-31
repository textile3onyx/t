import { useState } from 'react';
import { RARITIES, RARITY, SUMMON_POOL } from '@/data/heroes';
import { BANNERS, SUMMON_TABLE, SUMMON_THRESHOLDS, summonLevel, summonRow } from '@/data/summon';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { Sheet } from '../ui/Sheet';

/** 레벨 1~10의 확률을 한 장에 보여 주고, 고른 레벨의 영웅별 확률을 아래에 푼다. */
export function RateSheet({ onClose }: { onClose: () => void }) {
  const count = useGame((s) => s.summonCount);
  const level = summonLevel(count);
  const [view, setView] = useState(level);
  const row = summonRow(view);
  return (
    <Sheet title="소환 레벨별 확률" onClose={onClose}>
      <table className="w-full text-right text-[13px] max-[359px]:text-[11px]">
        <thead>
          <tr>
            <th className="py-1.5 pl-2 text-left text-xs max-[359px]:pl-1 font-semibold text-bone-mute">레벨</th>
            {RARITIES.map((r) => <th key={r} className="pr-1 font-display font-extrabold" style={{ color: RARITY[r].color }}>{r}</th>)}
          </tr>
        </thead>
        <tbody>
          {SUMMON_TABLE.map((rates, i) => {
            const lv = i + 1;
            return (
              <tr key={lv} className={`cursor-pointer border-t border-soot-700 ${lv === view ? 'bg-soot-700' : 'hover:bg-soot-800'}`} onClick={() => { play('tap'); setView(lv); }}>
                <th className="py-1 pl-2 text-left font-bold max-[359px]:pl-1">
                  <button type="button" aria-pressed={lv === view} className="min-h-7 whitespace-nowrap">Lv.{lv}{lv === level && <span className="ml-1 text-xs text-ember max-[359px]:ml-0.5 max-[359px]:text-[10px]">현재</span>}</button>
                </th>
                {rates.map((p, k) => <td key={k} className={`pr-1 tabular-nums ${p === 0 ? 'text-soot-600' : k >= 3 ? 'font-bold' : 'text-bone-dim'}`}>{p === 0 ? '-' : `${p}%`}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>

      <h3 className="mt-4 flex items-baseline justify-between font-display text-base font-bold">
        Lv.{view} 영웅별 확률
        <span className="font-sans text-xs font-medium text-bone-mute">누적 {(SUMMON_THRESHOLDS[view - 1] ?? 0).toLocaleString('en-US')}회부터</span>
      </h3>
      <ul className="mt-2 space-y-1.5">
        {RARITIES.map((r, i) => {
          const rate = row[i] ?? 0;
          return (
            <li key={r} className="oriental-card px-3 py-2">
              <p className="flex items-baseline justify-between text-sm font-bold">
                <span style={{ color: RARITY[r].color }}>{r} {RARITY[r].label}</span>
                <span>{rate === 0 ? <span className="text-[13px] font-semibold text-bone-mute">나오지 않음</span> : `각 ${(rate / SUMMON_POOL[r].length).toFixed(4)}%`}</span>
              </p>
              <p className="mt-0.5 text-[13px] text-bone-dim">{SUMMON_POOL[r].map((h) => h.name).join(', ')}</p>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[13px] text-bone-mute">
        지금까지 {count.toLocaleString('en-US')}회 소환했습니다. 확률은 한 장마다 따로 계산합니다. 생애 첫 10회 소환은 N 68%, UC 26%, R 6%로 고정됩니다. 픽업 소환도 같은 등급 확률을 쓰고, UR이 나오면 {BANNERS[0] ? BANNERS[0].share * 100 : 0}%는 픽업 영웅입니다.
      </p>
    </Sheet>
  );
}
