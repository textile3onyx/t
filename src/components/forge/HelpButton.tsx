import { Handshake } from 'lucide-react';
import { HELP } from '@/data/guild';
import { helpersOf, helpWait } from '@/engine/guild';
import { callHelp } from '@/hooks/useWorldChat';
import { useNow } from '@/hooks/useNow';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

const wait = (ms: number) => (ms >= 3600_000 ? `${Math.ceil(ms / 3600_000)}시간` : `${Math.max(1, Math.ceil(ms / 60_000))}분`);

/** 모루 승급을 기사단에 부탁한다. 단원이 한 명씩 와서 승급 시간의 1%씩 줄여 준다. */
export function HelpButton({ compact = false }: { compact?: boolean }) {
  const now = useNow();
  const joined = useGame((s) => s.guild.id !== null);
  const rest = useGame((s) => helpWait(s, now));
  const helpers = useGame((s) => helpersOf(s).length);
  const done = useGame((s) => s.guild.help?.done ?? 0);
  if (!joined) return compact ? null : <p className="mt-2 text-xs text-bone-mute">기사단에 들어가면 단원들이 승급을 거들어 시간을 줄여 줍니다. (2-5 클리어)</p>;
  const asked = rest > 0;
  const coming = asked && done < helpers;
  const text = !asked ? '기사단 지원 요청' : coming ? `지원 ${done}/${helpers}명 도착` : `${done}명 지원 완료`;
  const ask = () => {
    if (!useGame.getState().askHelp()) return play('error');
    play('unlock');
    callHelp();
    useUi.getState().toast(`기사단에 도움을 청했습니다. 한 명이 올 때마다 승급 시간이 ${HELP.cut * 100}%씩 줄어듭니다.`, 'good');
  };
  return (
    <button
      type="button"
      disabled={asked}
      onClick={ask}
      aria-label={asked ? `${text}, ${wait(rest)} 뒤 다시 요청할 수 있습니다` : text}
      className={`flex w-full items-center justify-center gap-1 rounded-md bg-[#234a6b] leading-none font-bold text-[#dcefff] hover:bg-[#2c5a80] disabled:bg-soot-800 disabled:text-bone-mute ${compact ? 'mt-1 h-7 text-[11px] [@media(max-height:700px)]:h-6' : 'mt-2 h-11 text-sm'}`}
    >
      <Handshake size={compact ? 13 : 17} className="shrink-0" aria-hidden="true" />
      <span className="truncate">{compact && !asked ? '지원 요청' : text}</span>
      {asked && !coming && !compact && <span className="text-xs font-medium">· {wait(rest)} 뒤 다시 요청</span>}
    </button>
  );
}
