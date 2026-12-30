import { Check } from 'lucide-react';
import { ATTENDANCE, SUPPLY } from '@/data/quests';
import { attendReady, supplyReady } from '@/engine/progress';
import { showGain } from '@/hooks/navigate';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { RewardLine, useRewardItems } from '../ui/rewardView';
import { Sheet } from '../ui/Sheet';
import type { Reward } from '@/data/rewards';

function Day({ day, reward, state }: { day: number; reward: Reward; state: 'done' | 'today' | 'later' }) {
  const [item] = useRewardItems(reward);
  const last = day === 7;
  return (
    <li
      className={`relative flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 ${last ? 'col-span-2 !flex-row justify-center !gap-3' : ''} ${state === 'today' ? 'bg-[#4a2c10] shadow-[inset_0_0_0_2px_#f0b849]' : last ? 'bg-[#332236]' : 'bg-soot-800'}`}
    >
      <span className={`flex flex-col items-center gap-1 ${state === 'done' ? 'opacity-35' : ''}`}>
        <span className="text-xs font-bold text-bone-dim">{day}일차</span>
        {item && <GameIcon name={item.icon} size={last ? 40 : 30} />}
      </span>
      <span className={`text-[13px] font-extrabold ${state === 'done' ? 'opacity-35' : ''}`}>{last ? '영웅 확정 소환권' : item ? item.amount.toLocaleString('en-US') : ''}</span>
      {state === 'done' && <Check size={30} strokeWidth={3} className="absolute top-1/2 left-1/2 -translate-1/2 text-patina" aria-label="받음" />}
    </li>
  );
}

/** 7일 출석과 하루 한 번 무료 보급 */
export function AttendSheet() {
  const count = useGame((s) => s.attendance.count);
  const ready = useGame((s) => attendReady(s));
  const supply = useGame((s) => supplyReady(s));
  const { claimAttendance, claimSupply } = useGame.getState();
  // 오늘 7일차를 받았다면 새 판으로 넘어가지 않고 다 채운 판을 보여 준다.
  const filled = ready ? count % 7 : ((count - 1 + 7) % 7) + (count > 0 ? 1 : 0);
  return (
    <Sheet title="출석과 무료 보급" onClose={() => useUi.setState({ sheet: null })}>
      <section className="flex items-center gap-3 rounded-xl bg-[linear-gradient(110deg,#4a2a12,#211a22_80%)] p-3">
        <GameIcon name="box" size={48} />
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-base font-bold">오늘의 무료 보급</h3>
          <RewardLine reward={SUPPLY} size={15} className="mt-1 text-[13px]" />
        </div>
        <Button variant="primary" className="w-[76px] shrink-0 !px-0" sfx={null} disabled={!supply} onClick={() => showGain(claimSupply(), '무료 보급')}>{supply ? '열기' : '내일 다시'}</Button>
      </section>
      <h3 className="mt-4 flex items-baseline justify-between font-display text-base font-bold">7일 출석 <span className="font-sans text-xs font-medium text-bone-mute">하루를 건너뛰어도 이어집니다</span></h3>
      <ol className="mt-2 grid grid-cols-4 gap-1.5">
        {ATTENDANCE.map((r, i) => <Day key={i} day={i + 1} reward={r} state={i < filled ? 'done' : i === filled && ready ? 'today' : 'later'} />)}
      </ol>
      <Button size="lg" variant="primary" className="mt-3 w-full" sfx={null} disabled={!ready} onClick={() => showGain(claimAttendance(), `출석 ${(count % 7) + 1}일차`)}>
        {ready ? `${(count % 7) + 1}일차 출석 보상 받기` : '오늘 출석 완료'}
      </Button>
      {filled === 7 && <p className="mt-2 text-center text-[13px] text-bone-dim">확정 소환권은 소환 탭에서 쓸 수 있습니다.</p>}
    </Sheet>
  );
}
