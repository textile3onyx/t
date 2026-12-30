import { bulkCost } from '../lib/math';
import type { ModKey } from './mods';

export type TacticTree = 'attack' | 'defense';

export interface TacticDef {
  id: string;
  tree: TacticTree;
  name: string;
  key: ModKey;
  /** 레벨당 증가량 */
  per: number;
  max: number;
  cost: number;
  costGrowth: number;
  /** 트리에서의 단(위에서부터 0) */
  tier: number;
  /** 선행 병법과 필요 레벨 */
  need?: { id: string; level: number };
}

export const TACTICS: readonly TacticDef[] = [
  { id: 'a1', tree: 'attack', name: '진군의 북', key: 'atkPct', per: 0.015, max: 200, cost: 3, costGrowth: 1.055, tier: 0 },
  { id: 'a2', tree: 'attack', name: '연격술', key: 'basicDmg', per: 0.02, max: 100, cost: 4, costGrowth: 1.07, tier: 1, need: { id: 'a1', level: 5 } },
  { id: 'a3', tree: 'attack', name: '비기 전수', key: 'skillDmg', per: 0.02, max: 100, cost: 4, costGrowth: 1.07, tier: 1, need: { id: 'a1', level: 5 } },
  { id: 'a4', tree: 'attack', name: '급소 연구', key: 'critDmg', per: 0.025, max: 100, cost: 6, costGrowth: 1.075, tier: 2, need: { id: 'a2', level: 10 } },
  { id: 'a5', tree: 'attack', name: '되치기의 묘', key: 'counterDmg', per: 0.03, max: 100, cost: 6, costGrowth: 1.075, tier: 2, need: { id: 'a3', level: 10 } },
  { id: 'a6', tree: 'attack', name: '결전 태세', key: 'bossDmg', per: 0.02, max: 100, cost: 10, costGrowth: 1.08, tier: 3, need: { id: 'a4', level: 10 } },
  { id: 'd1', tree: 'defense', name: '군량 비축', key: 'hpPct', per: 0.015, max: 200, cost: 3, costGrowth: 1.055, tier: 0 },
  { id: 'd2', tree: 'defense', name: '견고한 진', key: 'defPct', per: 0.02, max: 100, cost: 4, costGrowth: 1.07, tier: 1, need: { id: 'd1', level: 5 } },
  { id: 'd3', tree: 'defense', name: '방패벽', key: 'shieldPower', per: 0.015, max: 100, cost: 4, costGrowth: 1.07, tier: 1, need: { id: 'd1', level: 5 } },
  { id: 'd4', tree: 'defense', name: '야전 구호', key: 'healPower', per: 0.02, max: 100, cost: 6, costGrowth: 1.075, tier: 2, need: { id: 'd2', level: 10 } },
  { id: 'd5', tree: 'defense', name: '불굴의 정신', key: 'statusResist', per: 0.006, max: 100, cost: 6, costGrowth: 1.075, tier: 2, need: { id: 'd3', level: 10 } },
  { id: 'd6', tree: 'defense', name: '철의 대오', key: 'dmgReduce', per: 0.003, max: 100, cost: 10, costGrowth: 1.08, tier: 3, need: { id: 'd4', level: 10 } },
];

export const TACTIC_MAP: ReadonlyMap<string, TacticDef> = new Map(TACTICS.map((t) => [t.id, t]));

export function tacticCost(def: TacticDef, level: number, count = 1): number {
  return bulkCost(def.cost, def.costGrowth, level, count);
}

export function isTacticUnlocked(def: TacticDef, levels: Readonly<Record<string, number>>): boolean {
  return !def.need || (levels[def.need.id] ?? 0) >= def.need.level;
}
