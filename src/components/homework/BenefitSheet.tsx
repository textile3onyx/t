import { Check, Lock } from 'lucide-react';
import { useEffect, useRef, type Ref } from 'react';
import { ATTENDANCE, ONLINE_STEPS, PASS_LENGTH, passStep, SUPPLY } from '@/data/quests';
import type { Reward } from '@/data/rewards';
import { stageLabel } from '@/data/stages';
import { attendReady, onlineDue, onlineId, passReady, supplyReady } from '@/engine/progress';
import { showGain } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { formatMinutes } from '@/lib/format';
import { scrollWithin } from '@/lib/scroll';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { RewardLine, useRewardItems } from '../ui/rewardView';
import { Sheet } from '../ui/Sheet';
import { Bar, Segmented } from '../ui/bits';

function Day({ day, reward, state }: { day: number; reward: Reward; state: 'done' | 'today' | 'later' }) {
  const [item] = useRewardItems(reward);
  const last = day === 7;
  return (
    <li
      className={`relative flex flex-col items-center gap-1 rounded-xl px-1 py-2.5 ${last ? 'col-span-2 !flex-row justify-center !gap-3' : ''} ${state === 'today' ? 'bg-[#2a1a34] shadow-[inset_0_0_0_2px_#ffc940]' : last ? 'bg-[#1a233e]' : 'bg-soot-800'}`}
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
function AttendView() {
  const count = useGame((s) => s.attendance.count);
  const ready = useGame((s) => attendReady(s));
  const supply = useGame((s) => supplyReady(s));
  const { claimAttendance, claimSupply } = useGame.getState();
  // 오늘 7일차를 받았다면 새 판으로 넘어가지 않고 다 채운 판을 보여 준다.
  const filled = ready ? count % 7 : ((count - 1 + 7) % 7) + (count > 0 ? 1 : 0);
  return (
    <>
      <section className="flex items-center gap-3 rounded-xl bg-[linear-gradient(110deg,#4a1428,#18223f_80%)] p-3">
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
    </>
  );
}

/** 아래로 이어지는 길 위의 보상 한 칸. 접속 보상과 스테이지 패스가 함께 쓴다. */
function Step({ label, reward, big, reached, done, last, at }: {
  label: string; reward: Reward; big: boolean; reached: boolean; done: boolean; last: boolean; at?: Ref<HTMLLIElement>;
}) {
  const open = reached && !done;
  return (
    <li ref={at} className="relative flex items-center gap-3 py-1 pl-1">
      {!last && <span className={`absolute top-1/2 left-[25px] h-full w-1 ${reached ? 'bg-ember-deep' : 'bg-soot-700'}`} aria-hidden="true" />}
      <span className={`relative z-[1] grid h-8 w-[46px] shrink-0 place-items-center rounded-lg text-[13px] font-extrabold ${reached ? 'bg-ember-deep text-white' : 'bg-soot-700 text-bone-dim'}`}>{label}</span>
      <span className={`flex min-h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-3 ${open ? 'bg-[#2a1a34]' : big ? 'bg-[#1a233e]' : 'bg-soot-800'} ${done ? 'opacity-45' : ''}`}>
        <RewardLine reward={reward} size={big ? 24 : 19} className="text-sm" />
        {done ? <Check size={18} className="shrink-0 text-patina" aria-label="받음" /> : open ? <span className="shrink-0 text-[13px] font-extrabold text-gold">수령 가능</span> : <Lock size={15} className="shrink-0 text-bone-mute" aria-label="잠김" />}
      </span>
    </li>
  );
}

/** 오늘 게임 화면을 켜 둔 시간만큼 받는 보상 */
function OnlineView() {
  const daily = useGame((s) => s.daily);
  const online = daily.counts.online ?? 0;
  const index = ONLINE_STEPS.findIndex((step) => step.at > online);
  const next = ONLINE_STEPS[index];
  const from = ONLINE_STEPS[index - 1]?.at ?? 0;
  return (
    <>
      <section className="rounded-xl bg-[linear-gradient(110deg,#4a1428,#18223f_80%)] p-3">
        <h3 className="flex items-baseline justify-between font-display text-base font-bold">오늘 접속 <span className="font-sans text-lg font-extrabold text-gold">{formatMinutes(online)}</span></h3>
        <Bar className="mt-2 h-2.5" color="#ffc940" value={next ? (online - from) / (next.at - from) : 1} label="다음 접속 보상까지" />
        <p className="mt-2 text-[13px] text-bone-dim">{next ? `${formatMinutes(next.at - online + 59)} 뒤 다음 보상이 열립니다.` : '오늘 접속 보상을 모두 열었습니다.'}</p>
      </section>
      <ol className="relative mt-2">
        {ONLINE_STEPS.map((step, i) => (
          <Step key={step.at} label={formatMinutes(step.at)} reward={step.reward} big={i === ONLINE_STEPS.length - 1} reached={online >= step.at} done={daily.claimed.includes(onlineId(i))} last={i === ONLINE_STEPS.length - 1} />
        ))}
      </ol>
      <p className="mt-2 text-[13px] leading-relaxed text-bone-dim">게임 화면이 켜져 있는 시간만 셉니다. 오래 켜 둘 때는 절전 모드를 쓰세요. 자정에 새로 시작합니다.</p>
    </>
  );
}

function OnlineFooter() {
  const due = useGame((s) => onlineDue(s.daily).length);
  const claim = useGame((s) => s.claimOnline);
  return (
    <Button size="lg" variant="primary" className="w-full" sfx={null} disabled={due < 1} onClick={() => showGain(claim(), '접속 보상')}>
      {due > 0 ? `${due}칸 일괄 수령` : '받을 보상이 없습니다'}
    </Button>
  );
}

const STEPS = Array.from({ length: PASS_LENGTH }, (_, i) => passStep(i));

/** 스테이지 돌파 구간마다 무료 보상을 타 먹는 패스. 아래로 이어지는 길 위에 칸이 놓인다. */
function PassView() {
  const taken = useGame((s) => s.pass);
  const cleared = useGame((s) => s.stage - 1);
  const here = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (here.current) scrollWithin(here.current, true);
  }, []);
  return (
    <>
      <p className="mb-2 text-[13px] text-bone-dim">스테이지를 두 번 돌파할 때마다 한 칸씩 열립니다. 전부 무료입니다.</p>
      <ol className="relative">
        {STEPS.map((step, i) => (
          <Step key={step.stage} at={i === taken ? here : undefined} label={stageLabel(step.stage)} reward={step.reward} big={step.big} reached={cleared >= step.stage} done={i < taken} last={i === PASS_LENGTH - 1} />
        ))}
      </ol>
    </>
  );
}

function PassFooter() {
  const taken = useGame((s) => s.pass);
  const ready = useGame(passReady);
  const claim = useGame((s) => s.claimPass);
  const next = STEPS[taken + ready];
  return (
    <Button size="lg" variant="primary" className="w-full" sfx={null} disabled={ready < 1} onClick={() => showGain(claim(), '스테이지 패스')}>
      {ready > 0 ? `${ready}칸 일괄 수령` : next ? `${stageLabel(next.stage)} 클리어 시 다음 보상` : '모든 보상을 받았습니다'}
    </Button>
  );
}

/** 혜택: 7일 출석, 하루 한 번 무료 보급, 접속 보상, 스테이지 패스를 한 창에 모은다. */
export function BenefitSheet() {
  const view = useUi((s) => s.benefitView);
  const daily = useGame((s) => attendReady(s) || supplyReady(s));
  const online = useGame((s) => onlineDue(s.daily).length > 0);
  const pass = useGame((s) => passReady(s) > 0);
  return (
    <Sheet title="혜택" onClose={() => useUi.setState({ sheet: null })} footer={view === 'pass' ? <PassFooter /> : view === 'online' ? <OnlineFooter /> : undefined}>
      <Segmented
        label="혜택 종류"
        className="mb-3"
        value={view}
        onChange={(v) => { play('tap'); useUi.setState({ benefitView: v }); }}
        options={[{ value: 'attend', label: '출석·보급', badge: daily }, { value: 'online', label: '접속 보상', badge: online }, { value: 'pass', label: '스테이지 패스', badge: pass }]}
      />
      {view === 'attend' ? <AttendView /> : view === 'online' ? <OnlineView /> : <PassView />}
    </Sheet>
  );
}
