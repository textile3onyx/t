import { useState } from 'react';
import { ANVIL_MAX, anvilRow, GRADES } from '@/data/equipment';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { Sheet } from '../ui/Sheet';
import { Delta } from '../ui/bits';

const show = (n: number) => (n === 0 ? '-' : `${n}%`);

export function AnvilSheet({ onClose }: { onClose: () => void }) {
  const level = useGame((s) => s.anvilLevel);
  const opened = useGame((s) => s.boxesOpened);
  const [view, setView] = useState(level);
  const row = anvilRow(view);
  const next = anvilRow(Math.min(ANVIL_MAX, view + 1));
  return (
    <Sheet title="모루 등급별 확률" onClose={onClose}>
      <div className="flex items-center justify-between rounded-xl bg-soot-800 p-1">
        <Button size="sm" variant="quiet" disabled={view <= 1} onClick={() => setView(view - 1)}>이전</Button>
        <p className="font-bold">
          Lv.{view}
          {view === level && <span className="ml-2 text-[13px] text-ember">현재</span>}
        </p>
        <Button size="sm" variant="quiet" disabled={view >= ANVIL_MAX} onClick={() => setView(view + 1)}>다음</Button>
      </div>
      <table className="mt-2 w-full text-sm">
        <thead className="text-xs text-bone-mute">
          <tr>
            <th className="py-1.5 text-left font-semibold">등급</th>
            <th className="text-right font-semibold">Lv.{view}</th>
            {view < ANVIL_MAX && <th className="text-right font-semibold">Lv.{view + 1}</th>}
            {view < ANVIL_MAX && <th className="w-20 text-right font-semibold">변화</th>}
          </tr>
        </thead>
        <tbody>
          {GRADES.map((g, i) => (
            <tr key={g.name} className="border-t border-soot-700">
              <th className="py-2 text-left font-bold" style={{ color: g.color }}>{g.name}</th>
              <td className="text-right font-bold">{show(row[i] ?? 0)}</td>
              {view < ANVIL_MAX && <td className="text-right text-bone-dim">{show(next[i] ?? 0)}</td>}
              {view < ANVIL_MAX && <td className="text-right"><Delta value={((next[i] ?? 0) - (row[i] ?? 0)) / 100} percent /></td>}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-[13px] text-bone-mute">지금까지 상자 {opened.toLocaleString('en-US')}개를 열었습니다. 장비를 분해해도 모루 경험치가 쌓입니다.</p>
    </Sheet>
  );
}
