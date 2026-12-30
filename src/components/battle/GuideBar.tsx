import { ChevronRight, Compass, Gift } from 'lucide-react';
import { GUIDE_GO, guideText } from '@/data/quests';
import { guideDone, guideValue } from '@/engine/progress';
import { goTo, showGain } from '@/hooks/navigate';
import { useGame } from '@/store/gameStore';
import { RewardLine } from '../ui/rewardView';

/** 전투 화면 바로 아래에 늘 떠 있는 길잡이 퀘스트. 끝났으면 보상을 받고, 아니면 할 곳으로 데려간다. */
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
      className={`relative flex h-12 [@media(max-height:700px)]:h-10 w-full shrink-0 items-center gap-2.5 overflow-hidden pr-2 pl-3 text-left ${done ? 'bg-[#5a3208] text-[#fff0d2]' : 'bg-soot-800 hover:bg-soot-700'}`}
    >
      {done && <span className="absolute inset-0 animate-shine bg-linear-to-r from-transparent via-[#ffcf7a40] to-transparent" aria-hidden="true" />}
      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? 'bg-gold text-[#3a2506]' : 'bg-soot-950 text-ember'}`}>
        {done ? <Gift size={18} aria-hidden="true" /> : <Compass size={18} aria-hidden="true" />}
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="flex items-baseline gap-1.5 text-[13px] leading-tight font-bold">
          <span className="truncate">{guideText(guide)}</span>
          <span className={`shrink-0 text-xs ${done ? 'text-[#ffe0a0]' : 'text-ember'}`}>{value.toLocaleString('en-US')}/{guide.target.toLocaleString('en-US')}</span>
        </span>
        <RewardLine reward={guide.reward} size={13} className="mt-0.5 !flex-nowrap text-xs text-bone-dim" />
      </span>
      {done ? (
        <span className="relative shrink-0 rounded-lg bg-linear-to-b from-[#e8622a] to-ember-deep px-3 py-1.5 text-[13px] font-extrabold text-white">받기</span>
      ) : (
        <span className="flex shrink-0 items-center text-xs font-semibold text-bone-mute">임무 #{guide.index + 1}<ChevronRight size={16} aria-hidden="true" /></span>
      )}
    </button>
  );
}
