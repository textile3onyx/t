import { FastForward, Hammer, type LucideIcon } from 'lucide-react';
import { BUFF_STACK_MS, BUFFS, MONTHLY, type BuffId } from '@/data/shop';
import { monthlyReady } from '@/engine/progress';
import { play } from '@/core/sound';
import { showGain } from '@/hooks/navigate';
import { useNow } from '@/hooks/useNow';
import { formatDuration } from '@/lib/format';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { RedDot } from '../ui/bits';
import { RewardLine } from '../ui/rewardView';

const ICON: Record<BuffId, LucideIcon> = { speed3: FastForward, forge2: Hammer };
const DAY = 86_400_000;

/** 하루가 넘으면 일과 시간, 아니면 시간과 분까지만 읽는다. */
function leftText(ms: number): string {
  const min = Math.max(1, Math.ceil(ms / 60_000));
  const days = Math.floor(min / 1440);
  const hours = Math.floor((min % 1440) / 60);
  if (days < 1 || min === 1440) return formatDuration(min * 60);
  return hours > 0 ? `${days}일 ${hours}시간` : `${days}일`;
}

function BuffCard({ id }: { id: BuffId }) {
  const def = BUFFS[id];
  const until = useGame((s) => s.buffs[id]);
  const dia = useGame((s) => s.dia);
  const now = useNow(until > 0, 10_000);
  const on = until > now;
  const full = Math.max(now, until) + def.ms > now + BUFF_STACK_MS;
  const Icon = ICON[id];
  return (
    <li className={`flex items-center gap-3 rounded-xl p-3 ${on ? 'bg-[linear-gradient(110deg,#5a2a16,#282029_75%)]' : 'bg-soot-800'}`}>
      <span className={`grid size-12 shrink-0 place-items-center rounded-xl ${on ? 'bg-ember-deep text-white' : 'bg-soot-950 text-ember'}`}><Icon size={26} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{def.name} <span className="text-[13px] font-medium text-bone-mute">24시간</span></p>
        <p className="text-[13px] leading-snug text-bone-dim">{def.desc}</p>
        {on && <p className="text-[13px] font-bold text-patina">{leftText(until - now)} 남음</p>}
      </div>
      <Button
        variant="primary"
        sfx={null}
        className="w-[84px] shrink-0 !px-1"
        disabled={dia < def.dia || full}
        aria-label={`${def.name} ${on ? '연장' : '구매'}, 레드 다이아 ${def.dia}`}
        onClick={() => {
          if (!useGame.getState().buyBuff(id)) return play('error');
          play('levelup');
          useUi.getState().toast(`${def.name}: 24시간 ${on ? '연장했습니다' : '동안 적용됩니다'}.`, 'good');
        }}
      >
        {full ? '최대 7일' : <><GameIcon name="dia" size={15} />{def.dia}</>}
      </Button>
    </li>
  );
}

function MonthlyCard() {
  const until = useGame((s) => s.monthly.until);
  const ready = useGame((s) => monthlyReady(s));
  const dia = useGame((s) => s.dia);
  const now = useNow(until > 0, 60_000);
  const on = until > now;
  const { buyMonthly, claimMonthly } = useGame.getState();
  return (
    <section className="relative overflow-hidden rounded-2xl p-3.5" style={{ background: 'radial-gradient(circle at 88% 10%, #ffcf7a44, transparent 55%), linear-gradient(120deg, #3a2412, #221a24)', boxShadow: 'inset 0 0 0 1.5px #d9a54a66' }}>
      <p className="font-display text-lg font-bold text-[#ffdca8]">월간 보급 패스</p>
      <p className="mt-0.5 text-[13px] text-bone-dim">{MONTHLY.days}일 동안 매일 한 번 받습니다.</p>
      <RewardLine reward={MONTHLY.reward} size={18} className="mt-2 text-base" />
      <p className="mt-2 text-[13px] text-bone-mute">다 받으면 레드 다이아 {(MONTHLY.days * (MONTHLY.reward.dia ?? 0)).toLocaleString('en-US')}, 단조 상자 {MONTHLY.days * (MONTHLY.reward.box ?? 0)}, 소환권 {MONTHLY.days * (MONTHLY.reward.ticket ?? 0)}</p>
      {on ? (
        <Button size="lg" variant="primary" sfx={null} className="mt-3 w-full" disabled={!ready} onClick={() => showGain(claimMonthly(), '월간 보급')}>
          {ready ? '오늘의 보급 받기' : '내일 다시'} <span className="text-[13px] font-medium opacity-85">{Math.ceil((until - now) / DAY)}일 남음</span>
        </Button>
      ) : (
        <Button
          size="lg"
          variant="primary"
          sfx={null}
          className="mt-3 w-full"
          disabled={dia < MONTHLY.dia}
          onClick={() => {
            if (!buyMonthly()) return play('error');
            play('jackpotSR');
            useUi.getState().toast('월간 보급 패스를 활성화했습니다. 오늘 몫을 받으세요.', 'good');
          }}
        >
          <GameIcon name="dia" size={18} />{MONTHLY.dia.toLocaleString('en-US')} 활성화
        </Button>
      )}
      {ready && <RedDot className="top-2 right-2" />}
    </section>
  );
}

/** 다이아로 켜는 시간제 버프와 월간 패스 */
export function BuffPanel() {
  return (
    <>
      <MonthlyCard />
      <h2 className="mt-4 font-display text-lg font-bold">버프</h2>
      <ul className="mt-2 space-y-2">{(Object.keys(BUFFS) as BuffId[]).map((id) => <BuffCard key={id} id={id} />)}</ul>
      <p className="mt-2 text-[13px] text-bone-mute">남은 시간은 게임을 꺼도 흐릅니다. 최대 7일까지 이어 붙일 수 있습니다.</p>
    </>
  );
}
