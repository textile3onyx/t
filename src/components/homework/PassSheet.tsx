import { Check, Lock } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { PASS_LENGTH, passStep } from '@/data/quests';
import { stageLabel } from '@/data/stages';
import { passReady } from '@/engine/progress';
import { showGain } from '@/hooks/navigate';
import { scrollWithin } from '@/lib/scroll';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { RewardLine } from '../ui/rewardView';
import { Sheet } from '../ui/Sheet';

const STEPS = Array.from({ length: PASS_LENGTH }, (_, i) => passStep(i));

/** 스테이지 돌파 구간마다 무료 보상을 타 먹는 패스. 아래로 이어지는 길 위에 칸이 놓인다. */
export function PassSheet() {
  const taken = useGame((s) => s.pass);
  const ready = useGame(passReady);
  const cleared = useGame((s) => s.stage - 1);
  const claim = useGame((s) => s.claimPass);
  const here = useRef<HTMLLIElement>(null);
  useEffect(() => {
    if (here.current) scrollWithin(here.current, true);
  }, []);
  const next = STEPS[taken + ready];
  return (
    <Sheet
      title="스테이지 패스"
      onClose={() => useUi.setState({ sheet: null })}
      footer={
        <Button size="lg" variant="primary" className="w-full" sfx={null} disabled={ready < 1} onClick={() => showGain(claim(), '스테이지 패스')}>
          {ready > 0 ? `${ready}칸 일괄 수령` : next ? `${stageLabel(next.stage)} 클리어 시 다음 보상` : '모든 보상을 받았습니다'}
        </Button>
      }
    >
      <p className="mb-2 text-[13px] text-bone-dim">스테이지를 두 번 돌파할 때마다 한 칸씩 열립니다. 전부 무료입니다.</p>
      <ol className="relative">
        {STEPS.map((step, i) => {
          const done = i < taken;
          const open = !done && cleared >= step.stage;
          return (
            <li key={step.stage} ref={i === taken ? here : undefined} className="relative flex items-center gap-3 py-1 pl-1">
              {i < PASS_LENGTH - 1 && <span className={`absolute top-1/2 left-[25px] h-full w-1 ${cleared >= step.stage ? 'bg-ember-deep' : 'bg-soot-700'}`} aria-hidden="true" />}
              <span className={`relative z-[1] grid h-8 w-[46px] shrink-0 place-items-center rounded-lg text-[13px] font-extrabold ${cleared >= step.stage ? 'bg-ember-deep text-white' : 'bg-soot-700 text-bone-dim'}`}>{stageLabel(step.stage)}</span>
              <span className={`flex min-h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-3 ${open ? 'bg-[#4a2c10]' : step.big ? 'bg-[#332236]' : 'bg-soot-800'} ${done ? 'opacity-45' : ''}`}>
                <RewardLine reward={step.reward} size={step.big ? 24 : 19} className="text-sm" />
                {done ? <Check size={18} className="text-patina" aria-label="받음" /> : open ? <span className="text-[13px] font-extrabold text-gold">수령 가능</span> : <Lock size={15} className="text-bone-mute" aria-label="잠김" />}
              </span>
            </li>
          );
        })}
      </ol>
    </Sheet>
  );
}
