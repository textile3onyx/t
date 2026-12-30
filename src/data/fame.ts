import type { Reward } from './rewards';

/** 명예의 전당: 챕터 보스 최초 토벌과 승급을 새기고 기념 보상을 준다. */
export function fameRate(kind: 'chapter' | 'rank', level: number): number {
  const n = Math.max(1, level);
  // 뒤로 갈수록 드문 기록이 된다. 화면에는 소수 첫째 자리까지 쓴다.
  return Math.max(0.1, Math.round((kind === 'chapter' ? 46.3 / n ** 1.55 : 38.7 / n ** 1.7) * 10) / 10);
}

export function fameReward(kind: 'chapter' | 'rank', level: number): Reward {
  return kind === 'chapter' ? { dia: Math.min(600, 100 + 50 * level) } : { dia: Math.min(500, 100 + 50 * level) };
}
