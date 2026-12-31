import type { ClassId } from './classes';
import type { Rarity } from './heroes';
import { addMods, type ModKey, type Mods } from './mods';

/**
 * 별은 색이 네 번 바뀌며 다섯 개씩 쌓인다. 노랑 ★1~5, 보라 ★6~10, 진홍 ★11~15, 옥빛 ★16~20.
 * 승급이 올리는 것은 모두 이 파일에서 정하고, 전투는 `starMods`가 만든 Mods만 읽는다.
 */
export const STAR_COLORS = [
  { name: '노랑별', color: '#FFC940', edge: '#8a5a10' },
  { name: '보라별', color: '#B46BFF', edge: '#3d1470' },
  { name: '진홍별', color: '#FF4D78', edge: '#6b0f2a' },
  { name: '옥빛별', color: '#2CE6D8', edge: '#0b5a56' },
] as const;
export const STARS_PER_COLOR = 5;
export const MAX_STAR = STAR_COLORS.length * STARS_PER_COLOR;

export function starIndex(star: number): number {
  return Math.min(MAX_STAR, Math.max(1, Math.floor(star))) - 1;
}

/** 별 색의 차례. 0이 노랑 */
export const starColor = (star: number): number => Math.floor(starIndex(star) / STARS_PER_COLOR);
/** '보라별 2'처럼 색과 그 색의 개수로 읽는다. */
export const starName = (star: number): string => `${STAR_COLORS[starColor(star)]?.name ?? ''} ${(starIndex(star) % STARS_PER_COLOR) + 1}`;

/** ★n → ★n+1에 드는 조각. 색이 바뀌면 적은 조각부터 다시 시작한다. */
const STAR_COST: readonly number[] = [
  20, 50, 100, 200,
  80, 120, 160, 220, 300,
  160, 240, 320, 420, 540,
  300, 400, 520, 660, 820,
];
/** ★6부터 곱하는 조각 비율. 만나기 어려운 등급일수록 적게 든다. */
const COST_RATE: Record<Rarity, number> = { N: 1, UC: 1, R: 1, SR: 0.7, SSR: 0.5, UR: 0.4 };

/** 다음 별까지 드는 조각. 끝까지 올렸으면 Infinity */
export function starCost(rarity: Rarity, star: number): number {
  const base = STAR_COST[starIndex(star)];
  if (base === undefined) return Infinity;
  return star < STARS_PER_COLOR ? base : Math.max(10, Math.round((base * COST_RATE[rarity]) / 10) * 10);
}

export const canPromote = (rarity: Rarity, h: { star: number; shards: number }): boolean => h.shards >= starCost(rarity, h.star);

export const SHARDS_PER_DUPLICATE = 10;
/** 조각 10개의 값어치(영웅의 정수). ★6부터 승급에 쓴 조각과 ★20에 남은 조각에 쳐 준다. */
export const SURPLUS_ESSENCE: Record<Rarity, number> = { N: 1, UC: 2, R: 5, SR: 15, SSR: 60, UR: 250 };

/** ★n에서 승급할 때 함께 받는 정수 */
export function starEssence(rarity: Rarity, star: number): number {
  const cost = starCost(rarity, star);
  return star >= STARS_PER_COLOR && Number.isFinite(cost) ? Math.floor(cost / SHARDS_PER_DUPLICATE) * SURPLUS_ESSENCE[rarity] : 0;
}

/** 출격 능력치 배율. ★5 R(1.75)은 ★1 UR(1.9)을, ★10 N(1.53)은 ★5 R을 넘지 않는다. */
export const STAR_POWER: readonly number[] = [
  1, 1.15, 1.32, 1.52, 1.75,
  1.83, 1.9, 1.97, 2.04, 2.12,
  2.22, 2.3, 2.38, 2.46, 2.55,
  2.66, 2.75, 2.84, 2.93, 3.05,
];

/** 보유 효과 배율. 도감 전체에 더해지므로 ★5부터는 완만하게만 오른다. */
export const STAR_OWNED: readonly number[] = [
  1, 1.5, 2.1, 2.9, 4,
  4.2, 4.4, 4.6, 4.8, 5,
  5.15, 5.3, 5.45, 5.6, 5.75,
  5.9, 6.05, 6.2, 6.35, 6.5,
];

/** 스킬 피해와 쿨타임 감소. 그 별에서의 총합이다. */
const SKILL_DMG: readonly number[] = [
  0, 0.15, 0.15, 0.35, 0.6,
  0.6, 0.7, 0.7, 0.8, 1,
  1, 1.1, 1.1, 1.2, 1.4,
  1.4, 1.5, 1.5, 1.6, 1.8,
];
const SKILL_CDR: readonly number[] = [0, 0.1, 0.13, 0.16, 0.2];

/** 색마다 셋째 별에서 한 단계씩 오르는 직업 패시브 */
const PASSIVE_UP: Record<ClassId, { key: ModKey; at: readonly number[] }> = {
  guardian: { key: 'shieldPower', at: [0, 0.25, 0.35, 0.45, 0.55] },
  swordsman: { key: 'counterRate', at: [0, 0.1, 0.14, 0.18, 0.22] },
  fighter: { key: 'dotDmg', at: [0, 0.3, 0.45, 0.6, 0.75] },
  strategist: { key: 'basicDmg', at: [0, 0.15, 0.22, 0.29, 0.36] },
};

/** 색이 바뀌는 별(★6·11·16)에서 열리는 새 패시브 */
export function awakenMods(cls: ClassId, color: number): Mods | null {
  if (color === 1) {
    return { guardian: { dmgReduce: 0.06 }, swordsman: { counterDmg: 0.4 }, fighter: { atkSpeed: 0.1 }, strategist: { critRate: 0.08 } }[cls];
  }
  return color === 2 ? { bossDmg: 0.15 } : color === 3 ? { lifesteal: 0.06 } : null;
}

/** 별이 그 영웅 자신에게 주는 스킬·패시브 효과의 합. 출격 배율과 보유 효과는 따로 셈한다. */
export function starMods(cls: ClassId, star: number): Mods {
  const i = starIndex(star);
  const color = starColor(star);
  // 각 색의 셋째 별과 넷째 별에서 한 단계씩 오른다.
  const steps = (nth: number) => color + (i % STARS_PER_COLOR >= nth - 1 ? 1 : 0);
  const up = PASSIVE_UP[cls];
  const own: Mods = { skillDmg: SKILL_DMG[i] ?? 0, cdr: SKILL_CDR[steps(4)] ?? 0, [up.key]: up.at[steps(3)] ?? 0 };
  return addMods(own, ...Array.from({ length: color }, (_, c) => awakenMods(cls, c + 1)));
}
