import { pick, pickWeighted, type Rng } from '../lib/math';
import { getHero, RARITIES, SUMMON_POOL, type HeroDef, type Rarity } from './heroes';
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

// ── 픽업 소환 ───────────────────────────────────────────────
/** 픽업 소환이 열리는 소환 레벨. 상시 소환표에서 UR이 처음 나오는 레벨과 같다. */
export const PICKUP_LEVEL = 4;

export type BannerId = 'ur';

export interface BannerDef {
  id: BannerId;
  name: string;
  /** 픽업 등급이 나왔을 때 픽업 영웅일 비중(0~1). 나머지는 같은 등급의 다른 영웅이 고르게 나눈다. */
  share: number;
  /** 이만큼 소환하면 픽업 영웅을 확정으로 준다 */
  pity: number;
  /** 매주 월요일에 다음 영웅으로 넘어간다 */
  rotation: readonly string[];
}

/** 픽업은 UR만 연다. 등급은 상시 소환과 같은 표(소환 레벨)로 뽑고, UR이 나왔을 때 픽업 영웅의 비중만 높인다. */
export const BANNERS: readonly BannerDef[] = [
  {
    id: 'ur', name: '신화의 부름', share: 0.7, pity: 200,
    rotation: ['elkarion', 'reivine', 'nasra', 'silvar', 'orpheon'],
  },
];
export const BANNER_MAP = Object.fromEntries(BANNERS.map((b) => [b.id, b])) as Record<BannerId, BannerDef>;
export const PICKUP_COST_DIA = 150;
export const PICKUP_COUNTS = [1, 10, 30] as const;

/** 월요일 0시부터 센 주 번호 */
export function weekNumber(now = new Date()): number {
  // 1970-01-05가 월요일이다.
  return Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86_400_000 - 4) / 7);
}

export function bannerHero(id: BannerId, now = new Date()): HeroDef {
  const { rotation } = BANNER_MAP[id];
  return getHero(rotation[weekNumber(now) % rotation.length] ?? rotation[0] ?? '');
}

/** 다음 교대까지 남은 날. 월요일이면 7이다. */
export function bannerDaysLeft(now = new Date()): number {
  return 7 - ((now.getDay() + 6) % 7);
}

/** 픽업 소환 1회. 등급은 상시 소환과 똑같이 뽑는다. sure면 픽업 영웅이 확정이다. */
export function rollPickup(banner: BannerDef, featured: HeroDef, level: number, sure: boolean, rng: Rng = Math.random): HeroDef {
  if (sure) return featured;
  const hero = rollHero(summonRow(level), rng);
  if (hero.rarity !== featured.rarity) return hero;
  return rng() < banner.share ? featured : pick(SUMMON_POOL[featured.rarity].filter((h) => h.id !== featured.id), rng);
}

/** 이 소환 레벨에서 픽업 영웅이 나올 확률(%) */
export function pickupRate(banner: BannerDef, featured: HeroDef, level: number): number {
  return Number(((summonRow(level)[RARITIES.indexOf(featured.rarity)] ?? 0) * banner.share).toFixed(4));
}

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
