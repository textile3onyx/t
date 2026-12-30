/** 모든 성장 수치가 넘지 않는 상한. double 최댓값(1.8e308) 전에 멈춰 Infinity를 막는다. */
export const MAX_VALUE = 1e300;

export function clamp(n: number, min: number, max: number): number {
  return n < min ? min : n > max ? max : n;
}

/** NaN은 fallback으로, ±Infinity는 상한으로 바꾼다. 저장·표시 직전의 모든 값이 이 함수를 지난다. */
export function safe(n: number, fallback = 0): number {
  if (Number.isNaN(n)) return fallback;
  return clamp(n, -MAX_VALUE, MAX_VALUE);
}

export function powSafe(base: number, exp: number): number {
  return safe(Math.pow(base, exp), 1);
}

/** a + a·r + a·r² + … (n개 항). 지수 성장 스탯의 누적값과 일괄 구매 비용에 쓴다. */
export function geomSum(a: number, r: number, n: number): number {
  if (n <= 0) return 0;
  if (Math.abs(r - 1) < 1e-9) return safe(a * n);
  return safe((a * (powSafe(r, n) - 1)) / (r - 1));
}

/** 현재 레벨 lv에서 k레벨을 한 번에 올리는 비용. */
export function bulkCost(base: number, r: number, lv: number, k: number): number {
  return Math.ceil(geomSum(safe(base * powSafe(r, lv)), r, k));
}

/** 예산으로 올릴 수 있는 최대 레벨 수. 닫힌 식으로 구한 뒤 반올림 오차를 보정한다. */
export function maxAffordable(budget: number, base: number, r: number, lv: number, cap: number): number {
  const room = cap - lv;
  if (room <= 0 || budget <= 0) return 0;
  const first = safe(base * powSafe(r, lv));
  let k = Math.floor(Math.log((budget * (r - 1)) / first + 1) / Math.log(r));
  k = clamp(Number.isFinite(k) ? k : 0, 0, room);
  while (k > 0 && bulkCost(base, r, lv, k) > budget) k -= 1;
  while (k < room && bulkCost(base, r, lv, k + 1) <= budget) k += 1;
  return k;
}

export type Rng = () => number;

/** 시드 고정 난수. 결투장 상대처럼 새로고침해도 같아야 하는 값에 쓴다. */
export function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(list: readonly T[], rng: Rng = Math.random): T {
  const item = list[Math.floor(rng() * list.length)];
  if (item === undefined) throw new Error('pick: 빈 목록');
  return item;
}

/** 가중치 목록에서 인덱스 하나를 뽑는다. */
export function pickWeighted(weights: readonly number[], rng: Rng = Math.random): number {
  const total = weights.reduce((sum, w) => sum + Math.max(0, w), 0);
  if (total <= 0) return 0;
  let roll = rng() * total;
  for (let i = 0; i < weights.length; i++) {
    roll -= Math.max(0, weights[i] ?? 0);
    if (roll < 0) return i;
  }
  return weights.length - 1;
}

export function shuffle<T>(list: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

/** 문자열을 난수 시드로 쓸 정수로 바꾼다(FNV-1a). */
export function hashText(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
