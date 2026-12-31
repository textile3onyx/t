import { ChevronRight, Compass, Gift } from 'lucide-react';
import { GUIDE_GO, guideText } from '@/data/quests';
import { guideDone, guideValue } from '@/engine/progress';
import { goTo, showGain } from '@/hooks/navigate';
import { useGame } from '@/store/gameStore';
import { RewardLine } from '../ui/rewardView';

/** 전투 화면 바로 아래에 늘 떠 있는 길잡이 임무. 끝났으면 보상을 받고, 아니면 할 곳으로 데려간다. */
export function GuideBar() {
  const guide = useGame((s) => s.guide);
  const value = useGame((s) => Math.min(s.guide.target, Math.floor(guideValue(s))));
  const done = useGame(guideDone);
  const claim = useGame((s) => s.claimGuide);
  return (
    <button
      type="button"
      data-tour="guide"
      onClick={() => (done ? showGain(claim(), `길잡이 임무 #${guide.index + 1} 완료`) : goTo(GUIDE_GO[guide.kind]))}
      className={`relative flex h-12 [@media(max-height:700px)]:h-10 w-full shrink-0 items-center gap-2.5 overflow-hidden pr-2 pl-3 text-left border-y ${done ? 'border-brass bg-linear-to-r from-[#3a1420] via-[#2a1a34] to-soot-800' : 'border-soot-700 bg-soot-850 hover:bg-soot-800'}`}
    >
      {done && <span className="absolute inset-0 animate-shine bg-linear-to-r from-transparent via-[#ffc94038] to-transparent" aria-hidden="true" />}
      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? 'bg-gold text-soot-950' : 'bg-soot-950 text-ember'}`}>
        {done ? <Gift size={18} aria-hidden="true" /> : <Compass size={18} aria-hidden="true" />}
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="flex items-baseline gap-1.5 text-[13px] leading-tight font-bold">
          <span className="truncate">{guideText(guide)}</span>
          <span className={`shrink-0 text-xs ${done ? 'text-gold' : 'text-ember'}`}>{value.toLocaleString('en-US')}/{guide.target.toLocaleString('en-US')}</span>
        </span>
        <RewardLine reward={guide.reward} size={13} className="mt-0.5 !flex-nowrap text-xs text-bone-dim" />
      </span>
      {done ? (
        <span className="relative shrink-0 btn-lantern rounded-lg px-3 py-1.5 text-[13px]">받기</span>
      ) : (
        <span className="flex shrink-0 items-center text-xs font-semibold text-bone-mute">임무 #{guide.index + 1}<ChevronRight size={16} aria-hidden="true" /></span>
      )}
    </button>
  );
}
