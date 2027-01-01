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
  weapon: { id: 'weapon', name: '무기', nouns: [n('dagger', '은장도', 0, 1), n('sword', '환도'), n('axe', '도끼'), n('spear', '장창'), n('mace', '금강방망이'), n('great', '언월도', 2), n('rune', '사인검', 3)], main: { atk: 9 } },
  helmet: { id: 'helmet', name: '탈·관모', nouns: [n('hood', '두건'), n('helm', '첨주'), n('visor', '하회탈'), n('horn', '도깨비뿔'), n('crown', '금관', 4)], main: { hp: 62 } },
  armor: { id: 'armor', name: '도포·갑주', nouns: [n('plate', '두정갑'), n('chain', '쇄자갑'), n('scale', '어린갑'), n('mantle', '용포', 3)], main: { def: 5, hp: 24 } },
  gloves: { id: 'gloves', name: '호완', nouns: [n('glove', '토시'), n('gauntlet', '철토시'), n('wrist', '비갑')], main: { atk: 5, def: 1 } },
  boots: { id: 'boots', name: '신발', nouns: [n('boots', '목화'), n('gaiter', '행전'), n('greave', '가죽신')], main: { hp: 42, def: 2 } },
  relic: { id: 'relic', name: '신물', nouns: [n('neck', '염주'), n('shrine', '복주머니'), n('seal', '마패'), n('charm', '호부')], main: { atk: 4, hp: 26, def: 1 } },
};

/** 이름을 바꾸기 전 세이브에 남은 장비 이름 */
const OLD_NOUNS: Readonly<Record<string, string>> = {
  단검: 'dagger', 장검: 'sword', 전투도끼: 'axe', 단창: 'spear', 철퇴: 'mace', 대검: 'great', 룬검: 'rune',
  투구: 'helm', 철면: 'visor', 뿔투구: 'horn', 왕관: 'crown', 흉갑: 'plate', 사슬갑옷: 'chain', 비늘갑옷: 'scale', 전투망토: 'mantle',
  장갑: 'glove', 건틀릿: 'gauntlet', 손목보호대: 'wrist', 장화: 'boots', 각반: 'gaiter', 정강이받이: 'greave', 목걸이: 'neck', 성물함: 'shrine', 인장: 'seal', 부적: 'charm',
};

/** 장비의 종류. 이름의 마지막 낱말로 찾고, 옛 이름도 알아본다. */
export function nounOf(item: { part: PartId; name: string }): NounDef | undefined {
  const last = item.name.split(' ').pop() ?? '';
  const nouns = PARTS[item.part].nouns;
  return nouns.find((x) => x.name === last) ?? nouns.find((x) => x.id === OLD_NOUNS[last]);
}

export interface GradeDef {
  name: string;
  color: string;
  deep: string;
  prefix: string;
  mult: number;
  subs: number;
}

export const GRADES: readonly GradeDef[] = [
  { name: '일반', color: '#9AA7C7', deep: '#232c48', prefix: '이 빠진', mult: 1, subs: 0 },
  { name: '고급', color: '#5fd07a', deep: '#123a26', prefix: '단단한', mult: 1.4, subs: 1 },
  { name: '희귀', color: '#4db4ff', deep: '#0f3260', prefix: '서릿발', mult: 1.95, subs: 1 },
  { name: '영웅', color: '#c07aff', deep: '#34185c', prefix: '도깨비불', mult: 2.75, subs: 2 },
  { name: '전설', color: '#FFC940', deep: '#5a3a08', prefix: '이무기', mult: 3.9, subs: 2 },
  { name: '신화', color: '#F42C56', deep: '#5a0c22', prefix: '천벌의', mult: 5.6, subs: 3 },
  { name: '고대', color: '#2CE6D8', deep: '#0a4a4c', prefix: '태초의', mult: 8.2, subs: 4 },
];

export function gradeOf(index: number): GradeDef {
  return GRADES[index] ?? (GRADES[0] as GradeDef);
}

/** 지금 세계관의 이름. 옛 세이브의 장비도 등급과 종류는 그대로 두고 이름만 새로 붙인다. */
export function titleOf(item: { part: PartId; grade: number; name: string }): string {
  const noun = nounOf(item);
  return noun ? `${gradeOf(item.grade).prefix} ${noun.name}` : item.name;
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

/** 분해 보상: 엽전과 화로 경험치 */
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

// ── 화로 ───────────────────────────────────────────────────
export const ANVIL_MAX = 15;
/** Lv.n → Lv.n+1 승급을 시작하는 데 필요한 화로 경험치 */
export const ANVIL_EXP: readonly number[] = [12, 45, 120, 260, 500, 900, 1500, 2500, 4000, 6500, 10000, 15000, 22000, 32000];
/** 묶음 단조: 한 번에 여는 보따리 수와 그것이 열리는 화로 레벨 */
export const FORGE_BATCHES: readonly { count: number; level: number }[] = [
  { count: 1, level: 1 }, { count: 5, level: 3 }, { count: 10, level: 5 }, { count: 30, level: 7 }, { count: 50, level: 9 },
];
/** 고른 개수 가운데 지금 화로 레벨로 열 수 있는 만큼 */
export const batchOf = (anvilLevel: number, want: number): number =>
  FORGE_BATCHES.reduce((best, b) => (b.level <= anvilLevel && b.count <= want ? b.count : best), 1);

/** 장비 보관함의 칸 수 */
export const STASH_MAX = 60;
/** 이 등급(전설)부터는 자동으로 정리하거나 일괄 분해에 미리 고르지 않는다 */
export const KEEP_GRADE = 4;

/** 상자 1개를 열 때의 기본 경험치 */
export const ANVIL_OPEN_EXP = 1;

const MIN = 60;
const HOUR = 3600;
/** Lv.n → Lv.n+1 승급에 걸리는 시간(초) */
export const ANVIL_TIME: readonly number[] = [
  MIN, 5 * MIN, 15 * MIN, 30 * MIN, HOUR, 2 * HOUR, 4 * HOUR, 6 * HOUR, 9 * HOUR, 13 * HOUR, 18 * HOUR, 26 * HOUR, 38 * HOUR, 54 * HOUR,
];
/** 풀무질 부적 1장이 줄이는 시간(초)과 1분을 건너뛰는 여의주 */
export const HASTE_SECONDS = 5 * MIN;
export const HASTE_DIA_PER_MIN = 2;

export function anvilUpgradeGold(level: number): number {
  return safe(Math.round(250 * powSafe(3, level - 1)));
}

export function hasteDia(secondsLeft: number): number {
  return Math.max(1, Math.ceil(secondsLeft / 60) * HASTE_DIA_PER_MIN);
}

/** 화로 레벨별 드랍 확률(%). 열은 일반·고급·희귀·영웅·전설·신화·고대 순서이고 행의 합은 100이다. */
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

/** 경험치는 다음 승급에 필요한 만큼까지만 쌓인다. 레벨은 엽전과 시간을 들여 직접 올린다. */
export function gainAnvilExp(level: number, exp: number, gain: number): number {
  if (level >= ANVIL_MAX) return 0;
  return Math.min(ANVIL_EXP[level - 1] ?? 0, exp + gain);
}
