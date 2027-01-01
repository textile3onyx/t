import { ELEMENT_IDS, type ElementId } from './elements';
import type { Reward } from './rewards';

/** 요괴 탑. 층마다 약점과 버릇이 다른 층지기 하나를 쓰러뜨리며 끝없이 오른다. */
export const TOWER = {
  /** 층의 스테이지 환산 난이도 = base + slope × (층 - 1) */
  base: 37,
  slope: 0.75,
  /** 열 층마다 버티고 선 탑주 */
  lordEvery: 10,
  time: 40,
  lordTime: 45,
  hp: 11,
  atk: 1.5,
  lordHp: 1.8,
  lordAtk: 1.45,
} as const;

export type TraitId = 'shell' | 'fury' | 'horde' | 'hardy';

export interface TraitDef {
  id: TraitId;
  name: string;
  /** 무엇이 다른지와, 무엇으로 뚫는지 */
  desc: string;
  tip: string;
  hp: number;
  atk: number;
  def: number;
  /** 공격 간격의 배율 */
  interval: number;
}

export const TRAITS: readonly TraitDef[] = [
  { id: 'hardy', name: '질긴 목숨', desc: '생명력이 높고 손은 느립니다.', tip: '단일 폭딜을 몰아치세요.', hp: 1.3, atk: 0.85, def: 1, interval: 1.1 },
  { id: 'fury', name: '난폭', desc: '빠르고 세게 때립니다.', tip: '금강역사의 보호막으로 버티세요.', hp: 0.85, atk: 1.25, def: 1, interval: 0.7 },
  { id: 'horde', name: '졸개 무리', desc: '졸개 넷을 거느립니다. 모두 쓰러뜨려야 합니다.', tip: '음양술사의 전체 공격이 잘 듣습니다.', hp: 0.62, atk: 0.8, def: 1, interval: 1 },
  { id: 'shell', name: '돌껍질', desc: '방어력이 두 배가 넘습니다.', tip: '방어력을 깎는 기술을 쓰세요.', hp: 0.85, atk: 1, def: 2.4, interval: 1 },
];

/** 졸개 하나의 배율. 층지기가 아니라 같은 난이도의 일반 요괴를 1로 본다. */
export const MINION = { count: 4, hp: 1.1, atk: 0.55 } as const;

/** 속성마다 탑에 사는 요괴. 탑주는 그 속성의 지역 보스다. */
export const DWELLERS: Record<ElementId, { mobs: readonly string[]; lord: string }> = {
  fire: { mobs: ['ashSlime', 'cinderImp'], lord: 'ogre' },
  water: { mobs: ['frostWolf', 'iceWraith', 'frostSlime'], lord: 'drake' },
  nature: { mobs: ['sporeling', 'bogImp', 'mossWolf'], lord: 'treant' },
  light: { mobs: ['boneguard', 'husk', 'choirWraith'], lord: 'lich' },
  dark: { mobs: ['mimic', 'mirror', 'soot', 'voidKnight'], lord: 'abyssOgre' },
};

export interface FloorPlan {
  floor: number;
  element: ElementId;
  trait: TraitDef;
  lord: boolean;
  power: number;
  time: number;
}

/** 층의 구성. 열 층마다 순서가 한 칸씩 밀려 탑주의 속성과 버릇도 매번 다르다. */
export function floorPlan(floor: number): FloorPlan {
  const n = Math.max(1, Math.floor(floor)) - 1;
  const turn = Math.floor(n / TOWER.lordEvery);
  const lord = (n + 1) % TOWER.lordEvery === 0;
  return {
    floor: n + 1,
    element: ELEMENT_IDS[(n + turn) % ELEMENT_IDS.length] ?? 'fire',
    trait: TRAITS[(n + turn) % TRAITS.length] as TraitDef,
    lord,
    power: TOWER.base + TOWER.slope * n,
    time: lord ? TOWER.lordTime : TOWER.time,
  };
}

/** 층을 처음 깼을 때 한 번만 주는 보상. 매일 할 일을 늘리지 않으려고 되풀이 보상은 두지 않는다. */
export function floorReward(floor: number): Reward {
  const ten = Math.floor((floor - 1) / TOWER.lordEvery);
  if (floor % TOWER.lordEvery === 0) return { kills: 1200, dia: 200, pickup: 2, memory: 20 + 5 * ten, haste: 5 };
  if (floor % 5 === 0) return { kills: 600, dia: 50, ticket: 3, scroll: 20 + 5 * ten };
  return { kills: 300, dia: 20, stone: 15 + 5 * ten };
}
