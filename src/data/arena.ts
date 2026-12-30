export interface TierDef {
  id: string;
  name: string;
  color: string;
  deep: string;
  min: number;
  /** 매일 받는 보상 */
  daily: { dia: number; ticket: number };
  /** 처음 도달했을 때 한 번 받는 보상 */
  first: { dia: number; ticket: number; memory: number };
}

export const TIERS: readonly TierDef[] = [
  { id: 'bronze', name: '브론즈', color: '#c98b5e', deep: '#47291a', min: 0, daily: { dia: 100, ticket: 1 }, first: { dia: 0, ticket: 0, memory: 0 } },
  { id: 'silver', name: '실버', color: '#c3ccd6', deep: '#343c46', min: 1100, daily: { dia: 160, ticket: 2 }, first: { dia: 500, ticket: 5, memory: 10 } },
  { id: 'gold', name: '골드', color: '#f0c05a', deep: '#54390c', min: 1300, daily: { dia: 240, ticket: 3 }, first: { dia: 800, ticket: 10, memory: 20 } },
  { id: 'platinum', name: '플래티넘', color: '#79d6c4', deep: '#134a44', min: 1550, daily: { dia: 340, ticket: 4 }, first: { dia: 1200, ticket: 15, memory: 30 } },
  { id: 'diamond', name: '다이아몬드', color: '#7fb8ff', deep: '#17366b', min: 1850, daily: { dia: 460, ticket: 6 }, first: { dia: 1800, ticket: 20, memory: 50 } },
  { id: 'master', name: '마스터', color: '#c18bff', deep: '#3b1c63', min: 2200, daily: { dia: 620, ticket: 8 }, first: { dia: 2500, ticket: 30, memory: 80 } },
  { id: 'challenger', name: '챌린저', color: '#ff6a6a', deep: '#5f1420', min: 2600, daily: { dia: 900, ticket: 12 }, first: { dia: 5000, ticket: 50, memory: 150 } },
];

export const ARENA_START = 1000;
export const ARENA_TRIES = 5;
export const ARENA_TIME = 60;

export function tierIndex(score: number): number {
  let index = 0;
  TIERS.forEach((t, i) => {
    if (score >= t.min) index = i;
  });
  return index;
}

export function tierOf(score: number): TierDef {
  return TIERS[tierIndex(score)] ?? (TIERS[0] as TierDef);
}

/** 승점의 스테이지 환산 전력. 승점이 높을수록 상대가 강해진다. */
export function arenaPower(score: number): number {
  return Math.max(1, 28 + (score - ARENA_START) / 22);
}

/** 상대가 나보다 높을수록 많이 얻는다. */
export function winPoints(mine: number, foe: number): number {
  return Math.round(Math.min(40, Math.max(12, 22 + (foe - mine) / 8)));
}

export function losePoints(mine: number, foe: number): number {
  return Math.round(Math.min(20, Math.max(5, 12 - (foe - mine) / 14)));
}

/** 후보 3명의 승점 차 */
export const FOE_OFFSETS: readonly number[] = [-60, 10, 90];
