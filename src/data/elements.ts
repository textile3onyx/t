import type { Mods } from './mods';

export type ElementId = 'fire' | 'water' | 'nature' | 'light' | 'dark';

export interface ElementDef {
  id: ElementId;
  name: string;
  color: string;
  deep: string;
  /** 같은 속성 인원 2·3·4명일 때의 파티 시너지 */
  synergy: { count: 2 | 3 | 4; mods: Mods }[];
  synergyName: string;
}

export const ELEMENTS: Record<ElementId, ElementDef> = {
  fire: {
    id: 'fire', name: '업화', color: '#ff5722', deep: '#6b1f12', synergyName: '들불',
    synergy: [
      { count: 2, mods: { atkPct: 0.1 } },
      { count: 3, mods: { atkPct: 0.18, dotDmg: 0.2 } },
      { count: 4, mods: { atkPct: 0.28, dotDmg: 0.4 } },
    ],
  },
  water: {
    id: 'water', name: '빙옥', color: '#2ce6d8', deep: '#0a4650', synergyName: '결빙',
    synergy: [
      { count: 2, mods: { hpPct: 0.12 } },
      { count: 3, mods: { hpPct: 0.2, cdr: 0.08 } },
      { count: 4, mods: { hpPct: 0.3, cdr: 0.14 } },
    ],
  },
  nature: {
    id: 'nature', name: '청목', color: '#38e54d', deep: '#0f4a1e', synergyName: '뿌리내림',
    synergy: [
      { count: 2, mods: { defPct: 0.15 } },
      { count: 3, mods: { defPct: 0.25, healPower: 0.2 } },
      { count: 4, mods: { defPct: 0.35, healPower: 0.4 } },
    ],
  },
  light: {
    id: 'light', name: '벽력', color: '#ffd60a', deep: '#5a4206', synergyName: '뇌명',
    synergy: [
      { count: 2, mods: { critDmg: 0.2 } },
      { count: 3, mods: { critDmg: 0.35, shieldPower: 0.2 } },
      { count: 4, mods: { critDmg: 0.5, shieldPower: 0.4 } },
    ],
  },
  dark: {
    id: 'dark', name: '야차', color: '#b537f2', deep: '#3a0f5c', synergyName: '월식',
    synergy: [
      { count: 2, mods: { critRate: 0.08 } },
      { count: 3, mods: { critRate: 0.12, lifesteal: 0.04 } },
      { count: 4, mods: { critRate: 0.18, lifesteal: 0.08 } },
    ],
  },
};

export const ELEMENT_IDS = Object.keys(ELEMENTS) as ElementId[];

/** 다섯 속성을 모두 다르게 편성했을 때의 시너지 */
export const RAINBOW_SYNERGY: { name: string; mods: Mods } = {
  name: '오행 공명',
  mods: { atkPct: 0.14, hpPct: 0.14, defPct: 0.14 },
};

const STRONG_AGAINST: Record<ElementId, ElementId> = {
  fire: 'nature',
  nature: 'water',
  water: 'fire',
  light: 'dark',
  dark: 'light',
};

/** 강한 속성으로 때릴 때와 약한 속성으로 때릴 때의 피해 배율 */
export const ELEMENT_EDGE = { strong: 1.25, weak: 0.85 } as const;

/** 상성 배율. 업화→청목→빙옥→업화 순환, 벽력과 야차는 서로에게 강하다. */
export function elementMultiplier(attacker: ElementId, defender: ElementId): number {
  if (STRONG_AGAINST[attacker] === defender) return ELEMENT_EDGE.strong;
  if (STRONG_AGAINST[defender] === attacker) return ELEMENT_EDGE.weak;
  return 1;
}

/** 이 속성의 약점. 이 속성으로 때리면 피해가 1.25배다. */
export function weaknessOf(target: ElementId): ElementId {
  return ELEMENT_IDS.find((id) => STRONG_AGAINST[id] === target) ?? target;
}
