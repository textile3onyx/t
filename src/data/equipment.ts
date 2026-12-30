import { bulkCost, pick, pickWeighted, powSafe, safe, shuffle, type Rng } from '../lib/math';
import type { ModKey, Mods } from './mods';
import { killGold } from './stages';

export type PartId = 'weapon' | 'helmet' | 'armor' | 'gloves' | 'boots' | 'relic';

export const PART_IDS: readonly PartId[] = ['weapon', 'helmet', 'armor', 'gloves', 'boots', 'relic'];

/** 장비의 종류. 이름 뒤에 붙고 외형을 정한다. min·max는 그 종류가 나오는 등급 범위 */
export interface NounDef {
  id: string;
  name: string;
  min?: number;
  max?: number;
}

const n = (id: string, name: string, min?: number, max?: number): NounDef => ({ id, name, min, max });

export interface PartDef {
  id: PartId;
  name: string;
  nouns: NounDef[];
  /** 1스테이지·일반 등급 기준 주 능력치 */
  main: { atk?: number; hp?: number; def?: number };
}

export const PARTS: Record<PartId, PartDef> = {
  weapon: { id: 'weapon', name: '무기', nouns: [n('dagger', '단검', 0, 1), n('sword', '장검'), n('axe', '전투도끼'), n('spear', '단창'), n('mace', '철퇴'), n('great', '대검', 2), n('rune', '룬검', 3)], main: { atk: 9 } },
  helmet: { id: 'helmet', name: '투구', nouns: [n('hood', '두건'), n('helm', '투구'), n('visor', '철면'), n('horn', '뿔투구'), n('crown', '왕관', 4)], main: { hp: 62 } },
  armor: { id: 'armor', name: '갑옷', nouns: [n('plate', '흉갑'), n('chain', '사슬갑옷'), n('scale', '비늘갑옷'), n('mantle', '전투망토', 3)], main: { def: 5, hp: 24 } },
  gloves: { id: 'gloves', name: '장갑', nouns: [n('glove', '장갑'), n('gauntlet', '건틀릿'), n('wrist', '손목보호대')], main: { atk: 5, def: 1 } },
  boots: { id: 'boots', name: '신발', nouns: [n('boots', '장화'), n('gaiter', '각반'), n('greave', '정강이받이')], main: { hp: 42, def: 2 } },
  relic: { id: 'relic', name: '유물', nouns: [n('neck', '목걸이'), n('shrine', '성물함'), n('seal', '인장'), n('charm', '부적')], main: { atk: 4, hp: 26, def: 1 } },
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
export const EQUIP_GROWTH = 1.085;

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
    name: `${g.prefix} ${pick(def.nouns.filter((x) => grade >= (x.min ?? 0) && grade <= (x.max ?? GRADES.length - 1)), rng).name}`,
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
/** Lv.n → Lv.n+1 승급을 시작하는 데 필요한 모루 경험치 */
export const ANVIL_EXP: readonly number[] = [12, 45, 120, 260, 500, 900, 1500, 2500, 4000, 6500, 10000, 15000, 22000, 32000];
/** 상자 1개를 열 때의 기본 경험치 */
export const ANVIL_OPEN_EXP = 1;

const MIN = 60;
const HOUR = 3600;
/** Lv.n → Lv.n+1 승급에 걸리는 시간(초) */
export const ANVIL_TIME: readonly number[] = [
  MIN, 5 * MIN, 15 * MIN, 30 * MIN, HOUR, 2 * HOUR, 4 * HOUR, 6 * HOUR, 9 * HOUR, 13 * HOUR, 18 * HOUR, 26 * HOUR, 38 * HOUR, 54 * HOUR,
];
/** 가속권 1장이 줄이는 시간(초)과 1분을 건너뛰는 레드 다이아 */
export const HASTE_SECONDS = 5 * MIN;
export const HASTE_DIA_PER_MIN = 2;

export function anvilUpgradeGold(level: number): number {
  return safe(Math.round(250 * powSafe(3, level - 1)));
}

export function hasteDia(secondsLeft: number): number {
  return Math.max(1, Math.ceil(secondsLeft / 60) * HASTE_DIA_PER_MIN);
}

/** 모루 레벨별 드랍 확률(%). 열은 일반·고급·희귀·영웅·전설·신화·고대 순서이고 행의 합은 100이다. */
export const ANVIL_TABLE: readonly (readonly number[])[] = [
  [88, 12, 0, 0, 0, 0, 0],
  [80, 19.2, 0.8, 0, 0, 0, 0],
  [71, 27, 2, 0, 0, 0, 0],
  [61, 34, 4.9, 0.1, 0, 0, 0],
  [51, 39, 9.6, 0.4, 0, 0, 0],
  [42, 42, 15, 0.98, 0.02, 0, 0],
  [34, 43, 21, 1.93, 0.07, 0, 0],
  [27, 42.5, 27, 3.3, 0.2, 0, 0],
  [20, 41, 33, 5.5, 0.48, 0.02, 0],
  [14, 38, 38.5, 8.5, 0.95, 0.05, 0],
  [9, 34, 43, 12.2, 1.7, 0.1, 0],
  [5, 29, 46, 17, 2.8, 0.2, 0],
  [2, 23, 48, 22, 4.55, 0.44, 0.01],
  [0, 17, 48, 27.2, 7, 0.77, 0.03],
  [0, 11, 46, 32, 9.7, 1.2, 0.1],
];

export function anvilRow(level: number): readonly number[] {
  return ANVIL_TABLE[Math.min(ANVIL_MAX, Math.max(1, level)) - 1] ?? (ANVIL_TABLE[0] as readonly number[]);
}

export function rollGrade(anvilLevel: number, rng: Rng = Math.random): number {
  return pickWeighted(anvilRow(anvilLevel), rng);
}

/** 경험치는 다음 승급에 필요한 만큼까지만 쌓인다. 레벨은 골드와 시간을 들여 직접 올린다. */
export function gainAnvilExp(level: number, exp: number, gain: number): number {
  if (level >= ANVIL_MAX) return 0;
  return Math.min(ANVIL_EXP[level - 1] ?? 0, exp + gain);
}
