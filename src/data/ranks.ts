import type { MonsterShape } from './monsters';

export interface RankDef {
  name: string;
  /** 이 계급에 도전하는 데 필요한 유저 레벨과 클리어 스테이지 */
  level: number;
  stage: number;
  /** 주인공의 공격·생명·방어 배율 */
  mult: number;
  /** 전투 화면 오라 색. 계급이 오를수록 고리와 불티가 늘어난다. */
  aura: string | null;
  trial: { name: string; shape: MonsterShape; color: string; accent: string; power: number } | null;
}

/** 주인공 계급. 조건을 채우고 1:1 승급 시험을 이겨야 다음 계급이 된다. */
export const RANKS: readonly RankDef[] = [
  { name: '소도깨비', level: 1, stage: 0, mult: 1, aura: null, trial: null },
  { name: '풀무꾼', level: 15, stage: 11, mult: 1.3, aura: '#c9bfae', trial: { name: '녹슨 갑주 허수아비', shape: 'husk', color: '#8a8494', accent: '#ffd9a0', power: 9 } },
  { name: '견습 장인', level: 35, stage: 20, mult: 1.7, aura: '#7fd0ff', trial: { name: '서리 곳간지기', shape: 'skullgat', color: '#3c6a94', accent: '#6ff0ff', power: 19 } },
  { name: '대장장이', level: 60, stage: 35, mult: 2.3, aura: '#a9e88a', trial: { name: '이끼 낀 두정갑', shape: 'husk', color: '#5f8a4e', accent: '#d7f29a', power: 33 } },
  { name: '산문지기', level: 85, stage: 50, mult: 3.1, aura: '#c79bff', trial: { name: '무너진 산문의 원혼', shape: 'wraith', color: '#8a62c8', accent: '#ecd6ff', power: 48 } },
  { name: '도깨비 대장', level: 110, stage: 75, mult: 4.2, aura: '#ffb347', trial: { name: '옛 도깨비 대장', shape: 'husk', color: '#b0442a', accent: '#ffb04a', power: 73 } },
  { name: '화로의 주인', level: 135, stage: 100, mult: 5.8, aura: '#ff6a3d', trial: { name: '첫 화로의 그림자', shape: 'mirror', color: '#7a2c1c', accent: '#ff7a3a', power: 98 } },
  { name: '신명의 왕', level: 165, stage: 140, mult: 8, aura: '#ff4d5e', trial: { name: '꺼진 도깨비불의 왕', shape: 'monk', color: '#7c1c3c', accent: '#F42C56', power: 138 } },
];

export function rankOf(index: number): RankDef {
  return RANKS[Math.min(RANKS.length - 1, Math.max(0, Math.floor(index)))] as RankDef;
}

/** 승급 시험을 처음 통과했을 때 받는 여의주 */
export const rankFirstDia = (rank: number): number => Math.min(500, 100 + 50 * rank);

/** 승급 시험 보스의 능력치 배율과 제한 시간 */
export const TRIAL = { hp: 9, atk: 2.2, time: 45 } as const;
