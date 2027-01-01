import { Timer } from 'lucide-react';
import { play } from '@/core/sound';
import { TRACKS } from '@/data/quests';
import { trackDone, trackDue } from '@/engine/progress';
import { clock } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 전투 화면 오른쪽의 접속 보상 이벤트. 다음 보상까지 시간이 흐르고, 받을 것이 생기면 불이 들어온다. 오늘 치를 다 받으면 사라진다. */
export function OnlineIcon() {
  const open = useGame((s) => s.unlocked.includes('menu'));
  const daily = useGame((s) => s.daily);
  if (!open || trackDone(daily, 'online')) return null;
  const online = daily.counts.online ?? 0;
  const lit = trackDue(daily, 'online').length > 0;
  const next = TRACKS.online.steps.find((step) => step.at > online);
  const left = next ? clock(next.at - online) : '';
  return (
    <button
      type="button"
      onClick={() => {
        play('tap');
        useUi.setState({ online: true });
      }}
      aria-label={`접속 보상 이벤트, ${lit ? '받을 보상 있음' : `${left} 뒤 다음 보상`}`}
      className={`relative flex h-[34px] w-[42px] shrink-0 flex-col items-center justify-center gap-[3px] rounded-[3px] text-[11px] leading-none font-extrabold [@media(max-height:700px)]:h-[27px] [@media(max-height:700px)]:gap-px [@media(max-height:700px)]:text-[10px] ${lit ? 'animate-retry bg-linear-to-b from-[#b8fff4] to-[#17a79c] text-[#04211f] shadow-[inset_0_0_0_1px_#e6fffb]' : 'bg-soot-950/75 text-[#8ff5ea] shadow-[inset_0_0_0_1px_rgba(44,230,216,0.4)]'}`}
    >
      <span className="flex items-center gap-px"><Timer size={11} strokeWidth={2.6} aria-hidden="true" />접속</span>
      <span className="text-[9px] tracking-tighter">{lit ? '받기' : left}</span>
    </button>
  );
}
