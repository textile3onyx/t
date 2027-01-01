export type ClassId = 'guardian' | 'swordsman' | 'fighter' | 'strategist';

export interface ClassDef {
  id: ClassId;
  name: string;
  color: string;
  passiveName: string;
  passive: string;
  /** 기본 능력치 성향 배율 */
  atk: number;
  hp: number;
  def: number;
  /** 일반 공격 간격(초) */
  interval: number;
  /** 자동 편성이 세우는 열(0 뒤, 1 가운데, 2 앞). 모습만 다르고 효과는 없다 */
  preferCol: 0 | 1 | 2;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  guardian: {
    id: 'guardian', name: '금강역사', color: '#6fb7c9', passiveName: '금강의 맹세',
    passive: '전투 시작과 7초마다 아군 전체에게 자신의 최대 생명력 14%만큼 보호막을 준다. 받는 피해 15% 감소.',
    atk: 0.72, hp: 1.55, def: 1.6, interval: 1.6, preferCol: 2,
  },
  swordsman: {
    id: 'swordsman', name: '퇴마검객', color: '#e0d2b8', passiveName: '받아치기',
    passive: '피격 시 30% 확률로 공격력 120% 피해를 되돌려준다.',
    atk: 1.12, hp: 1.05, def: 1.05, interval: 1.25, preferCol: 1,
  },
  fighter: {
    id: 'fighter', name: '번개야차', color: '#e07a5a', passiveName: '난타',
    passive: '일반 공격이 3연타로 들어가고, 연타마다 35% 확률로 출혈(4초, 최대 5중첩)을 남긴다.',
    atk: 1.08, hp: 1.1, def: 0.9, interval: 1.4, preferCol: 1,
  },
  strategist: {
    id: 'strategist', name: '음양술사', color: '#b794e6', passiveName: '전장 장악',
    passive: '일반 공격이 적 전체를 타격한다. 대상마다 9% 확률로 침묵 2초, 5% 확률로 기절 1초.',
    atk: 1.0, hp: 0.82, def: 0.75, interval: 1.7, preferCol: 0,
  },
};

export const CLASS_IDS = Object.keys(CLASSES) as ClassId[];

export const PASSIVE = {
  guardianEvery: 7,
  guardianShield: 0.14,
  guardianReduce: 0.15,
  counterRate: 0.3,
  counterCoef: 1.2,
  fighterHits: 3,
  fighterCoef: 0.42,
  bleedChance: 0.35,
  bleedCoef: 0.1,
  bleedDur: 4,
  bleedMax: 5,
  strategistCoef: 0.5,
  silenceChance: 0.09,
  silenceDur: 2,
  stunChance: 0.05,
  stunDur: 1,
  /** 보호막 총량 상한(최대 생명력 대비) */
  shieldCap: 0.6,
} as const;
