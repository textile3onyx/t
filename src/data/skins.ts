import { nounOf, PARTS, type Equip, type NounDef, type PartId } from './equipment';
import type { BackGear, HeadPart, HeroLook, MaskPart, WeaponKind } from './heroes';
import type { Mods } from './mods';

/**
 * 장비 외형. 무기·투구·갑옷은 종류(noun)와 등급이 그대로 주인공의 모습이 된다.
 * 외형 id는 `부위:종류:등급`이고, 한 번이라도 얻은 외형은 도감에 남아 형상변환에 쓸 수 있다.
 */
export type SkinPart = 'weapon' | 'helmet' | 'armor';
export const SKIN_PARTS: readonly SkinPart[] = ['weapon', 'helmet', 'armor'];
export const SKIN_PART_NAME: Record<SkinPart, string> = { weapon: '무기', helmet: '탈·관모', armor: '도포·갑주' };

export type Worn = Record<SkinPart, string | null>;
export const NO_WORN: Worn = { weapon: null, helmet: null, armor: null };

const GRADE_COUNT = 7;

export function isSkinPart(part: PartId): part is SkinPart {
  return part === 'weapon' || part === 'helmet' || part === 'armor';
}

export function skinId(part: SkinPart, noun: string, grade: number): string {
  return `${part}:${noun}:${grade}`;
}

export function skinsOfNoun(part: SkinPart, noun: NounDef): string[] {
  const ids: string[] = [];
  for (let g = noun.min ?? 0; g <= (noun.max ?? GRADE_COUNT - 1); g += 1) ids.push(skinId(part, noun.id, g));
  return ids;
}

export const ALL_SKINS: readonly string[] = SKIN_PARTS.flatMap((part) => PARTS[part].nouns.flatMap((noun) => skinsOfNoun(part, noun)));
const VALID = new Set(ALL_SKINS);

export function isSkin(id: unknown): id is string {
  return typeof id === 'string' && VALID.has(id);
}

export interface SkinRef {
  part: SkinPart;
  noun: NounDef;
  grade: number;
}

export function parseSkin(id: string | null | undefined): SkinRef | null {
  if (!id || !VALID.has(id)) return null;
  const [part, nounId, grade] = id.split(':') as [SkinPart, string, string];
  const noun = PARTS[part].nouns.find((x) => x.id === nounId);
  return noun ? { part, noun, grade: Number(grade) } : null;
}

/** 장비가 보여 줄 외형. 종류는 이름의 마지막 낱말로 찾는다(옛 세이브의 장비도 그대로 읽힌다). */
export function skinOf(item: Equip | null | undefined): string | null {
  if (!item || !isSkinPart(item.part)) return null;
  const noun = nounOf(item) ?? PARTS[item.part].nouns[1];
  const id = noun ? skinId(item.part, noun.id, item.grade) : null;
  return id && VALID.has(id) ? id : null;
}

// ── 도감 보유 효과 ─────────────────────────────────────────
/** 외형 하나가 주는 영구 능력치. 무기는 공격력, 투구·갑옷은 방어력 */
const SKIN_BONUS = [0.001, 0.0015, 0.0025, 0.004, 0.007, 0.012, 0.02] as const;

export function skinBonus(id: string): Mods {
  const ref = parseSkin(id);
  if (!ref) return {};
  const v = SKIN_BONUS[ref.grade] ?? 0;
  return ref.part === 'weapon' ? { atkPct: v } : { defPct: v };
}

/** 수집률이 닿으면 붙는 추가 보너스 */
export const SKIN_MILESTONES: readonly { rate: number; mods: Mods }[] = [
  { rate: 0.1, mods: { atkPct: 0.01, defPct: 0.01 } },
  { rate: 0.25, mods: { atkPct: 0.02, defPct: 0.02 } },
  { rate: 0.5, mods: { atkPct: 0.04, defPct: 0.04 } },
  { rate: 0.75, mods: { atkPct: 0.06, defPct: 0.06 } },
  { rate: 1, mods: { atkPct: 0.1, defPct: 0.1 } },
];

export function skinRate(owned: readonly string[]): number {
  return ALL_SKINS.length > 0 ? owned.length / ALL_SKINS.length : 0;
}

export function skinMods(owned: readonly string[]): Mods {
  let atkPct = 0;
  let defPct = 0;
  for (const id of owned) {
    const m = skinBonus(id);
    atkPct += m.atkPct ?? 0;
    defPct += m.defPct ?? 0;
  }
  const rate = skinRate(owned);
  for (const step of SKIN_MILESTONES) {
    if (rate + 1e-9 < step.rate) break;
    atkPct += step.mods.atkPct ?? 0;
    defPct += step.mods.defPct ?? 0;
  }
  return { atkPct, defPct };
}

// ── 외형 → 그림 ────────────────────────────────────────────
/** 종류마다 [낮은 등급, 영웅 등급부터]의 생김새 */
const WEAPON_SHAPE: Record<string, readonly [WeaponKind, WeaponKind]> = {
  dagger: ['dagger', 'dagger'], sword: ['hwando', 'hwando'], axe: ['axe', 'bigaxe'], spear: ['spear', 'trident'], mace: ['club', 'greatclub'],
  great: ['wolgeom', 'wolgeom'], rune: ['sainsword', 'sainsword'],
};
const HEAD_SHAPE: Record<string, readonly [{ head: HeadPart; mask?: MaskPart }, { head: HeadPart; mask?: MaskPart }]> = {
  hood: [{ head: 'dugeon' }, { head: 'jeonrip' }],
  helm: [{ head: 'helm' }, { head: 'haetae' }],
  visor: [{ head: 'sangtu', mask: 'hahoe' }, { head: 'wild', mask: 'hahoe' }],
  horn: [{ head: 'horn2' }, { head: 'horn3' }],
  crown: [{ head: 'crown' }, { head: 'crown' }],
};

/** 등급별 날의 색·수술·새는 빛 */
const WEAPON_FINISH: readonly { blade: string; tassel: string; glow?: string }[] = [
  { blade: '#8d93a6', tassel: '#6b4a34' },
  { blade: '#b8d8b4', tassel: '#2f8a4a' },
  { blade: '#8fd0ff', tassel: '#1f6ec8' },
  { blade: '#d0a4ff', tassel: '#7a3ad8', glow: '#B537F2' },
  { blade: '#FFD24C', tassel: '#D93829', glow: '#FFC940' },
  { blade: '#ff8a7a', tassel: '#F42C56', glow: '#FF5722' },
  { blade: '#b4fff4', tassel: '#2CE6D8', glow: '#2CE6D8' },
];

const HEAD_FINISH: readonly { hat: string; trim: string }[] = [
  { hat: '#5a6078', trim: '#8a6a4a' },
  { hat: '#3f7a4e', trim: '#d8c48a' },
  { hat: '#2f6aa8', trim: '#e8f4ff' },
  { hat: '#6a3fb0', trim: '#FFD24C' },
  { hat: '#e0a83a', trim: '#D93829' },
  { hat: '#c0283a', trim: '#FFC940' },
  { hat: '#2fb8ac', trim: '#FFF1A8' },
];

const ARMOR_FINISH: readonly { cloth: string; trim: string; plate: string; metal: string; back?: BackGear; backColor?: string }[] = [
  { cloth: '#3f465e', trim: '#8a6a4a', plate: '#7a8096', metal: '#b89a5a' },
  { cloth: '#25583c', trim: '#d8c48a', plate: '#6fae7a', metal: '#d8c48a' },
  { cloth: '#1f4a86', trim: '#e8f4ff', plate: '#6fb4e8', metal: '#dfe8f4' },
  { cloth: '#45258a', trim: '#e0a8ff', plate: '#a070e0', metal: '#FFD24C', back: 'cape', backColor: '#6a2fc0' },
  { cloth: '#8c1d14', trim: '#FFD24C', plate: '#e8b040', metal: '#FFD24C', back: 'cape', backColor: '#D93829' },
  { cloth: '#5a0c1c', trim: '#FF7A3A', plate: '#e0384a', metal: '#FFC940', back: 'flags', backColor: '#F42C56' },
  { cloth: '#0e5a62', trim: '#FFF1A8', plate: '#4fe0d0', metal: '#FFE9A8', back: 'halo', backColor: '#2CE6D8' },
];

/** 아무것도 걸치지 않은 모습. 남색 도포에 붉은 머리띠, 나무 방망이 하나뿐이다. */
const BARE: Partial<HeroLook> = {
  head: 'base', mask: undefined, cloth: '#233052', trim: '#D93829', metal: '#FFD24C', weapon: 'club', tassel: '#8a5a34', blade: '#8d93a6', bladeTier: 0, back: undefined, mail: undefined,
};

export type SkinSet = Partial<Record<SkinPart, string | null>>;

/** 외형 조합을 문자열 하나로. 스프라이트 캐시 열쇠이자 전투 단위에 싣는 값이다. */
export function lookKey(set: SkinSet): string {
  return SKIN_PARTS.map((p) => set[p] ?? '').join('|');
}

export function lookFromKey(base: HeroLook, key: string): HeroLook {
  const [w, h, a] = key.split('|').map((id) => parseSkin(id));
  const look: HeroLook = { ...base, ...BARE };
  if (a) {
    const f = ARMOR_FINISH[a.grade];
    if (f) Object.assign(look, { cloth: f.cloth, trim: f.trim, metal: f.metal, mailColor: f.plate, back: f.back, backColor: f.backColor });
    look.mail = a.noun.id as HeroLook['mail'];
    // 용포는 갑옷 대신 자락이 주인공이라 언제나 등 뒤로 펄럭인다.
    if (a.noun.id === 'mantle' && a.grade < 5) look.back = 'cape';
    look.armorTier = a.grade;
  }
  if (h) {
    const f = HEAD_FINISH[h.grade];
    const shape = HEAD_SHAPE[h.noun.id]?.[h.grade >= 3 ? 1 : 0];
    look.head = shape?.head ?? 'helm';
    look.mask = shape?.mask;
    look.hat = f?.hat;
    look.headTrim = f?.trim;
  }
  if (w) {
    const f = WEAPON_FINISH[w.grade];
    look.weapon = WEAPON_SHAPE[w.noun.id]?.[w.grade >= 3 ? 1 : 0] ?? 'club';
    look.blade = f?.blade;
    look.tassel = f?.tassel;
    look.glow = f?.glow;
    look.bladeTier = w.grade;
  }
  return look;
}
