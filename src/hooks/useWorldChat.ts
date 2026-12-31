import { useEffect } from 'react';
import { clearNews, takeNews } from '@/core/news';
import { play } from '@/core/sound';
import { guildLine } from '@/data/guild';
import { idleTalk, REACT_COUNT, reaction, replyTo, USERS, worldNews, type NewsKind } from '@/data/social';
import { guildRoster } from '@/engine/guild';
import { shuffle } from '@/lib/math';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { useWorld, type ChatChannel } from '@/store/worldStore';
import { showGain } from './navigate';

const rng = Math.random;
const between = (a: number, b: number) => a + rng() * (b - a);
const later = (seconds: number, fn: () => void) => setTimeout(fn, seconds * 1000);
const anyUser = () => USERS[Math.floor(rng() * USERS.length)] ?? USERS[0];

function speak(userId: number, text: string): void {
  const u = USERS[userId];
  if (u) useWorld.getState().say({ channel: 'all', user: u.id, name: u.name, text, me: false });
}

/** 모루 승급을 거들고 간 단원들. 자리를 비운 사이 여럿이 다녀갔으면 한 줄로 묶는다. */
export function helpNews(helpers: readonly { name: string; line: string }[], seconds: number): void {
  const w = useWorld.getState();
  const cut = Math.round(seconds / helpers.length);
  const span = (s: number) => (s < 60 ? `${s}초` : `${Math.round(s / 60)}분`);
  if (helpers.length > 3) {
    w.say({ channel: 'guild', user: null, name: '기사단', text: `${helpers[0]?.name ?? ''} 외 ${helpers.length - 1}명이 모루 승급을 도왔습니다. (−${span(seconds)})`, me: false });
    return;
  }
  for (const h of helpers) w.say({ channel: 'guild', user: null, name: h.name, text: `${h.line} (모루 승급 −${span(cut)})`, me: false });
}

/** 기사단 채팅에 모루 승급을 도와 달라고 올린다. */
export function callHelp(): void {
  const { profile, anvilLevel } = useGame.getState();
  useWorld.getState().say({ channel: 'guild', user: null, name: profile.name, text: `모루 Lv.${anvilLevel + 1} 승급 중입니다. 도와주세요!`, me: true });
}

function guildSpeak(text: string): void {
  const roster = guildRoster(useGame.getState().guild);
  const m = roster[Math.floor(rng() * roster.length)];
  if (m) useWorld.getState().say({ channel: 'guild', user: null, name: m.name, text, me: false });
}

const HEADLINE: Record<Exclude<NewsKind, 'brag'>, (n: string, x: string) => string> = {
  UR: (n, x) => `${n}님, UR 「${x}」 획득!`,
  SSR: (n, x) => `${n}님, SSR 「${x}」 획득!`,
  boss: (n, x) => `${n}님, 챕터 보스 ${x} 토벌!`,
  forge: (n, x) => `${n}님, 모루에서 「${x}」 단조 성공!`,
  rank: (n, x) => `${n}님, 승급 시험을 넘어 「${x}」 계급에 올랐습니다!`,
  raid: (n, x) => `${n}님, 기사단 토벌전 ${x} 피해 1위 등극!`,
};

/** 서로 다른 유저 여럿이 잠시 뒤 차례로 내 이름을 부르며 반응한다. */
function cheer(kind: NewsKind, what: string): void {
  const nick = useGame.getState().profile.name;
  const said = new Set<string>();
  let at = 0.8;
  for (const u of shuffle(USERS, rng).slice(0, REACT_COUNT[kind])) {
    let text = reaction(kind, nick, what, rng);
    for (let i = 0; i < 6 && said.has(text); i++) text = reaction(kind, nick, what, rng);
    if (said.has(text)) continue;
    said.add(text);
    at += between(0.5, 1.9);
    later(at, () => {
      speak(u.id, text);
      play('pop');
    });
  }
}

/** 오늘의 자랑. 하루 첫 자랑에만 레드 다이아를 준다. */
export function bragNow(line: string, kind: NewsKind = 'brag', what = ''): void {
  const { profile, brag } = useGame.getState();
  useWorld.getState().say({ channel: 'all', user: null, name: profile.name, text: line, me: true });
  cheer(kind === 'brag' ? 'brag' : kind, what);
  if (brag()) showGain({ dia: 200 }, '오늘의 자랑 보상');
  else useUi.getState().toast('채팅에 자랑했습니다. 보상은 하루 한 번입니다.', 'good');
}

export function sendChat(channel: Exclude<ChatChannel, 'system'>, raw: string): boolean {
  const text = raw.replace(/\s+/g, ' ').trim();
  if (!text) return false;
  const nick = useGame.getState().profile.name;
  useWorld.getState().say({ channel, user: null, name: nick, text, me: true });
  if (channel === 'guild') {
    later(between(1.4, 4), () => guildSpeak(rng() < 0.6 ? replyTo(text, nick, rng) : guildLine(rng)));
    return true;
  }
  const count = rng() < 0.35 ? 2 : 1;
  shuffle(USERS, rng).slice(0, count).forEach((u, i) => later(between(1.3, 3.2) + i * 1.8, () => speak(u.id, replyTo(text, nick, rng))));
  return true;
}

/** 가상 서버를 굴린다: 평소 대화, 남의 소식, 기사단 대화, 그리고 내 소식에 대한 반응. */
export function useWorldChat(): void {
  useEffect(() => {
    clearNews(); // 저장을 옮기며 쌓인 소식은 알리지 않는다
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const repeat = (min: number, max: number, fn: () => void) => {
      const next = () => {
        const id = setTimeout(() => {
          timers.delete(id);
          if (!document.hidden && !useUi.getState().powerSave) fn();
          next();
        }, between(min, max) * 1000);
        timers.add(id);
      };
      next();
    };
    const talk = () => idleTalk(rng).forEach((line, i) => {
      const u = anyUser();
      if (u) later(i * between(1.6, 3.4), () => speak(u.id, line));
    });
    if (useWorld.getState().messages.length === 0) {
      for (let i = 0; i < 6; i++) {
        const u = anyUser();
        if (u) speak(u.id, idleTalk(rng)[0] ?? '');
      }
      useWorld.getState().say({ channel: 'system', user: null, name: '시스템', text: '유저와 기사단원은 모두 가상의 인물입니다.', me: false });
    }
    repeat(6, 15, talk);
    repeat(28, 60, () => guildSpeak(guildLine(rng)));
    repeat(80, 170, () => {
      const u = anyUser();
      if (!u) return;
      const text = worldNews(u.name, rng);
      useWorld.getState().say({ channel: 'system', user: u.id, name: u.name, text, me: false });
    });
    // 소환 연출이나 절전 중에는 결과를 흘리지 않도록 끝날 때까지 기다린다.
    const drain = setInterval(() => {
      const ui = useUi.getState();
      const nick = useGame.getState().profile.name;
      if (ui.revealing || ui.powerSave || !nick) return;
      const news = takeNews();
      if (!news || news.kind === 'brag') return;
      const text = HEADLINE[news.kind](nick, news.what);
      const w = useWorld.getState();
      useWorld.setState({ recent: news });
      w.say({ channel: 'system', user: null, name: '시스템', text, me: false });
      // 전광판은 UR 획득과 챕터 보스 돌파에만 쓴다. 나머지 소식은 채팅으로만 흐른다.
      if (news.kind === 'UR' || news.kind === 'boss') w.broadcast(text);
      cheer(news.kind, news.what);
    }, 600);
    return () => {
      clearInterval(drain);
      for (const id of timers) clearTimeout(id);
    };
  }, []);
}
