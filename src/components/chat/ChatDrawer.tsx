import { Send, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CHAT_MAX_LEN, USERS } from '@/data/social';
import { openSheet } from '@/hooks/navigate';
import { sendChat } from '@/hooks/useWorldChat';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { useWorld, type ChatChannel, type ChatMessage } from '@/store/worldStore';
import { Segmented } from '../ui/bits';
import { useDialog } from '../ui/useDialog';

const TABS: { value: ChatChannel; label: string }[] = [{ value: 'all', label: '전체' }, { value: 'guild', label: '기사단' }, { value: 'system', label: '시스템' }];
const time = (at: number) => new Date(at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });

function Line({ m }: { m: ChatMessage }) {
  if (m.channel === 'system')
    return <li className="py-1.5 text-[13px] leading-snug font-semibold text-gold">{m.text}<span className="ml-1.5 text-[11px] font-medium text-bone-mute">{time(m.at)}</span></li>;
  const title = m.user === null ? '' : USERS[m.user]?.title;
  return (
    <li className={`flex flex-col gap-0.5 py-1.5 ${m.me ? 'items-end' : 'items-start'}`}>
      <span className="flex items-center gap-1.5 text-xs leading-tight">
        {m.user !== null ? (
          <button
            type="button"
            onClick={() => {
              play('tap');
              useUi.setState({ peek: { id: String(m.user) } });
            }}
            aria-label={`${m.name} 프로필 보기`}
            className="-my-1 py-1 font-bold text-[#ffcf9a] underline decoration-[#ffcf9a55] underline-offset-2"
          >
            {m.name}
          </button>
        ) : (
          <span className={`font-bold ${m.me ? 'text-ember' : 'text-[#8fc3ff]'}`}>{m.name}</span>
        )}
        {title && <span className="text-[11px] text-bone-mute">{title}</span>}
        <span className="text-[11px] text-bone-mute">{time(m.at)}</span>
      </span>
      <span className={`max-w-[86%] rounded-xl px-3 py-1.5 text-[14px] leading-snug break-keep [overflow-wrap:anywhere] ${m.me ? 'bg-ember-deep text-white' : 'bg-soot-700 text-bone'}`}>{m.text}</span>
    </li>
  );
}

/** 화면 아래 절반을 차지하는 채팅 서랍 */
export function ChatDrawer() {
  const channel = useUi((s) => s.chat);
  return channel ? <Drawer channel={channel} /> : null;
}

function Drawer({ channel }: { channel: ChatChannel }) {
  const close = () => useUi.setState({ chat: null });
  const { id, panel } = useDialog(close, true);
  const all = useWorld((s) => s.messages);
  const guild = useGame((s) => s.guild.id);
  const guildOpen = useGame((s) => s.unlocked.includes('guild'));
  const [text, setText] = useState('');
  const list = useRef<HTMLUListElement>(null);
  const stick = useRef(true);
  const messages = all.filter((m) => m.channel === channel);
  const canTalk = channel === 'all' || (channel === 'guild' && guild !== null);

  // 맨 아래를 보고 있을 때만 새 글을 따라 내려간다.
  useEffect(() => {
    const el = list.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages.length, channel]);

  const root = document.getElementById('overlay-root');
  if (!root) return null;
  return createPortal(
    <div className="pointer-events-auto absolute inset-0 isolate flex flex-col justify-end">
      <div className="absolute inset-0 animate-fade bg-black/35" onClick={close} />
      <div ref={panel} role="dialog" aria-modal="true" aria-labelledby={`${id}-title`} tabIndex={-1} className="relative flex h-1/2 min-h-[300px] animate-sheet flex-col rounded-t-2xl bg-soot-850 shadow-[inset_0_1px_0_rgba(255,236,214,0.16),0_-12px_32px_rgba(0,0,0,0.5)] outline-none">
        <h2 id={`${id}-title`} className="sr-only">월드 채팅</h2>
        <div className="flex shrink-0 items-center gap-1 py-1.5 pr-1 pl-3">
          <div className="min-w-0 flex-1">
            <Segmented
              label="채팅 갈래"
              value={channel}
              options={TABS}
              onChange={(v) => {
                stick.current = true;
                useUi.setState({ chat: v });
              }}
            />
          </div>
          <button type="button" onClick={close} aria-label="닫기" className="grid size-11 shrink-0 place-items-center rounded-full text-bone-dim hover:bg-soot-700 hover:text-bone"><X size={20} /></button>
        </div>
        <ul
          ref={list}
          aria-live="polite"
          onScroll={(e) => {
            const el = e.currentTarget;
            stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
          }}
          className="scroll-y min-h-0 flex-1 px-4 pb-2"
        >
          {messages.map((m) => <Line key={m.id} m={m} />)}
          {messages.length === 0 && (
            <li className="flex flex-col items-center gap-3 py-8 text-center text-sm text-bone-dim">
              {channel === 'guild' ? (guild ? '단원들이 곧 말을 겁니다.' : guildOpen ? '기사단에 들어가면 단원들과 이야기할 수 있습니다.' : '기사단은 스테이지 2-5를 클리어하면 열립니다.') : '아직 올라온 글이 없습니다.'}
              {channel === 'guild' && !guild && guildOpen && (
                <button type="button" onClick={() => { close(); openSheet('guild'); }} className="h-10 rounded-lg bg-ember-deep px-4 text-sm font-bold text-white">기사단 보기</button>
              )}
            </li>
          )}
        </ul>
        {canTalk ? (
          <form
            className="flex shrink-0 gap-2 bg-soot-800 px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]"
            onSubmit={(e) => {
              e.preventDefault();
              if (!sendChat(channel === 'guild' ? 'guild' : 'all', text)) return;
              stick.current = true;
              play('pop');
              setText('');
            }}
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={CHAT_MAX_LEN}
              enterKeyHint="send"
              aria-label="채팅 입력"
              placeholder={channel === 'guild' ? '기사단에 말하기' : '전체 채팅에 말하기'}
              className="h-11 min-w-0 flex-1 rounded-xl bg-soot-950 px-3.5 text-base text-bone outline-none placeholder:text-bone-mute focus-visible:shadow-[inset_0_0_0_2px_#ff9d57]"
            />
            <button type="submit" disabled={text.trim() === ''} aria-label="보내기" className="grid size-11 shrink-0 place-items-center rounded-xl bg-ember-deep text-white disabled:bg-soot-700 disabled:text-bone-mute"><Send size={18} /></button>
          </form>
        ) : (
          <p className="shrink-0 bg-soot-800 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] text-center text-xs text-bone-mute">{channel === 'system' ? '서버 소식만 모아 보여 줍니다.' : '기사단에 들어가면 말할 수 있습니다.'}</p>
        )}
      </div>
    </div>,
    root,
  );
}
