import { mulberry32, shuffle } from '../lib/math';
import type { FeatureId } from './features';
import type { Reward } from './rewards';

/** gold 가격은 액수가 아니라 현재 스테이지 처치 엽전의 배수(kills)로 적는다. */
export type PayKind = 'dia' | 'gold' | 'essence' | 'coin';

export interface DealDef {
  id: string;
  name: string;
  reward: Reward;
  pay: 'dia' | 'gold';
  /** 할인 전 가격 */
  price: number;
  need?: FeatureId;
}

export const FREE_SUPPLY: Reward = { dia: 40, box: 5 };

/** 암시장 물건. 매일 여섯 개가 나오고 하나당 한 번 살 수 있다. */
export const DEALS: readonly DealDef[] = [
  { id: 'box10', name: '봉인된 보따리 묶음', reward: { box: 10 }, pay: 'dia', price: 120 },
  { id: 'box25', name: '수레째 넘긴 보따리', reward: { box: 25 }, pay: 'dia', price: 280 },
  { id: 'boxGold', name: '흠집 난 보따리', reward: { box: 6 }, pay: 'gold', price: 500 },
  { id: 'ticket5', name: '구겨진 소환권', reward: { ticket: 5 }, pay: 'dia', price: 500 },
  { id: 'ticketGold', name: '접힌 소환권', reward: { ticket: 1 }, pay: 'gold', price: 700 },
  { id: 'pickup2', name: '지명 수배서', reward: { pickup: 2 }, pay: 'dia', price: 300, need: 'pickup' },
  { id: 'haste6', name: '대장장이의 뇌물', reward: { haste: 6 }, pay: 'dia', price: 80 },
  { id: 'hasteGold', name: '빌린 풀무', reward: { haste: 2 }, pay: 'gold', price: 350 },
  { id: 'stone30', name: '깨진 강화석 자루', reward: { stone: 30 }, pay: 'dia', price: 90 },
  { id: 'stoneGold', name: '강화석 부스러기', reward: { stone: 12 }, pay: 'gold', price: 400 },
  { id: 'memory10', name: '흙 묻은 기억 보따리', reward: { memory: 10 }, pay: 'dia', price: 200 },
  { id: 'scroll20', name: '밀수한 병법서', reward: { scroll: 20 }, pay: 'dia', price: 150, need: 'tactic' },
  { id: 'key1', name: '복제한 던전 열쇠', reward: { key: 1 }, pay: 'dia', price: 150, need: 'dungeon' },
];
export const DEAL_COUNT = 6;
export const DISCOUNTS: readonly number[] = [0.2, 0.3, 0.3, 0.4, 0.5];
export const REFRESH_DIA = 50;
export const REFRESH_MAX = 5;

export interface DealOffer {
  def: DealDef;
  off: number;
  price: number;
}

/** 오늘의 목록. 시드가 같으면 언제 열어도 같다. */
export function dealOffers(seed: number, unlocked: readonly FeatureId[]): DealOffer[] {
  const rng = mulberry32(seed * 7919 + 13);
  return shuffle(DEALS.filter((d) => !d.need || unlocked.includes(d.need)), rng)
    .slice(0, DEAL_COUNT)
    .map((def) => {
      const off = DISCOUNTS[Math.floor(rng() * DISCOUNTS.length)] ?? 0.2;
      return { def, off, price: Math.round(def.price * (1 - off)) };
    });
}

// ── 교환소 ─────────────────────────────────────────────────
export interface ExchangeDef {
  id: string;
  name: string;
  pay: 'essence' | 'coin';
  price: number;
  /** 주간 한도. 칭호는 한 번만 살 수 있어 한도가 없다. */
  limit?: number;
  reward?: Reward;
  /** ★20이 아닌 보유 영웅 하나의 조각 10개 */
  shards?: 'SSR' | 'UR';
  title?: string;
  need?: FeatureId;
}

export const EXCHANGE: readonly ExchangeDef[] = [
  { id: 'e-pickup', name: '픽업 소환권', pay: 'essence', price: 40, limit: 5, reward: { pickup: 1 }, need: 'pickup' },
  { id: 'e-ssr', name: 'SSR 조각 보따리', pay: 'essence', price: 150, limit: 3, shards: 'SSR' },
  { id: 'e-ur', name: 'UR 조각 보따리', pay: 'essence', price: 450, limit: 2, shards: 'UR' },
  { id: 'e-title', name: '칭호: 암시장의 큰손', pay: 'essence', price: 300, title: 'broker' },
  { id: 'c-pickup', name: '픽업 소환권', pay: 'coin', price: 60, limit: 5, reward: { pickup: 1 }, need: 'pickup' },
  { id: 'c-memory', name: '고대의 기억 10개', pay: 'coin', price: 70, limit: 5, reward: { memory: 10 } },
  { id: 'c-ssr', name: 'SSR 조각 보따리', pay: 'coin', price: 350, limit: 2, shards: 'SSR' },
  { id: 'c-title1', name: '칭호: 닳은 샅바', pay: 'coin', price: 300, title: 'glove' },
  { id: 'c-title2', name: '칭호: 꺼진 화로의 후계자', pay: 'coin', price: 1500, title: 'heir' },
];

/** 결투 한 판과 하루 등급 보상으로 받는 결투 주화 */
export const ARENA_COIN = { win: 20, lose: 8, daily: 20, perTier: 10 } as const;

// ── 버프·패스 ───────────────────────────────────────────────
export type BuffId = 'speed3' | 'forge2';
const DAY = 86_400_000;

export const BUFFS: Record<BuffId, { name: string; desc: string; dia: number; ms: number }> = {
  speed3: { name: '3배속 전투', desc: '배속 버튼에 3배속이 추가됩니다.', dia: 300, ms: DAY },
  forge2: { name: '쌍방망이', desc: '자동 벼리기가 두 배 빨라집니다.', dia: 200, ms: DAY },
};
/** 버프를 미리 사 둘 수 있는 최대 기간 */
export const BUFF_STACK_MS = 7 * DAY;

export const MONTHLY = { dia: 2000, days: 30, reward: { dia: 100, box: 15, ticket: 1 } as Reward } as const;

// ── 재화 묶음 ───────────────────────────────────────────────
export interface PackageDef {
  id: string;
  name: string;
  desc: string;
  dia: number;
  /** 하루 한도 */
  limit: number;
  /** 방치 엽전 시간. 구매하는 순간의 스테이지 수익으로 계산한다. */
  hours?: number;
  reward?: Reward;
}

export const PACKAGES: readonly PackageDef[] = [
  { id: 'gold2', name: '방치 엽전 2시간분', desc: '지금 스테이지의 방치 수익을 바로 받습니다.', dia: 120, limit: 3, hours: 2 },
  { id: 'gold6', name: '방치 엽전 6시간분', desc: '지금 스테이지의 방치 수익을 바로 받습니다.', dia: 320, limit: 2, hours: 6 },
  { id: 'smith', name: '대장장이 묶음', desc: '도깨비 보따리 40, 강화석 40, 풀무질 부적 8', dia: 500, limit: 1, reward: { box: 40, stone: 40, haste: 8 } },
  { id: 'digger', name: '발굴단 묶음', desc: '고대의 기억 52', dia: 700, limit: 1, reward: { memory: 52 } },
];
