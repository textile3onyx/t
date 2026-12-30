import type { ElementId } from './elements';
import type { SkillDef } from './heroes';

export type MonsterShape =
  | 'slime' | 'bat' | 'wolf' | 'skeleton' | 'imp' | 'shroom' | 'wraith' | 'husk'
  | 'golem' | 'treant' | 'lich' | 'ogre' | 'drake' | 'brazier' | 'mimic' | 'mirror';

export interface MonsterDef {
  id: string;
  name: string;
  shape: MonsterShape;
  element: ElementId;
  color: string;
  accent: string;
  atk: number;
  hp: number;
  def: number;
  interval: number;
  /** 0 후열(원거리)·1 중열·2 전열 */
  col: 0 | 1 | 2;
}

export const MONSTERS: Record<string, MonsterDef> = {
  ashSlime: { id: 'ashSlime', name: '재 슬라임', shape: 'slime', element: 'fire', color: '#7a5a58', accent: '#ff8a4a', atk: 0.9, hp: 1.1, def: 0.8, interval: 1.7, col: 2 },
  cinderImp: { id: 'cinderImp', name: '불티 임프', shape: 'imp', element: 'fire', color: '#a03a2c', accent: '#ffb45a', atk: 1.2, hp: 0.75, def: 0.7, interval: 1.5, col: 0 },
  soot: { id: 'soot', name: '그을음 박쥐', shape: 'bat', element: 'dark', color: '#4a3d55', accent: '#d47aff', atk: 1.05, hp: 0.8, def: 0.7, interval: 1.2, col: 1 },
  frostWolf: { id: 'frostWolf', name: '서리 늑대', shape: 'wolf', element: 'water', color: '#7e9db5', accent: '#e4f4ff', atk: 1.15, hp: 1.0, def: 0.9, interval: 1.3, col: 2 },
  iceWraith: { id: 'iceWraith', name: '빙곡 망령', shape: 'wraith', element: 'water', color: '#5b86ad', accent: '#c9f0ff', atk: 1.15, hp: 0.85, def: 0.7, interval: 1.6, col: 0 },
  frostSlime: { id: 'frostSlime', name: '살얼음 슬라임', shape: 'slime', element: 'water', color: '#5f93b8', accent: '#dff6ff', atk: 0.9, hp: 1.15, def: 0.9, interval: 1.7, col: 1 },
  sporeling: { id: 'sporeling', name: '포자병', shape: 'shroom', element: 'nature', color: '#c45a4c', accent: '#f4e2bf', atk: 0.95, hp: 1.15, def: 0.95, interval: 1.6, col: 2 },
  bogImp: { id: 'bogImp', name: '늪 임프', shape: 'imp', element: 'nature', color: '#5f7a3c', accent: '#d7ee7a', atk: 1.15, hp: 0.85, def: 0.7, interval: 1.4, col: 0 },
  mossWolf: { id: 'mossWolf', name: '이끼 늑대', shape: 'wolf', element: 'nature', color: '#5d6f4a', accent: '#c7e08a', atk: 1.1, hp: 1.05, def: 0.9, interval: 1.35, col: 1 },
  boneguard: { id: 'boneguard', name: '성당 해골병', shape: 'skeleton', element: 'light', color: '#d9cfb8', accent: '#e8b64a', atk: 1.05, hp: 1.1, def: 1.1, interval: 1.5, col: 2 },
  husk: { id: 'husk', name: '빈 갑주', shape: 'husk', element: 'light', color: '#8d8a94', accent: '#ffe08a', atk: 1.05, hp: 1.25, def: 1.3, interval: 1.8, col: 1 },
  choirWraith: { id: 'choirWraith', name: '성가대 망령', shape: 'wraith', element: 'light', color: '#b5a272', accent: '#fff2c0', atk: 1.2, hp: 0.85, def: 0.7, interval: 1.6, col: 0 },
  abyssBat: { id: 'abyssBat', name: '심연 박쥐', shape: 'bat', element: 'dark', color: '#3a2a58', accent: '#ff6ad0', atk: 1.2, hp: 0.85, def: 0.8, interval: 1.15, col: 1 },
  voidKnight: { id: 'voidKnight', name: '공허 갑주', shape: 'husk', element: 'dark', color: '#4b3d66', accent: '#c79aff', atk: 1.1, hp: 1.3, def: 1.3, interval: 1.7, col: 2 },
  gloom: { id: 'gloom', name: '땅거미 망령', shape: 'wraith', element: 'dark', color: '#54407a', accent: '#e2b8ff', atk: 1.25, hp: 0.85, def: 0.7, interval: 1.6, col: 0 },
  mimic: { id: 'mimic', name: '미믹', shape: 'mimic', element: 'dark', color: '#8a5a30', accent: '#f0c05a', atk: 1.3, hp: 1.4, def: 1.1, interval: 1.4, col: 2 },
  mirror: { id: 'mirror', name: '그림자 거울', shape: 'mirror', element: 'dark', color: '#2f2740', accent: '#a9c8ff', atk: 1.35, hp: 1.3, def: 1, interval: 1.3, col: 1 },
};

export function getMonster(id: string): MonsterDef {
  const def = MONSTERS[id];
  if (!def) throw new Error(`알 수 없는 몬스터: ${id}`);
  return def;
}

export interface BossDef {
  id: string;
  name: string;
  shape: MonsterShape;
  element: ElementId;
  color: string;
  accent: string;
  skill: SkillDef;
}

export const BOSSES: Record<string, BossDef> = {
  ogre: {
    id: 'ogre', name: '재 먹는 오우거', shape: 'ogre', element: 'fire', color: '#7d5148', accent: '#ff8a3d',
    skill: { name: '대지 강타', cd: 7, target: 'all', hits: 1, coef: 1.3, effects: [{ kind: 'stun', chance: 0.2, dur: 1 }], vfx: 'quake' },
  },
  drake: {
    id: 'drake', name: '빙곡의 비룡', shape: 'drake', element: 'water', color: '#4f82a8', accent: '#d6f3ff',
    skill: { name: '서리 숨결', cd: 7, target: 'all', hits: 2, coef: 0.7, effects: [{ kind: 'defDown', chance: 0.4, dur: 4, val: 0.2 }], vfx: 'ice' },
  },
  treant: {
    id: 'treant', name: '썩은 고목', shape: 'treant', element: 'nature', color: '#5e4a32', accent: '#a8d25c',
    skill: { name: '독뿌리', cd: 8, target: 'all', hits: 1, coef: 0.9, effects: [{ kind: 'bleed', chance: 0.6, dur: 4, val: 0.12 }], buffs: [{ kind: 'defUp', val: 0.2, dur: 5 }], vfx: 'root' },
  },
  lich: {
    id: 'lich', name: '무너진 대주교', shape: 'lich', element: 'light', color: '#c2b48c', accent: '#ffe48a',
    skill: { name: '거짓 성가', cd: 8, target: 'all', hits: 1, coef: 1.1, shield: 0.06, effects: [{ kind: 'silence', chance: 0.4, dur: 2 }], vfx: 'beam' },
  },
  abyssOgre: {
    id: 'abyssOgre', name: '심연의 문지기', shape: 'ogre', element: 'dark', color: '#4a3568', accent: '#d08aff',
    skill: { name: '공허 붕괴', cd: 7, target: 'all', hits: 3, coef: 0.5, buffs: [{ kind: 'atkUp', val: 0.2, dur: 4 }], effects: [{ kind: 'silence', chance: 0.25, dur: 2 }], vfx: 'void' },
  },
  goldGolem: {
    id: 'goldGolem', name: '황금 골렘', shape: 'golem', element: 'light', color: '#c8953a', accent: '#fff0a8',
    skill: { name: '성벽 내려치기', cd: 8, target: 'row', hits: 1, coef: 1.5, effects: [{ kind: 'stun', chance: 0.25, dur: 1 }], vfx: 'quake' },
  },
  brazier: {
    id: 'brazier', name: '꺼지지 않는 화로', shape: 'brazier', element: 'fire', color: '#4d3a3c', accent: '#ff7a2a',
    skill: { name: '불똥 세례', cd: 6, target: 'random', hits: 4, coef: 0.55, effects: [{ kind: 'burn', chance: 0.3, dur: 3, val: 0.08 }], vfx: 'flame' },
  },
};

export function getBoss(id: string): BossDef {
  const def = BOSSES[id];
  if (!def) throw new Error(`알 수 없는 보스: ${id}`);
  return def;
}
