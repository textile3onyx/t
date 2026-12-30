import { ChevronUp, MessageCircle } from 'lucide-react';
import { play } from '@/core/sound';
import { useUi } from '@/store/uiStore';
import { useWorld } from '@/store/worldStore';

/** 하단 메뉴 바로 위의 한 줄 채팅. 누르면 채팅 서랍이 열린다. */
export function ChatTicker() {
  const last = useWorld((s) => s.messages.at(-1));
  return (
    <button
      type="button"
      onClick={() => {
        play('tap');
        useUi.setState({ chat: 'all' });
      }}
      aria-label="월드 채팅 열기"
      className="z-10 flex h-7 w-full shrink-0 items-center gap-1.5 bg-soot-950 px-3 text-left text-[12px] leading-none hover:bg-soot-800 [@media(max-height:700px)]:h-[26px]"
    >
      <MessageCircle size={13} className="shrink-0 text-patina" aria-hidden="true" />
      {last && (
        <span key={last.id} className="flex min-w-0 flex-1 animate-log items-center gap-1.5">
          <span className={`shrink-0 font-bold ${last.me ? 'text-ember' : last.channel === 'system' ? 'text-gold' : last.channel === 'guild' ? 'text-[#8fc3ff]' : 'text-bone-dim'}`}>
            {last.channel === 'system' ? '[시스템]' : last.channel === 'guild' ? `[기사단] ${last.name}` : last.name}
          </span>
          <span className="min-w-0 truncate text-bone">{last.text}</span>
        </span>
      )}
      <ChevronUp size={14} className="ml-auto shrink-0 text-bone-mute" aria-hidden="true" />
    </button>
  );
}
