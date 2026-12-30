export type GrowthId = 'atk' | 'hp' | 'def' | 'critRate' | 'critDmg';

export interface GrowthDef {
  id: GrowthId;
  name: string;
  /** 1레벨 비용과 레벨당 비용 배율 */
  cost: number;
  costGrowth: number;
  /** 레벨당 고정 증가량 */
  gain: number;
  cap: number;
  percent: boolean;
}

/**
 * 비용은 레벨마다 지수로 가팔라지고 증가량은 고정이다. 힘이 크게 뛰는 순간은 GROWTH_STEPS에만 있다.
 */
export const GROWTH: Record<GrowthId, GrowthDef> = {
  atk: { id: 'atk', name: '공격력', cost: 12, costGrowth: 1.062, gain: 2, cap: 9999, percent: false },
  hp: { id: 'hp', name: '생명력', cost: 11, costGrowth: 1.062, gain: 17, cap: 9999, percent: false },
  def: { id: 'def', name: '방어력', cost: 10, costGrowth: 1.062, gain: 0.9, cap: 9999, percent: false },
  critRate: { id: 'critRate', name: '치명타 확률', cost: 150, costGrowth: 1.075, gain: 0.001, cap: 500, percent: true },
  critDmg: { id: 'critDmg', name: '치명타 피해', cost: 200, costGrowth: 1.075, gain: 0.006, cap: 9999, percent: true },
};

export const GROWTH_IDS = Object.keys(GROWTH) as GrowthId[];

/** 공격·생명·방어가 이 레벨에 닿을 때마다 해당 능력치 전체에 붙는 배율 보너스 */
export const GROWTH_STEPS: readonly { level: number; bonus: number }[] = [
  { level: 25, bonus: 0.05 },
  { level: 50, bonus: 0.08 },
  { level: 100, bonus: 0.2 },
  { level: 250, bonus: 0.5 },
  { level: 500, bonus: 1 },
  { level: 750, bonus: 1.5 },
  { level: 1000, bonus: 2.5 },
];

export function growthValue(id: GrowthId, level: number): number {
  return GROWTH[id].gain * Math.max(0, level);
}

/** 지금까지 달성한 구간 보너스의 합. 장비를 포함한 고정 합에 곱한다. */
export function growthBonus(level: number): number {
  let sum = 0;
  for (const s of GROWTH_STEPS) if (level >= s.level) sum += s.bonus;
  return sum;
}

export function nextStep(level: number): { level: number; bonus: number } | undefined {
  return GROWTH_STEPS.find((s) => s.level > level);
}
