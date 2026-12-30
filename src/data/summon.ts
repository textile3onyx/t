import { pick, pickWeighted, type Rng } from '../lib/math';
import { RARITIES, SUMMON_POOL, type HeroDef, type Rarity } from './heroes';

export const SUMMON_MAX = 10;
/** 각 소환 레벨에 도달하는 누적 횟수 */
export const SUMMON_THRESHOLDS: readonly number[] = [0, 30, 100, 250, 500, 900, 1500, 2500, 4000, 6500];

/** 소환 레벨별 확률(%). 열은 R·SR·SSR·UR 순서이고 행의 합은 100이다. */
export const SUMMON_TABLE: readonly (readonly number[])[] = [
  [82, 18, 0, 0],
  [77, 22, 1, 0],
  [72, 25.5, 2.5, 0],
  [67, 28.9, 4, 0.1],
  [62, 32, 5.7, 0.3],
  [57, 34.8, 7.6, 0.6],
  [52, 37.3, 9.7, 1],
  [47, 39.3, 12, 1.7],
  [42, 40.8, 14.5, 2.7],
  [36, 42, 18, 4],
];

export const SUMMON_COST_DIA = 100;
export const SUMMON_COUNTS = [10, 30] as const;

export function summonLevel(count: number): number {
  let lv = 1;
  for (let i = 0; i < SUMMON_THRESHOLDS.length; i++) if (count >= (SUMMON_THRESHOLDS[i] ?? Infinity)) lv = i + 1;
  return lv;
}

export function summonRow(level: number): readonly number[] {
  return SUMMON_TABLE[Math.min(SUMMON_MAX, Math.max(1, level)) - 1] ?? (SUMMON_TABLE[0] as readonly number[]);
}

export function rollHero(level: number, rng: Rng = Math.random): HeroDef {
  const rarity: Rarity = RARITIES[pickWeighted(summonRow(level), rng)] ?? 'R';
  return pick(SUMMON_POOL[rarity], rng);
}
