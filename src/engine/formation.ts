import type { Mods } from '../data/mods';

/**
 * 출격한 영웅 모두가 받는 보너스. 예전에는 선 열에 따라 달랐지만, 자리만 바꿔도 보스를 깨는 비율이 흔들려
 * 질 때마다 자리를 의심하게 되었다. 이제 3×3 판의 자리는 모습일 뿐이고 싸움에는 쓰지 않는다.
 */
export const SORTIE_MODS: Mods = { atkPct: 0.07, defPct: 0.07 };

/** 요괴가 선 열(0 뒤 · 1 가운데 · 2 앞)마다 아군의 표적이 될 비중. 앞줄부터 쓰러지게 한다. */
const FOE_WEIGHT = [1, 1.5, 3] as const;

export function rowOf(cell: number): number {
  return Math.floor(cell / 3);
}

/** 표적이 될 비중. 영웅은 어디에 서 있든 같다. */
export function targetWeight(unit: { cls: unknown; cell: number }): number {
  return unit.cls ? 1 : (FOE_WEIGHT[unit.cell % 3] ?? 1);
}
