import { pick, pickWeighted, type Rng } from '../lib/math';
import { RARITIES, SUMMON_POOL, type HeroDef, type Rarity } from './heroes';
import type { Reward } from './rewards';

export const SUMMON_MAX = 10;
/** 각 소환 레벨에 도달하는 누적 횟수 */
export const SUMMON_THRESHOLDS: readonly number[] = [0, 50, 200, 500, 1200, 2500, 5000, 9000, 15000, 25000];

/** 소환 레벨별 확률(%). 열은 N·UC·R·SR·SSR·UR 순서이고 행의 합은 100이다. */
export const SUMMON_TABLE: readonly (readonly number[])[] = [
  [72, 24, 3.8, 0.2, 0, 0],
  [63, 28.5, 7.7, 0.78, 0.02, 0],
  [55, 32, 11.5, 1.45, 0.05, 0],
  [46, 35.5, 15.6, 2.7, 0.19, 0.01],
  [38, 38, 19.5, 4.1, 0.38, 0.02],
  [32, 39, 22.9, 5.5, 0.56, 0.04],
  [27, 39.5, 25.8, 6.85, 0.78, 0.07],
  [23, 39.5, 28.2, 8.2, 1, 0.1],
  [19, 39, 30.6, 9.75, 1.48, 0.17],
  [15, 38.5, 32.75, 11.5, 2, 0.25],
];

/** 생애 첫 소환 한 번에만 쓰는 확률. SR 이상은 나오지 않는다. */
export const FIRST_ROW: readonly number[] = [68, 26, 6, 0, 0, 0];

export const SUMMON_COST_DIA = 100;
export const SUMMON_COUNTS = [10, 30] as const;

/** 소환 레벨이 오를 때마다 한 번 받는 보상. 0번은 Lv.2 달성 보상이다. */
export const SUMMON_LEVEL_REWARDS: readonly Reward[] = [
  { ticket: 10 }, { ticket: 15, dia: 300 }, { ticket: 20, dia: 500 }, { pickSR: 1, ticket: 20 }, { ticket: 40, dia: 1000 },
  { pickSR: 2, ticket: 40 }, { pickSSR: 1 }, { ticket: 100, dia: 2000 }, { pickSSR: 2 },
];

/** 천장: 소환 1회마다 마일리지 1. 모아서 확정 소환으로 바꾼다. */
export const MILEAGE: readonly { rarity: Extract<Rarity, 'SR' | 'SSR' | 'UR'>; cost: number }[] = [
  { rarity: 'SR', cost: 300 },
  { rarity: 'SSR', cost: 2000 },
  { rarity: 'UR', cost: 10000 },
];

export function summonLevel(count: number): number {
  let lv = 1;
  for (let i = 0; i < SUMMON_THRESHOLDS.length; i++) if (count >= (SUMMON_THRESHOLDS[i] ?? Infinity)) lv = i + 1;
  return lv;
}

export function summonRow(level: number): readonly number[] {
  return SUMMON_TABLE[Math.min(SUMMON_MAX, Math.max(1, level)) - 1] ?? (SUMMON_TABLE[0] as readonly number[]);
}

export function rollHero(row: readonly number[], rng: Rng = Math.random): HeroDef {
  const rarity: Rarity = RARITIES[pickWeighted(row, rng)] ?? 'N';
  return pick(SUMMON_POOL[rarity], rng);
}
