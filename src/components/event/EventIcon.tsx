import { Timer, Store } from 'lucide-react';
import { play } from '@/core/sound';
import { marketAt } from '@/data/market';
import { TRACKS } from '@/data/quests';
import { marketAlert, trackDue } from '@/engine/progress';
import { clock } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { RedDot } from '../ui/bits';

const DAY_MS = 86_400_000;

/**
 * 전투 화면 오른쪽의 이벤트. 다음 접속 보상까지 시간이 흐르고, 받을 것이 생기면 불이 들어와 접속 보상을 바로 연다.
 * 오늘 접속 보상을 다 받으면 장터가 걷힐 때까지 남은 날을 적는다.
 */
export function EventIcon() {
  const open = useGame((s) => s.unlocked.includes('menu'));
  const daily = useGame((s) => s.daily);
  const ripe = useGame(marketAlert);
  if (!open) return null;
  const online = daily.counts.online ?? 0;
  const lit = trackDue(daily, 'online').length > 0;
  const next = TRACKS.online.steps.find((step) => step.at > online);
  const days = Math.ceil((marketAt().end - Date.now()) / DAY_MS);
  const note = lit ? '받기' : next ? clock(next.at - online) : days > 1 ? `${days}일` : '오늘까지';
  const Icon = next || lit ? Timer : Store;
  return (
    <button
      type="button"
      onClick={() => {
        play('tap');
        useUi.setState({ event: lit ? 'online' : 'market' });
      }}
      aria-label={`이벤트, ${lit ? '받을 접속 보상 있음' : next ? `${note} 뒤 접속 보상` : `장터 ${note}`}`}
      className={`relative flex h-[34px] w-[42px] shrink-0 flex-col items-center justify-center gap-[3px] rounded-[3px] text-[11px] leading-none font-extrabold [@media(max-height:700px)]:h-[27px] [@media(max-height:700px)]:gap-px [@media(max-height:700px)]:text-[10px] ${lit ? 'animate-retry bg-linear-to-b from-[#b8fff4] to-[#17a79c] text-[#04211f] shadow-[inset_0_0_0_1px_#e6fffb]' : 'bg-soot-950/75 text-[#8ff5ea] shadow-[inset_0_0_0_1px_rgba(44,230,216,0.4)]'}`}
    >
      <span>이벤트</span>
      <span className="flex items-center gap-px text-[9px] tracking-tighter"><Icon size={9} strokeWidth={2.8} aria-hidden="true" />{note}</span>
      {ripe && !lit && <RedDot className="-top-0.5 -right-0.5" />}
    </button>
  );
}
