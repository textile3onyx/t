import { geomSum } from '../lib/math';

export type GrowthId = 'atk' | 'hp' | 'def' | 'critRate' | 'critDmg';

export interface GrowthDef {
  id: GrowthId;
  name: string;
  /** 1레벨 비용과 레벨당 비용 배율 */
  cost: number;
  costGrowth: number;
  /** 1레벨 증가량과 레벨당 증가량 배율(1이면 선형) */
  gain: number;
  gainGrowth: number;
  cap: number;
  percent: boolean;
}

/**
 * 비용과 증가량이 모두 지수로 자란다. gainGrowth < costGrowth 이므로 골드 수입이 지수로 늘어도
 * 성장 속도는 스테이지 난이도보다 조금 느리게 따라가고, 그 차이를 장비·승급·병법이 메운다.
 */
export const GROWTH: Record<GrowthId, GrowthDef> = {
  atk: { id: 'atk', name: '공격력', cost: 20, costGrowth: 1.07, gain: 2, gainGrowth: 1.042, cap: 9999, percent: false },
  hp: { id: 'hp', name: '생명력', cost: 18, costGrowth: 1.07, gain: 15, gainGrowth: 1.042, cap: 9999, percent: false },
  def: { id: 'def', name: '방어력', cost: 16, costGrowth: 1.07, gain: 1.1, gainGrowth: 1.042, cap: 9999, percent: false },
  critRate: { id: 'critRate', name: '치명타 확률', cost: 120, costGrowth: 1.045, gain: 0.001, gainGrowth: 1, cap: 500, percent: true },
  critDmg: { id: 'critDmg', name: '치명타 피해', cost: 150, costGrowth: 1.05, gain: 0.006, gainGrowth: 1, cap: 9999, percent: true },
};

export const GROWTH_IDS = Object.keys(GROWTH) as GrowthId[];

export function growthValue(id: GrowthId, level: number): number {
  const g = GROWTH[id];
  return geomSum(g.gain, g.gainGrowth, level);
}
