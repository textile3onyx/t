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
    id: 'fire', name: '화염', color: '#ff7a3d', deep: '#6b1f12', synergyName: '들불',
    synergy: [
      { count: 2, mods: { atkPct: 0.1 } },
      { count: 3, mods: { atkPct: 0.18, dotDmg: 0.2 } },
      { count: 4, mods: { atkPct: 0.28, dotDmg: 0.4 } },
    ],
  },
  water: {
    id: 'water', name: '냉기', color: '#5cb8e6', deep: '#143a5c', synergyName: '결빙',
    synergy: [
      { count: 2, mods: { hpPct: 0.12 } },
      { count: 3, mods: { hpPct: 0.2, cdr: 0.08 } },
      { count: 4, mods: { hpPct: 0.3, cdr: 0.14 } },
    ],
  },
  nature: {
    id: 'nature', name: '대지', color: '#8cc152', deep: '#26451c', synergyName: '뿌리내림',
    synergy: [
      { count: 2, mods: { defPct: 0.15 } },
      { count: 3, mods: { defPct: 0.25, healPower: 0.2 } },
      { count: 4, mods: { defPct: 0.35, healPower: 0.4 } },
    ],
  },
  light: {
    id: 'light', name: '번개', color: '#f4d06a', deep: '#5c4313', synergyName: '뇌명',
    synergy: [
      { count: 2, mods: { critDmg: 0.2 } },
      { count: 3, mods: { critDmg: 0.35, shieldPower: 0.2 } },
      { count: 4, mods: { critDmg: 0.5, shieldPower: 0.4 } },
    ],
  },
  dark: {
    id: 'dark', name: '심연', color: '#b07be0', deep: '#371c52', synergyName: '월식',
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
  name: '오색 공명',
  mods: { atkPct: 0.14, hpPct: 0.14, defPct: 0.14 },
};

const STRONG_AGAINST: Record<ElementId, ElementId> = {
  fire: 'nature',
  nature: 'water',
  water: 'fire',
  light: 'dark',
  dark: 'light',
};

/** 상성 배율. 화염→대지→냉기→화염 순환, 번개와 심연은 서로에게 강하다. */
export function elementMultiplier(attacker: ElementId, defender: ElementId): number {
  if (STRONG_AGAINST[attacker] === defender) return 1.25;
  if (STRONG_AGAINST[defender] === attacker) return 0.85;
  return 1;
}
