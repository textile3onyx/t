import { bulkCost, pick, pickWeighted, powSafe, safe, shuffle, type Rng } from '../lib/math';
import type { ModKey, Mods } from './mods';
import { killGold } from './stages';

export type PartId = 'weapon' | 'helmet' | 'armor' | 'gloves' | 'boots' | 'relic';

export const PART_IDS: readonly PartId[] = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'relic'];

export interface PartDef {
  id: PartId;
  name: string;
  nouns: string[];
  /** 1스테이지·일반 등급 기준 주 능력치 */
  main: { atk?: number; hp?: number; def?: number };
}

export const PARTS: Record<PartId, PartDef> = {
  weapon: { id: 'weapon', name: '무기', nouns: ['장검', '전투도끼', '단창', '철퇴'], main: { atk: 9 } },
  helmet: { id: 'helmet', name: '투구', nouns: ['투구', '철면', '두건', '뿔투구'], main: { hp: 62 } },
  armor: { id: 'armor', name: '갑옷', nouns: ['흉갑', '사슬갑옷', '비늘갑옷'], main: { def: 5, hp: 24 } },
  gloves: { id: 'gloves', name: '장갑', nouns: ['장갑', '건틀릿', '손목보호대'], main: { atk: 5, def: 1 } },
  boots: { id: 'boots', name: '신발', nouns: ['장화', '각반', '정강이받이'], main: { hp: 42, def: 2 } },
  relic: { id: 'relic', name: '유물', nouns: ['목걸이', '성물함', '인장', '부적'], main: { atk: 4, hp: 26, def: 1 } },
};

export interface GradeDef {
  name: string;
  color: string;
  deep: string;
  prefix: string;
  mult: number;
  subs: number;
}

export const GRADES: readonly GradeDef[] = [
  { name: '일반', color: '#a9a2a6', deep: '#39343c', prefix: '낡은', mult: 1, subs: 0 },
  { name: '고급', color: '#7fbf6a', deep: '#24391f', prefix: '벼린', mult: 1.4, subs: 1 },
  { name: '희귀', color: '#5ea8e0', deep: '#17344d', prefix: '서릿발', mult: 1.95, subs: 1 },
  { name: '영웅', color: '#b583ea', deep: '#392154', prefix: '맹세의', mult: 2.75, subs: 2 },
  { name: '전설', color: '#f0b849', deep: '#573a0e', prefix: '용살의', mult: 3.9, subs: 2 },
  { name: '신화', color: '#ff5d5d', deep: '#5c1520', prefix: '신벌의', mult: 5.6, subs: 3 },
  { name: '고대', color: '#5fe0c8', deep: '#0f4a45', prefix: '태초의', mult: 8.2, subs: 4 },
];

export function gradeOf(index: number): GradeDef {
  return GRADES[index] ?? (GRADES[0] as GradeDef);
}

export interface SubOption {
  key: ModKey;
  value: number;
}

export interface Equip {
  id: string;
  part: PartId;
  grade: number;
  level: number;
  name: string;
  atk: number;
  hp: number;
  def: number;
  subs: SubOption[];
}

/** 부 옵션 후보와 영웅 등급 기준 최댓값 */
const SUB_POOL: { key: ModKey; max: number }[] = [
  { key: 'atkPct', max: 0.06 },
  { key: 'hpPct', max: 0.07 },
  { key: 'defPct', max: 0.08 },
  { key: 'critRate', max: 0.03 },
  { key: 'critDmg', max: 0.1 },
  { key: 'basicDmg', max: 0.08 },
  { key: 'skillDmg', max: 0.08 },
  { key: 'counterRate', max: 0.03 },
  { key: 'counterDmg', max: 0.15 },
  { key: 'dotDmg', max: 0.12 },
  { key: 'bossDmg', max: 0.08 },
  { key: 'lifesteal', max: 0.012 },
  { key: 'atkSpeed', max: 0.035 },
  { key: 'shieldPower', max: 0.1 },
];

/** 장비 주 능력치의 스테이지당 성장률 */
export const EQUIP_GROWTH = 1.062;

let serial = 0;

export function rollEquip(grade: number, stage: number, rng: Rng = Math.random, part: PartId = pick(PART_IDS, rng)): Equip {
  const def = PARTS[part];
  const g = gradeOf(grade);
  const scale = g.mult * powSafe(EQUIP_GROWTH, Math.max(0, stage - 1)) * (0.92 + rng() * 0.16);
  const subs = shuffle(SUB_POOL, rng)
    .slice(0, g.subs + (part === 'relic' && grade > 0 ? 1 : 0))
    .map((s) => ({ key: s.key, value: Math.round(s.max * (0.55 + 0.15 * grade) * (0.6 + rng() * 0.4) * 10000) / 10000 }));
  serial += 1;
  return {
    id: `${Date.now().toString(36)}-${serial.toString(36)}-${Math.floor(rng() * 1e6).toString(36)}`,
    part,
    grade,
    level: Math.max(1, Math.floor(stage)),
    name: `${g.prefix} ${pick(def.nouns, rng)}`,
    atk: safe(Math.round((def.main.atk ?? 0) * scale)),
    hp: safe(Math.round((def.main.hp ?? 0) * scale)),
    def: safe(Math.round((def.main.def ?? 0) * scale)),
    subs,
  };
}

export function subMods(item: Equip | undefined | null): Mods {
  const out: Mods = {};
  for (const s of item?.subs ?? []) out[s.key] = (out[s.key] ?? 0) + s.value;
  return out;
}

/** 분해 보상: 골드와 모루 경험치 */
export function dismantleValue(item: Equip): { gold: number; exp: number } {
  return { gold: safe(Math.ceil(killGold(item.level) * (2 + item.grade * 2.5))), exp: 1 + item.grade };
}

// ── 강화: 레벨은 장비가 아니라 (출격 슬롯, 부위)에 쌓인다 ────────────────
export const ENHANCE_BONUS = 0.05;
export const ENHANCE_CAP = 999;
const ENHANCE_STONE = { base: 3, r: 1.07 };
const ENHANCE_GOLD = { base: 150, r: 1.13 };

export function enhanceCost(level: number, count = 1): { stone: number; gold: number } {
  return {
    stone: bulkCost(ENHANCE_STONE.base, ENHANCE_STONE.r, level, count),
    gold: bulkCost(ENHANCE_GOLD.base, ENHANCE_GOLD.r, level, count),
  };
}

export function enhanceMult(level: number): number {
  return 1 + ENHANCE_BONUS * level;
}

// ── 모루 ───────────────────────────────────────────────────
export const ANVIL_MAX = 15;
/** Lv.n → Lv.n+1에 필요한 모루 경험치 */
export const ANVIL_EXP: readonly number[] = [15, 45, 100, 180, 320, 560, 950, 1600, 2600, 4200, 6600, 10000, 15000, 22000];
/** 상자 1개를 열 때의 기본 경험치 */
export const ANVIL_OPEN_EXP = 1;

/** 모루 레벨별 드랍 확률(%). 열은 일반·고급·희귀·영웅·전설·신화·고대 순서이고 행의 합은 100이다. */
export const ANVIL_TABLE: readonly (readonly number[])[] = [
  [80, 20, 0, 0, 0, 0, 0],
  [68, 29, 3, 0, 0, 0, 0],
  [56, 36, 8, 0, 0, 0, 0],
  [45, 40, 14, 1, 0, 0, 0],
  [35, 41, 21, 3, 0, 0, 0],
  [26, 40, 28, 6, 0, 0, 0],
  [18, 37, 34, 10.5, 0.5, 0, 0],
  [11, 32, 39, 16.5, 1.5, 0, 0],
  [6, 26, 42, 23, 3, 0, 0],
  [3, 19, 42, 30, 5.9, 0.1, 0],
  [0, 13, 39, 37, 10.5, 0.5, 0],
  [0, 8, 33, 42, 15.8, 1.2, 0],
  [0, 4, 26, 44, 23, 2.95, 0.05],
  [0, 0, 20, 43, 31, 5.7, 0.3],
  [0, 0, 12, 40, 38, 9, 1],
];

export function anvilRow(level: number): readonly number[] {
  return ANVIL_TABLE[Math.min(ANVIL_MAX, Math.max(1, level)) - 1] ?? (ANVIL_TABLE[0] as readonly number[]);
}

export function rollGrade(anvilLevel: number, rng: Rng = Math.random): number {
  return pickWeighted(anvilRow(anvilLevel), rng);
}

export function gainAnvilExp(level: number, exp: number, gain: number): { level: number; exp: number } {
  let lv = level;
  let e = exp + gain;
  while (lv < ANVIL_MAX) {
    const need = ANVIL_EXP[lv - 1] ?? Infinity;
    if (e < need) break;
    e -= need;
    lv += 1;
  }
  return { level: lv, exp: lv >= ANVIL_MAX ? 0 : e };
}
