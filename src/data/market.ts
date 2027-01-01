import type { FeatureId } from './features';
import type { CounterId, Counts } from './quests';
import type { Reward } from './rewards';
import type { ThemeId } from './stages';
import { localDayKey } from '../lib/time';

/** 도깨비 장터: 두 주마다 자리를 옮기는 이벤트. 나무 궤를 모아 물건과 바꾼다. */
export interface Good {
  id: string;
  name: string;
  price: number;
  /** 이번 장터에서 바꿀 수 있는 횟수 */
  limit: number;
  reward?: Reward;
  /** ★20이 아닌 보유 영웅 하나의 조각 10개 */
  shards?: 'SSR' | 'UR';
  title?: string;
  need?: FeatureId;
}

export interface Market {
  /** 배경을 빌려 쓸 지역 */
  place: ThemeId;
  name: string;
  line: string;
  /** 이 자리에서만 내놓는 물건 */
  special: readonly Good[];
}

/** 어느 자리에서나 파는 물건 */
const STAPLES: readonly Good[] = [
  { id: 'ticket', name: '소환권', price: 12, limit: 5, reward: { ticket: 1 } },
  { id: 'pickup', name: '픽업 소환권', price: 18, limit: 3, reward: { pickup: 1 }, need: 'pickup' },
  { id: 'box', name: '도깨비 보따리', price: 14, limit: 3, reward: { box: 10 } },
  { id: 'haste', name: '풀무질 부적', price: 8, limit: 3, reward: { haste: 5 } },
  { id: 'memory', name: '고대의 기억', price: 12, limit: 3, reward: { memory: 5 } },
  { id: 'scroll', name: '병법서', price: 9, limit: 3, reward: { scroll: 10 }, need: 'tactic' },
];

export const MARKETS: readonly Market[] = [
  {
    place: 'ash', name: '기와거리 장터', line: '통금이 풀린 기와거리에 좌판이 깔렸습니다.',
    special: [
      { id: 'sr', name: 'SR 확정 소환권', price: 90, limit: 1, reward: { pickSR: 1 } },
      { id: 'title', name: '칭호', price: 120, limit: 1, title: 'm-ash' },
    ],
  },
  {
    place: 'frost', name: '얼음 나루 장터', line: '언 강 위로 썰매 장수들이 건너왔습니다.',
    special: [
      { id: 'ssr', name: 'SSR 조각 보따리', price: 120, limit: 1, shards: 'SSR' },
      { id: 'title', name: '칭호', price: 120, limit: 1, title: 'm-frost' },
    ],
  },
  {
    place: 'fungal', name: '당산숲 장터', line: '버섯 등불을 따라가면 숲속에 장이 서 있습니다.',
    special: [
      { id: 'sr', name: 'SR 확정 소환권', price: 90, limit: 1, reward: { pickSR: 1 } },
      { id: 'title', name: '칭호', price: 120, limit: 1, title: 'm-fungal' },
    ],
  },
  {
    place: 'cathedral', name: '절터 장터', line: '무너진 탑 아래에서 향 장수가 손님을 부릅니다.',
    special: [
      { id: 'ssr', name: 'SSR 조각 보따리', price: 120, limit: 1, shards: 'SSR' },
      { id: 'title', name: '칭호', price: 120, limit: 1, title: 'm-cathedral' },
    ],
  },
  {
    place: 'abyss', name: '황천 장터', line: '이승의 물건과 저승의 물건이 나란히 놓였습니다.',
    special: [
      { id: 'ur', name: 'UR 조각 보따리', price: 180, limit: 1, shards: 'UR' },
      { id: 'title', name: '칭호', price: 120, limit: 1, title: 'm-abyss' },
    ],
  },
];

export const goodsOf = (m: Market): readonly Good[] => [...m.special, ...STAPLES];

// ── 나무 궤 ─────────────────────────────────────────────────
/** 하던 일을 하면 저절로 모인다. `per`번마다 `give`개, 하루에 `max`개까지. 매일 짧게 하는 유저도 대부분을 모을 수 있게 숙제 쪽에 무게를 둔다. */
export const CRATE_SOURCES: readonly { counter: CounterId; name: string; per: number; give: number; max: number; need?: FeatureId }[] = [
  { counter: 'supply', name: '무료 보급 받기', per: 1, give: 10, max: 10 },
  { counter: 'kill', name: '요괴 200마리 처치', per: 200, give: 1, max: 15 },
  { counter: 'challenge', name: '보스 도전', per: 1, give: 1, max: 5 },
  { counter: 'dungeon', name: '일일던전 클리어', per: 1, give: 1, max: 9, need: 'dungeon' },
  { counter: 'raid', name: '흑이무기 토벌', per: 1, give: 3, max: 6, need: 'guild' },
  { counter: 'arena', name: '결투', per: 1, give: 1, max: 5, need: 'arena' },
];

type Source = (typeof CRATE_SOURCES)[number];
/** 오늘 이 일로 모은 나무 궤 */
export const cratesFrom = (src: Source, counts: Counts): number => Math.min(src.max, Math.floor((counts[src.counter] ?? 0) / src.per) * src.give);
/** 오늘 모은 나무 궤 */
export const cratesToday = (counts: Counts): number => CRATE_SOURCES.reduce((sum, src) => sum + cratesFrom(src, counts), 0);

/** 장이 걷힐 때 남은 나무 궤 하나를 바꿔 주는 여의주 */
export const CRATE_DIA = 2;

// ── 날짜 ───────────────────────────────────────────────────
const DAYS = 14;
const DAY_MS = 86_400_000;
/** 첫 장터가 선 월요일(2026-12-28) */
const FIRST_DAY = Date.UTC(2026, 11, 28) / DAY_MS;

export interface OpenMarket extends Market {
  /** 장이 선 날짜. 세이브가 이 값으로 장터가 바뀐 것을 안다 */
  key: string;
  /** 걷히는 시각(ms). 현지 자정이다 */
  end: number;
}

/** 오늘 열려 있는 장터. 날짜만으로 정해지므로 서버 없이도 모두가 같은 장터를 본다. */
export function marketAt(now = new Date()): OpenMarket {
  const [y, m, d] = [now.getFullYear(), now.getMonth(), now.getDate()];
  const day = Date.UTC(y, m, d) / DAY_MS - FIRST_DAY;
  const turn = Math.floor(day / DAYS);
  const into = day - turn * DAYS;
  const n = MARKETS.length;
  return {
    ...(MARKETS[((turn % n) + n) % n] as Market),
    key: localDayKey(new Date(y, m, d - into)),
    end: new Date(y, m, d - into + DAYS).getTime(),
  };
}
