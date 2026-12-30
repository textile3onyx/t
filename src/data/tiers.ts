/** 총 전투력 휘장. 자릿수를 넘을 때마다 승격한다. */
export interface CpTier {
  name: string;
  at: number;
  /** 휘장 바깥·안쪽 색 */
  colors: readonly [string, string];
  /** 휘장 모양: 뒤로 갈수록 장식이 늘어난다 */
  shape: 0 | 1 | 2 | 3 | 4;
}

const BASE: readonly CpTier[] = [
  { name: '청동', at: 1e4, colors: ['#d8935a', '#6b3a1c'], shape: 0 },
  { name: '강철', at: 5e4, colors: ['#c9d3de', '#4a5666'], shape: 1 },
  { name: '미스릴', at: 2.5e5, colors: ['#8fe3f0', '#1f5a78'], shape: 2 },
  { name: '오리할콘', at: 1e6, colors: ['#ffd76a', '#8a4b10'], shape: 3 },
  { name: '잿불 군주', at: 1e7, colors: ['#ff7a3d', '#7a1220'], shape: 4 },
];
const ROMAN = ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

/** 잿불 군주 뒤로는 열 배마다 한 단계씩 이어진다. */
export const CP_TIERS: readonly CpTier[] = [
  ...BASE,
  ...ROMAN.map((r, i): CpTier => ({ name: `잿불 군주 ${r}`, at: 10 ** (8 + i), colors: ['#ff7a3d', '#7a1220'], shape: 4 })),
];

/** 0은 휘장 없음, 1부터 CP_TIERS의 순서 */
export function cpTierIndex(cp: number): number {
  let n = 0;
  for (const t of CP_TIERS) {
    if (cp < t.at) break;
    n += 1;
  }
  return n;
}

export function cpTier(index: number): CpTier | null {
  return index > 0 ? (CP_TIERS[Math.min(index, CP_TIERS.length) - 1] ?? null) : null;
}

/** 슬롯 총 강화 단계가 넘을 때마다 발밑 마법진과 무기 빛이 진화한다. */
export const AURA_STEPS: readonly number[] = [15, 40, 80, 150, 250, 400];

export function auraTier(totalEnhance: number): number {
  return AURA_STEPS.filter((n) => totalEnhance >= n).length;
}
