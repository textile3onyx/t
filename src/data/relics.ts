import type { DungeonId } from '../store/types';
import type { ModKey, Mods } from './mods';

export type RelicFamily = 'figurine' | 'ancient';
export type RelicGrade = 'R' | 'SR' | 'SSR' | 'UR';
export const FAMILY_NAME: Record<RelicFamily, string> = { figurine: '어처구니', ancient: '고대의 유물' };

export interface RelicDef {
  id: string;
  grade: RelicGrade;
  /** 지붕을 지키는 어처구니인지, 폐허에서 나온 유물인지. 장착 칸은 가리지 않는다. */
  family: RelicFamily;
  name: string;
  desc: string;
  icon:
    | 'dragon' | 'monk' | 'tiger' | 'turtle' | 'eye' | 'crown' | 'hourglass' | 'heart' | 'bell' | 'feather'
    | 'pot' | 'flint' | 'whistle' | 'chalice' | 'phoenix' | 'sun' | 'wick';
  color: string;
  /** 1레벨 효과와 레벨당 추가 효과(1레벨 대비 비율) */
  base: Mods;
  perLevel: number;
}

/** 프리셋마다 유물 세 개를 장착한다. 효과는 파티 전체에 걸린다. */
export const RELIC_SLOTS = 3;

export const RELICS: readonly RelicDef[] = [
  { id: 'r2', grade: 'R', family: 'ancient', name: '녹슨 왕관', desc: '왕의 무게만큼 무겁게 벤다', icon: 'crown', color: '#ffbf5a', base: { atkPct: 0.05 }, perLevel: 0.12 },
  { id: 'r4', grade: 'R', family: 'ancient', name: '돌이 된 심장', desc: '한 번은 다시 뛴다', icon: 'heart', color: '#ff6b7d', base: { hpPct: 0.06, dmgReduce: 0.006 }, perLevel: 0.1 },
  { id: 'n1', grade: 'R', family: 'ancient', name: '이 빠진 솥뚜껑', desc: '방패보다 먼저 만들어진 방패', icon: 'pot', color: '#b9bfca', base: { defPct: 0.08 }, perLevel: 0.12 },
  { id: 'n2', grade: 'R', family: 'ancient', name: '젖은 부싯돌', desc: '마르기만 하면 꺼지지 않는다', icon: 'flint', color: '#ff9a4a', base: { dotDmg: 0.1, skillBurn: 0.05 }, perLevel: 0.09 },
  { id: 'f4', grade: 'R', family: 'figurine', name: '물 뿜는 거북', desc: '불을 끄고 숨을 고른다', icon: 'turtle', color: '#6fb4e6', base: { hpPct: 0.04, healPower: 0.1 }, perLevel: 0.1 },
  { id: 'f2', grade: 'R', family: 'figurine', name: '삿갓 스님', desc: '먼저 맞고 나중에 웃는다', icon: 'monk', color: '#f0c96a', base: { startShield: 0.06, shieldPower: 0.05 }, perLevel: 0.1 },
  { id: 'r1', grade: 'SR', family: 'ancient', name: '눈뜬 석판', desc: '급소가 글자로 새겨진다', icon: 'eye', color: '#d58aff', base: { critRate: 0.04, critDmg: 0.12 }, perLevel: 0.08 },
  { id: 'r5', grade: 'SR', family: 'ancient', name: '금 간 종', desc: '거대한 것을 울린다', icon: 'bell', color: '#9ad0ff', base: { bossDmg: 0.12 }, perLevel: 0.12 },
  { id: 'r6', grade: 'SR', family: 'ancient', name: '재가 되지 않은 깃', desc: '빨리 벨수록 가볍다', icon: 'feather', color: '#ff9a6a', base: { atkSpeed: 0.05, dotDmg: 0.12 }, perLevel: 0.08 },
  { id: 'f3', grade: 'SR', family: 'figurine', name: '외뿔 해치', desc: '거짓을 보면 받아친다', icon: 'tiger', color: '#7fd0c0', base: { counterRate: 0.05, counterDmg: 0.22 }, perLevel: 0.08 },
  { id: 'n3', grade: 'SR', family: 'ancient', name: '갈라진 뿔피리', desc: '두 번째 숨에 칼이 한 번 더 나간다', icon: 'whistle', color: '#d9c79a', base: { basicDmg: 0.12, extraHit: 0.04 }, perLevel: 0.08 },
  { id: 'f1', grade: 'SSR', family: 'figurine', name: '지붕 끝 용', desc: '용마루에서 천둥을 물어 온다', icon: 'dragon', color: '#ff8a4a', base: { chainChance: 0.14, chainCoef: 0.6 }, perLevel: 0.08 },
  { id: 'r3', grade: 'SSR', family: 'ancient', name: '거꾸로 흐르는 모래시계', desc: '기술이 조금 먼저 온다', icon: 'hourglass', color: '#e9d8a6', base: { cdr: 0.06, skillDmg: 0.12 }, perLevel: 0.07 },
  { id: 'n4', grade: 'SSR', family: 'ancient', name: '넘치지 않는 잔', desc: '마신 만큼 다시 찬다', icon: 'chalice', color: '#ff5a78', base: { lifesteal: 0.02, atkPct: 0.08 }, perLevel: 0.08 },
  { id: 'f5', grade: 'SSR', family: 'figurine', name: '재 속의 봉황', desc: '쓰러진 이를 한 번 일으킨다', icon: 'phoenix', color: '#ffb347', base: { revive: 1, hpPct: 0.08 }, perLevel: 0.1 },
  { id: 'f6', grade: 'UR', family: 'figurine', name: '해를 문 삼족오', desc: '다섯 번째 턴마다 정오가 온다', icon: 'sun', color: '#ffe27a', base: { judgment: 0.9, atkPct: 0.12 }, perLevel: 0.09 },
  { id: 'n5', grade: 'UR', family: 'ancient', name: '꺼진 왕의 심지', desc: '마지막까지 타는 것은 언제나 심지다', icon: 'wick', color: '#ff4d5e', base: { shieldAtk: 0.12, atkPct: 0.12, bossDmg: 0.12 }, perLevel: 0.09 },
];

export const RELIC_MAP: ReadonlyMap<string, RelicDef> = new Map(RELICS.map((r) => [r.id, r]));
export const RELIC_MAX = 50;

/** 확률·감소율처럼 무한히 커지면 안 되는 효과의 유물 1개당 상한 */
const RELIC_CAP: Partial<Record<ModKey, number>> = {
  chainChance: 0.45, counterRate: 0.2, critRate: 0.16, cdr: 0.12, dmgReduce: 0.06, atkSpeed: 0.18, startShield: 0.4,
  lifesteal: 0.08, extraHit: 0.2, revive: 1,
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

/** 이미 가진 유물이 트로피로 또 나오면 대신 받는 고대의 기억 */
export const RELIC_OVERFLOW: Record<RelicGrade, number> = { R: 8, SR: 15, SSR: 40, UR: 120 };

// ── 트로피 ─────────────────────────────────────────────────
/** 유물은 뽑지 않는다. 챕터 보스 최초 토벌과 던전 단계 최초 클리어에 하나씩 걸려 있다. */
export type TrophySource = { kind: 'chapter'; chapter: number } | { kind: 'dungeon'; dungeon: DungeonId; level: number };

const chapter = (n: number): TrophySource => ({ kind: 'chapter', chapter: n });
const floor = (dungeon: DungeonId, level: number): TrophySource => ({ kind: 'dungeon', dungeon, level });

export const TROPHIES: Readonly<Record<string, TrophySource>> = {
  r2: chapter(1), r4: chapter(2), f2: chapter(3), r1: chapter(4), n3: chapter(5), f1: chapter(7), f6: chapter(10),
  n1: floor('golem', 3), r5: floor('golem', 8), r3: floor('golem', 15),
  n2: floor('brazier', 3), r6: floor('brazier', 8), f5: floor('brazier', 15), n5: floor('brazier', 25),
  f4: floor('ruins', 3), f3: floor('ruins', 8), n4: floor('ruins', 15),
};

/** 어디서 얻는지. `던전 이름`은 화면이 넣는다. */
export const trophySource = (id: string, dungeonName: (d: DungeonId) => string): string => {
  const t = TROPHIES[id];
  if (!t) return '';
  return t.kind === 'chapter' ? `${t.chapter}-10 보스 최초 토벌` : `${dungeonName(t.dungeon)} ${t.level}단계 최초 클리어`;
};

/** 이 챕터의 보스에게 걸린 트로피 */
export const chapterTrophy = (n: number): string | undefined =>
  Object.keys(TROPHIES).find((id) => { const t = TROPHIES[id]; return t?.kind === 'chapter' && t.chapter === n; });

/** 던전 최고 기록이 from에서 to로 오를 때 얻는 트로피. 단계를 건너뛰어 깨도 빠뜨리지 않는다. */
export const dungeonTrophies = (dungeon: DungeonId, from: number, to: number): string[] =>
  Object.keys(TROPHIES).filter((id) => { const t = TROPHIES[id]; return t?.kind === 'dungeon' && t.dungeon === dungeon && t.level > from && t.level <= to; });

/** 다음에 노릴 던전 트로피 */
export const nextDungeonTrophy = (dungeon: DungeonId, best: number): { id: string; level: number } | undefined =>
  Object.entries(TROPHIES).flatMap(([id, t]) => (t.kind === 'dungeon' && t.dungeon === dungeon && t.level > best ? [{ id, level: t.level }] : []))
    .sort((a, b) => a.level - b.level)[0];
