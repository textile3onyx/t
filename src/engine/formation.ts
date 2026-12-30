import type { Mods } from '../data/mods';

export type ColumnId = 0 | 1 | 2;

export interface ColumnDef {
  name: string;
  short: string;
  aggro: number;
  mods: Mods;
  label: string;
  /** 좁은 칸에 쓰는 짧은 표기 */
  tag: string;
}

/** 열 버프. 0 후열(화면 왼쪽) · 1 중열 · 2 전열(화면 오른쪽) */
export const COLUMNS: readonly [ColumnDef, ColumnDef, ColumnDef] = [
  { name: '후열', short: '후', aggro: 1, mods: { atkPct: 0.15 }, label: '공격 +15%', tag: '공 +15%' },
  { name: '중열', short: '중', aggro: 1.5, mods: { atkPct: 0.07, defPct: 0.07 }, label: '공·방 +7%', tag: '공·방 +7%' },
  { name: '전열', short: '전', aggro: 3, mods: { defPct: 0.15 }, label: '방어 +15%', tag: '방 +15%' },
];

export function columnOf(cell: number): ColumnId {
  return (((cell % 3) + 3) % 3) as ColumnId;
}

export function rowOf(cell: number): number {
  return Math.floor(cell / 3);
}

export function columnDef(cell: number): ColumnDef {
  return COLUMNS[columnOf(cell)];
}

/** 서 있는 칸들의 예상 피격 비율. 가중치 / 전체 가중치 합. */
export function aggroShares(cells: readonly number[]): number[] {
  const weights = cells.map((c) => columnDef(c).aggro);
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (total > 0 ? w / total : 0));
}
