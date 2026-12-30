import type { ModKey, Mods } from './mods';

export type RelicFamily = 'figurine' | 'ancient';

export interface RelicDef {
  id: string;
  family: RelicFamily;
  name: string;
  desc: string;
  icon: 'dragon' | 'monk' | 'tiger' | 'turtle' | 'eye' | 'crown' | 'hourglass' | 'heart' | 'bell' | 'feather';
  color: string;
  /** 1레벨 효과와 레벨당 추가 효과(1레벨 대비 비율) */
  base: Mods;
  perLevel: number;
}

/** 어처구니 1칸 + 고대의 유물 2칸을 프리셋마다 따로 장착한다. */
export const RELIC_SLOTS: readonly RelicFamily[] = ['figurine', 'ancient', 'ancient'];

export const RELICS: readonly RelicDef[] = [
  { id: 'f1', family: 'figurine', name: '지붕 끝 용', desc: '용마루에서 천둥을 물어 온다', icon: 'dragon', color: '#ff8a4a', base: { chainChance: 0.12, chainCoef: 0.5 }, perLevel: 0.08 },
  { id: 'f2', family: 'figurine', name: '삿갓 스님', desc: '먼저 맞고 나중에 웃는다', icon: 'monk', color: '#f0c96a', base: { startShield: 0.08, shieldPower: 0.06 }, perLevel: 0.1 },
  { id: 'f3', family: 'figurine', name: '외뿔 해치', desc: '거짓을 보면 받아친다', icon: 'tiger', color: '#7fd0c0', base: { counterRate: 0.05, counterDmg: 0.2 }, perLevel: 0.08 },
  { id: 'f4', family: 'figurine', name: '물 뿜는 거북', desc: '불을 끄고 숨을 고른다', icon: 'turtle', color: '#6fb4e6', base: { hpPct: 0.06, healPower: 0.12 }, perLevel: 0.1 },
  { id: 'r1', family: 'ancient', name: '눈뜬 석판', desc: '급소가 글자로 새겨진다', icon: 'eye', color: '#d58aff', base: { critRate: 0.04, critDmg: 0.12 }, perLevel: 0.08 },
  { id: 'r2', family: 'ancient', name: '녹슨 왕관', desc: '왕의 무게만큼 무겁게 벤다', icon: 'crown', color: '#ffbf5a', base: { atkPct: 0.08 }, perLevel: 0.12 },
  { id: 'r3', family: 'ancient', name: '거꾸로 흐르는 모래시계', desc: '기술이 조금 먼저 온다', icon: 'hourglass', color: '#e9d8a6', base: { cdr: 0.04, skillDmg: 0.08 }, perLevel: 0.07 },
  { id: 'r4', family: 'ancient', name: '돌이 된 심장', desc: '한 번은 다시 뛴다', icon: 'heart', color: '#ff6b7d', base: { hpPct: 0.08, dmgReduce: 0.01 }, perLevel: 0.1 },
  { id: 'r5', family: 'ancient', name: '금 간 종', desc: '거대한 것을 울린다', icon: 'bell', color: '#9ad0ff', base: { bossDmg: 0.1 }, perLevel: 0.12 },
  { id: 'r6', family: 'ancient', name: '재가 되지 않은 깃', desc: '빨리 벨수록 가볍다', icon: 'feather', color: '#ff9a6a', base: { atkSpeed: 0.04, dotDmg: 0.1 }, perLevel: 0.08 },
];

export const RELIC_MAP: ReadonlyMap<string, RelicDef> = new Map(RELICS.map((r) => [r.id, r]));
export const RELIC_MAX = 50;

/** 확률·감소율처럼 무한히 커지면 안 되는 효과의 유물 1개당 상한 */
const RELIC_CAP: Partial<Record<ModKey, number>> = {
  chainChance: 0.45, counterRate: 0.2, critRate: 0.16, cdr: 0.12, dmgReduce: 0.06, atkSpeed: 0.18, startShield: 0.4,
};

export function relicMods(id: string, level: number): Mods {
  const def = RELIC_MAP.get(id);
  if (!def || level <= 0) return {};
  const out: Mods = {};
  for (const key of Object.keys(def.base) as ModKey[]) {
    const v = (def.base[key] ?? 0) * (1 + def.perLevel * (level - 1));
    out[key] = Math.min(v, RELIC_CAP[key] ?? Infinity);
  }
  return out;
}

/** 강화 비용(고대의 기억) */
export function relicCost(level: number): number {
  return Math.ceil(5 + level * 4 + level * level * 0.6);
}
