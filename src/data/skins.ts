import { PARTS, type Equip, type NounDef, type PartId } from './equipment';
import type { BackGear, HeadGear, HeroLook, WeaponKind } from './heroes';
import type { Mods } from './mods';

/**
 * 장비 외형. 무기·투구·갑옷은 종류(noun)와 등급이 그대로 주인공의 모습이 된다.
 * 외형 id는 `부위:종류:등급`이고, 한 번이라도 얻은 외형은 도감에 남아 형상변환에 쓸 수 있다.
 */
export type SkinPart = 'weapon' | 'helmet' | 'armor';
export const SKIN_PARTS: readonly SkinPart[] = ['weapon', 'helmet', 'armor'];
export const SKIN_PART_NAME: Record<SkinPart, string> = { weapon: '무기', helmet: '투구', armor: '갑옷·망토' };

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
  const last = item.name.split(' ').pop();
  const noun = PARTS[item.part].nouns.find((x) => x.name === last) ?? PARTS[item.part].nouns[1];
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
const WEAPON_SHAPE: Record<string, WeaponKind> = {
  dagger: 'dagger', sword: 'sword', axe: 'woodaxe', spear: 'spear', mace: 'mace', great: 'greatsword', rune: 'runeblade',
};
const HEAD_SHAPE: Record<string, HeadGear> = { hood: 'hood', helm: 'helm', visor: 'visor', horn: 'hornhelm', crown: 'crown' };

/** 등급별 무기 금속·장식·빛 */
const WEAPON_FINISH: readonly { metal: string; trim: string; glow?: string }[] = [
  { metal: '#9b938c', trim: '#6b4f3a' },
  { metal: '#c3cbbd', trim: '#5f8f4e' },
  { metal: '#a9d4f2', trim: '#2f6ea8' },
  { metal: '#cdb0ff', trim: '#6a3fb0', glow: '#a56bff' },
  { metal: '#ffe08a', trim: '#b5721c', glow: '#ffb52e' },
  { metal: '#ff9a86', trim: '#8c1426', glow: '#ff3b3b' },
  { metal: '#d8fff4', trim: '#148a80', glow: '#43f0d0' },
];

const HEAD_FINISH: readonly { metal: string; trim: string }[] = [
  { metal: '#86797a', trim: '#5c4a44' },
  { metal: '#8fa585', trim: '#3f6b34' },
  { metal: '#7fa9cc', trim: '#24507a' },
  { metal: '#9a7ac8', trim: '#e2cbff' },
  { metal: '#e8b64a', trim: '#b3261e' },
  { metal: '#a32034', trim: '#ffb54a' },
  { metal: '#8fe6d4', trim: '#fff3c4' },
];

const ARMOR_FINISH: readonly { armor: string; trim: string; metal: string; cape?: string; capeTrim?: string; back?: BackGear }[] = [
  { armor: '#5e4f49', trim: '#8a7767', metal: '#7c7370' },
  { armor: '#47573f', trim: '#a3b98a', metal: '#8d9c84', cape: '#3a4a34' },
  { armor: '#2f4a66', trim: '#9cc9ec', metal: '#7fa9cc', cape: '#1f3d63', capeTrim: '#7fb8e6' },
  { armor: '#3f2c5e', trim: '#caa6ff', metal: '#8f6fc4', cape: '#4e2a86', capeTrim: '#c9a4ff' },
  { armor: '#6b3f16', trim: '#ffd772', metal: '#e8b64a', cape: '#a3231b', capeTrim: '#ffd772' },
  { armor: '#3a0f18', trim: '#ff8a4a', metal: '#c22b38', cape: '#d13a1a', capeTrim: '#ffc061', back: 'wings' },
  { armor: '#1d5a58', trim: '#fff1bd', metal: '#7fe3d0', cape: '#e6f7ee', capeTrim: '#4fd9c2', back: 'wings' },
];

/** 아무것도 걸치지 않은 모습. 재투성이 옷과 이 빠진 칼뿐이다. */
const BARE: Partial<HeroLook> = {
  armor: '#4d423f', trim: '#7d6653', metal: '#6d625e', cape: undefined, head: 'ember', weapon: 'sword', bladeMetal: '#847b76', bladeTrim: '#54423a',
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
    if (f) Object.assign(look, { armor: f.armor, trim: f.trim, metal: f.metal, cape: f.cape, capeTrim: f.capeTrim, back: f.back });
    look.mail = a.noun.id as HeroLook['mail'];
    look.bulky = a.noun.id === 'plate' && a.grade >= 2;
    // 전투망토는 갑옷보다 망토가 주인공이다.
    if (a.noun.id === 'mantle') look.back = a.grade >= 5 ? 'wings' : undefined;
    look.armorTier = a.grade;
  }
  if (h) {
    const f = HEAD_FINISH[h.grade];
    look.head = HEAD_SHAPE[h.noun.id] ?? 'helm';
    look.headMetal = f?.metal;
    look.headTrim = f?.trim;
  }
  if (w) {
    const f = WEAPON_FINISH[w.grade];
    look.weapon = WEAPON_SHAPE[w.noun.id] ?? 'sword';
    look.bladeMetal = f?.metal;
    look.bladeTrim = f?.trim;
    look.glow = f?.glow;
    look.bladeTier = w.grade;
    // 전투도끼는 영웅 등급부터 양날이다.
    if (w.noun.id === 'axe' && w.grade >= 3) look.weapon = 'axes';
  }
  return look;
}
