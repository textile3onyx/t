import { Hourglass } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ANVIL_MAX, anvilRow, FORGE_BATCHES, GRADES, HASTE_SECONDS, hasteDia } from '@/data/equipment';
import { anvilState } from '@/engine/progress';
import { useNow } from '@/hooks/useNow';
import { play } from '@/core/sound';
import { countdown } from '@/lib/time';
import { anvilSeconds, useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Bar, Delta, Num } from '../ui/bits';
import { HelpButton } from './HelpButton';

const show = (n: number) => (n === 0 ? '-' : `${n}%`);

/** 화로 승급: 경험치를 채우고 엽전을 내면 시간이 흐른 뒤 레벨이 오른다. */
function Upgrade() {
  const level = useGame((s) => s.anvilLevel);
  const exp = useGame((s) => s.anvilExp);
  const end = useGame((s) => s.anvilEnd);
  const gold = useGame((s) => s.gold);
  const dia = useGame((s) => s.dia);
  const haste = useGame((s) => s.haste);
  const { startAnvil, hasteAnvil } = useGame.getState();
  const a = anvilState({ anvilLevel: level, anvilExp: exp, anvilEnd: end, gold });
  const now = useNow(a.working);
  const total = useGame(anvilSeconds);
  if (level >= ANVIL_MAX) return <p className="oriental-card px-3.5 py-3 text-sm font-bold text-gold">화로가 최대 레벨입니다.</p>;

  if (a.working) {
    const left = Math.max(0, Math.ceil((end - now) / 1000));
    const cost = hasteDia(left);
    const need = Math.min(haste, Math.ceil(left / HASTE_SECONDS));
    const pay = (kind: 'haste' | 'dia', count?: number) => play(hasteAnvil(kind, count) ? 'level' : 'error');
    return (
      <section className="oriental-card px-3.5 py-3">
        <h3 className="flex items-center justify-between text-[15px] font-bold">
          <span className="flex items-center gap-1.5"><Hourglass size={16} className="text-ember" aria-hidden="true" />Lv.{level + 1} 승급 중</span>
          <span className="font-display text-xl text-ember">{countdown(left)}</span>
        </h3>
        <Bar value={1 - left / total} color="#ff5722" className="mt-2 h-2.5" label="화로 승급 진행" />
        <p className="mt-3 flex items-center gap-1.5 text-[13px] text-bone-dim"><GameIcon name="haste" size={15} />풀무질 부적 <b className="text-bone">{haste.toLocaleString('en-US')}장</b><span className="ml-auto text-xs">1장에 {HASTE_SECONDS / 60}분 단축</span></p>
        <div className="mt-2 flex gap-2">
          <Button className="flex-1 !px-1" sfx={null} disabled={haste < 1 || left < 1} onClick={() => pay('haste', 1)}>1장 사용</Button>
          <Button className="flex-1 !px-1" sfx={null} disabled={haste < 2 || left < 1} onClick={() => pay('haste')}>{Math.max(1, need).toLocaleString('en-US')}장 사용</Button>
          <Button variant="primary" className="flex-[1.2] flex-col !gap-0.5 !px-1 py-1.5" sfx={null} disabled={dia < cost || left < 1} onClick={() => pay('dia')}>
            즉시 완료
            <span className="flex items-center gap-1 text-xs font-semibold"><GameIcon name="dia" size={13} /><Num value={cost} /></span>
          </Button>
        </div>
        <HelpButton />
      </section>
    );
  }
  return (
    <section className="oriental-card px-3.5 py-3">
      <h3 className="flex items-baseline justify-between text-[15px] font-bold">
        Lv.{level} → Lv.{level + 1} 승급
        <span className="text-[13px] text-bone-dim">경험치 {Math.floor(exp).toLocaleString('en-US')}/{a.need.toLocaleString('en-US')}</span>
      </h3>
      <Bar value={exp / a.need} color={a.full ? '#2ce6d8' : '#ff5722'} className="mt-2 h-2.5" label="화로 경험치" />
      <Button
        variant="primary" size="lg" className="mt-3 w-full flex-col !gap-0.5" sfx={null}
        disabled={!a.full || gold < a.gold}
        onClick={() => {
          const ok = startAnvil();
          play(ok ? 'hammer' : 'error');
          if (ok) useUi.getState().toast('화로 승급을 시작했습니다. 그동안에도 단조할 수 있습니다.', 'good');
        }}
      >
        {!a.full ? '보따리를 더 열어 경험치를 채우세요' : gold < a.gold ? '엽전이 부족합니다' : '승급 시작'}
        <span className="flex items-center gap-1.5 text-xs font-semibold"><GameIcon name="gold" size={13} /><Num value={a.gold} /><Hourglass size={12} aria-hidden="true" />{countdown(total)}</span>
      </Button>
    </section>
  );
}

export function AnvilSheet({ onClose }: { onClose: () => void }) {
  const level = useGame((s) => s.anvilLevel);
  const opened = useGame((s) => s.boxesOpened);
  const [view, setView] = useState(level);
  useEffect(() => setView(level), [level]);
  const row = anvilRow(view);
  const next = anvilRow(Math.min(ANVIL_MAX, view + 1));
  return (
    <Sheet title="화로" onClose={onClose}>
      <Upgrade />
      <h3 className="mt-4 font-display text-base font-bold">한 번에 단조할 수 있는 개수</h3>
      <ul className="mt-2 grid grid-cols-5 gap-1 text-center">
        {FORGE_BATCHES.map((b) => (
          <li key={b.count} className={`oriental-card py-1.5 leading-tight ${level < b.level ? 'text-bone-mute' : ''}`}>
            <b className="block text-sm">{b.count}개</b>
            <span className={`text-xs ${level < b.level ? '' : 'text-patina'}`}>{level < b.level ? `Lv.${b.level}` : '열림'}</span>
          </li>
        ))}
      </ul>
      <h3 className="mt-4 font-display text-base font-bold">레벨별 등급 확률</h3>
      <div className="mt-2 flex items-center justify-between oriental-card p-1">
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
      <p className="mt-3 text-[13px] text-bone-mute">지금까지 보따리 {opened.toLocaleString('en-US')}개를 열었습니다. 장비를 분해해도 화로 경험치가 쌓입니다.</p>
    </Sheet>
  );
}
