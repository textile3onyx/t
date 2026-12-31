import type { ElementId } from './elements';
import type { SkillDef } from './heroes';

/** 요괴의 생김새. 매트릭스는 render/yokaiParts.ts에 있다 */
export type MonsterShape =
  | 'oneeye' | 'skullgat' | 'firefox' | 'imp' | 'crow' | 'wraith' | 'shroom' | 'husk' | 'jar' | 'mirror'
  | 'duoksini' | 'gatekeeper' | 'imugi' | 'tree' | 'monk' | 'totem' | 'brazier';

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
  ashSlime: { id: 'ashSlime', name: '외눈 잡귀', shape: 'oneeye', element: 'fire', color: '#8a4a42', accent: '#ff8a3a', atk: 0.9, hp: 1.1, def: 0.8, interval: 1.7, col: 2 },
  cinderImp: { id: 'cinderImp', name: '불티 야차', shape: 'imp', element: 'fire', color: '#d8442a', accent: '#ffb45a', atk: 1.2, hp: 0.75, def: 0.7, interval: 1.5, col: 0 },
  soot: { id: 'soot', name: '그을음 까막귀', shape: 'crow', element: 'dark', color: '#3c3a5c', accent: '#ff7ad0', atk: 1.05, hp: 0.8, def: 0.7, interval: 1.2, col: 1 },
  frostWolf: { id: 'frostWolf', name: '서리 여우', shape: 'firefox', element: 'water', color: '#7fb8dc', accent: '#2CE6D8', atk: 1.15, hp: 1.0, def: 0.9, interval: 1.3, col: 2 },
  iceWraith: { id: 'iceWraith', name: '얼음 나루 물귀신', shape: 'wraith', element: 'water', color: '#5f9ccc', accent: '#b8f0ff', atk: 1.15, hp: 0.85, def: 0.7, interval: 1.6, col: 0 },
  frostSlime: { id: 'frostSlime', name: '고드름 외눈귀', shape: 'oneeye', element: 'water', color: '#4a8cc0', accent: '#6ff0ff', atk: 0.9, hp: 1.15, def: 0.9, interval: 1.7, col: 1 },
  sporeling: { id: 'sporeling', name: '독버섯 동자귀', shape: 'shroom', element: 'nature', color: '#d0453c', accent: '#f6e4c0', atk: 0.95, hp: 1.15, def: 0.95, interval: 1.6, col: 2 },
  bogImp: { id: 'bogImp', name: '늪 야차', shape: 'imp', element: 'nature', color: '#5a9a3c', accent: '#e0f07a', atk: 1.15, hp: 0.85, def: 0.7, interval: 1.4, col: 0 },
  mossWolf: { id: 'mossWolf', name: '이끼 여우', shape: 'firefox', element: 'nature', color: '#6f8a3c', accent: '#a8f05a', atk: 1.1, hp: 1.05, def: 0.9, interval: 1.35, col: 1 },
  boneguard: { id: 'boneguard', name: '갓 쓴 해골 졸병', shape: 'skullgat', element: 'light', color: '#5a5a7c', accent: '#ffd24c', atk: 1.05, hp: 1.1, def: 1.1, interval: 1.5, col: 2 },
  husk: { id: 'husk', name: '빈 두정갑', shape: 'husk', element: 'light', color: '#8f8494', accent: '#ffe08a', atk: 1.05, hp: 1.25, def: 1.3, interval: 1.8, col: 1 },
  choirWraith: { id: 'choirWraith', name: '곡하는 원혼', shape: 'wraith', element: 'light', color: '#e8dcb8', accent: '#ffe9b0', atk: 1.2, hp: 0.85, def: 0.7, interval: 1.6, col: 0 },
  abyssBat: { id: 'abyssBat', name: '황천 까막귀', shape: 'crow', element: 'dark', color: '#4a2a7c', accent: '#ff5ac8', atk: 1.2, hp: 0.85, def: 0.8, interval: 1.15, col: 1 },
  voidKnight: { id: 'voidKnight', name: '저승 갑주귀', shape: 'husk', element: 'dark', color: '#5c4490', accent: '#d09aff', atk: 1.1, hp: 1.3, def: 1.3, interval: 1.7, col: 2 },
  gloom: { id: 'gloom', name: '어둑시니', shape: 'wraith', element: 'dark', color: '#6a48a8', accent: '#e4c0ff', atk: 1.25, hp: 0.85, def: 0.7, interval: 1.6, col: 0 },
  mimic: { id: 'mimic', name: '항아리 도깨비', shape: 'jar', element: 'dark', color: '#a0582c', accent: '#ffc940', atk: 1.3, hp: 1.4, def: 1.1, interval: 1.4, col: 2 },
  mirror: { id: 'mirror', name: '업경귀', shape: 'mirror', element: 'dark', color: '#4a3c74', accent: '#a9d8ff', atk: 1.35, hp: 1.3, def: 1, interval: 1.3, col: 1 },
};

export function getMonster(id: string): MonsterDef {
  const def = MONSTERS[id];
  if (!def) throw new Error(`알 수 없는 요괴: ${id}`);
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
    id: 'ogre', name: '불 먹는 두억시니', shape: 'duoksini', element: 'fire', color: '#b8503c', accent: '#ff9a3a',
    skill: { name: '땅거죽 뒤집기', cd: 7, target: 'all', hits: 1, coef: 1.3, effects: [{ kind: 'stun', chance: 0.2, dur: 1 }], vfx: 'quake' },
  },
  drake: {
    id: 'drake', name: '얼음 나루 이무기', shape: 'imugi', element: 'water', color: '#3a86b8', accent: '#c8f4ff',
    skill: { name: '서리 숨결', cd: 7, target: 'all', hits: 2, coef: 0.7, effects: [{ kind: 'defDown', chance: 0.4, dur: 4, val: 0.2 }], vfx: 'ice' },
  },
  treant: {
    id: 'treant', name: '썩은 당산나무', shape: 'tree', element: 'nature', color: '#7a5634', accent: '#b4e04a',
    skill: { name: '독뿌리', cd: 8, target: 'all', hits: 1, coef: 0.9, effects: [{ kind: 'bleed', chance: 0.6, dur: 4, val: 0.12 }], buffs: [{ kind: 'defUp', val: 0.2, dur: 5 }], vfx: 'root' },
  },
  lich: {
    id: 'lich', name: '파계승 해골 대사', shape: 'monk', element: 'light', color: '#6a5a48', accent: '#ffd24c',
    skill: { name: '거꾸로 읊는 염불', cd: 8, target: 'all', hits: 1, coef: 1.1, shield: 0.06, effects: [{ kind: 'silence', chance: 0.4, dur: 2 }], vfx: 'beam' },
  },
  abyssOgre: {
    id: 'abyssOgre', name: '황천문 두억시니', shape: 'gatekeeper', element: 'dark', color: '#6a4aa8', accent: '#d08aff',
    skill: { name: '저승길 무너뜨리기', cd: 7, target: 'all', hits: 3, coef: 0.5, buffs: [{ kind: 'atkUp', val: 0.2, dur: 4 }], effects: [{ kind: 'silence', chance: 0.25, dur: 2 }], vfx: 'void' },
  },
  goldGolem: {
    id: 'goldGolem', name: '황금 장승', shape: 'totem', element: 'light', color: '#e0a52e', accent: '#ff5722',
    skill: { name: '돌담 내려치기', cd: 8, target: 'row', hits: 1, coef: 1.5, effects: [{ kind: 'stun', chance: 0.25, dur: 1 }], vfx: 'quake' },
  },
  brazier: {
    id: 'brazier', name: '꺼지지 않는 불가마', shape: 'brazier', element: 'fire', color: '#5a4a68', accent: '#ff5722',
    skill: { name: '불똥 세례', cd: 6, target: 'random', hits: 4, coef: 0.55, effects: [{ kind: 'burn', chance: 0.3, dur: 3, val: 0.08 }], vfx: 'flame' },
  },
};

export function getBoss(id: string): BossDef {
  const def = BOSSES[id];
  if (!def) throw new Error(`알 수 없는 보스: ${id}`);
  return def;
}
