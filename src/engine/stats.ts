import { BOND_SCALE, BONDS, bondState } from '../data/bonds';
import { CLASSES, PASSIVE } from '../data/classes';
import { ELEMENTS, ELEMENT_IDS, RAINBOW_SYNERGY, type ElementId } from '../data/elements';
import { enhanceMult, PART_IDS, subMods } from '../data/equipment';
import { growthBonus, growthValue } from '../data/growth';
import { getHero, HERO_MAP, ownedValue, RARITY, type HeroDef } from '../data/heroes';
import { addMods, scaleMods, type ModKey, type Mods } from '../data/mods';
import { guildSkill } from '../data/guild';
import { TITLE_MAP } from '../data/profile';
import { rankOf } from '../data/ranks';
import { relicMods } from '../data/relics';
import { lookKey, SKIN_PARTS, skinMods, skinOf } from '../data/skins';
import { STAR_POWER, starIndex, starMods } from '../data/stars';
import { TACTICS } from '../data/tactics';
import { clamp, safe } from '../lib/math';
import type { Preset, PresetId, SaveState, SlotGear } from '../store/types';
import { columnDef } from './formation';

export type StatSource = Pick<
  SaveState,
  'userLevel' | 'heroes' | 'presets' | 'gear' | 'growth' | 'tactics' | 'relics' | 'rank' | 'profile' | 'skins' | 'worn' | 'guild'
>;

export interface UnitStats {
  atk: number;
  hp: number;
  def: number;
  critRate: number;
  critDmg: number;
  mods: Mods;
}

export interface PartyMember {
  slot: number;
  hero: HeroDef;
  star: number;
  cell: number;
  stats: UnitStats;
  cp: number;
}

export interface Party {
  /** 플레이어 닉네임. 전투 유닛의 이름표에 쓴다. */
  name: string;
  /** 주인공의 장비 외형 열쇠 */
  look: string;
  members: PartyMember[];
  cp: number;
  /** 연쇄 번개·부활처럼 파티 단위로 발동하는 효과의 합 */
  teamMods: Mods;
  synergies: ActiveSynergy[];
}

export interface ActiveSynergy {
  id: ElementId | 'rainbow';
  name: string;
  count: number;
  color: string;
  mods: Mods;
}

export const BASE = { atk: 18, hp: 210, def: 9, perLevel: 0.05 } as const;

/** 확률·감소율 상한. 무한 성장에서도 전투가 성립하도록 막는다. */
export const CAPS: Partial<Record<ModKey, number>> = {
  dmgReduce: 0.6, cdr: 0.6, statusResist: 0.8, counterRate: 0.75, lifesteal: 0.4, atkSpeed: 2, chainChance: 1, extraHit: 1,
};

const TEAM_KEYS: ReadonlySet<ModKey> = new Set<ModKey>([
  'chainChance', 'chainCoef', 'shieldAtk', 'startShield', 'extraHit', 'skillBurn', 'revive', 'judgment',
]);

export function presetHeroes(preset: Preset): HeroDef[] {
  return preset.heroes.flatMap((id) => (id && HERO_MAP.has(id) ? [getHero(id)] : []));
}

export function activeSynergies(heroes: readonly HeroDef[]): ActiveSynergy[] {
  const out: ActiveSynergy[] = [];
  const counts = new Map<ElementId, number>();
  for (const h of heroes) counts.set(h.element, (counts.get(h.element) ?? 0) + 1);
  for (const id of ELEMENT_IDS) {
    const count = counts.get(id) ?? 0;
    const el = ELEMENTS[id];
    const tier = el.synergy.filter((t) => count >= t.count).at(-1);
    if (tier) out.push({ id, name: el.synergyName, count, color: el.color, mods: tier.mods });
  }
  if (counts.size === ELEMENT_IDS.length) {
    out.push({ id: 'rainbow', name: RAINBOW_SYNERGY.name, count: 5, color: '#f3e6d0', mods: RAINBOW_SYNERGY.mods });
  }
  return out;
}

/** 도감 보유 효과: 출격 여부와 무관하게 가진 모든 영웅이 기여한다. */
export function collectionMods(heroes: SaveState['heroes']): Mods {
  const out: Mods = {};
  for (const [id, state] of Object.entries(heroes)) {
    const def = HERO_MAP.get(id);
    if (!def) continue;
    out[def.owned] = (out[def.owned] ?? 0) + ownedValue(def, state.star);
  }
  return out;
}

/** 1번 슬롯 장비의 외형. 형상변환을 고른 부위는 그쪽이 우선이다. */
export function leaderLook(src: Pick<SaveState, 'gear' | 'worn'>): string {
  const items = src.gear[0]?.items;
  return lookKey(Object.fromEntries(SKIN_PARTS.map((p) => [p, src.worn[p] ?? skinOf(items?.[p])])));
}

/** 도감 인연: 구성원을 모두 가진 묶음만 별 합계에 따라 효과를 낸다. */
export function bondMods(heroes: SaveState['heroes']): Mods {
  return addMods(...BONDS.map((b) => {
    const { level } = bondState(b, heroes);
    return level > 0 ? scaleMods(b.mods, BOND_SCALE[level - 1] ?? 1) : null;
  }));
}

export function tacticMods(levels: SaveState['tactics']): Mods {
  const out: Mods = {};
  for (const t of TACTICS) {
    const lv = levels[t.id] ?? 0;
    if (lv > 0) out[t.key] = (out[t.key] ?? 0) + lv * t.per;
  }
  return out;
}

export function presetRelicMods(preset: Preset, relics: SaveState['relics']): Mods {
  return addMods(...preset.relics.map((id) => (id ? relicMods(id, relics[id] ?? 0) : null)));
}

/** 슬롯 장비의 고정 능력치(강화 반영)와 부 옵션 */
export function gearStats(gear: SlotGear | undefined): { atk: number; hp: number; def: number; mods: Mods } {
  let atk = 0;
  let hp = 0;
  let def = 0;
  const subs: Mods[] = [];
  for (const part of PART_IDS) {
    const item = gear?.items[part];
    if (!item) continue;
    const mult = enhanceMult(gear.enhance[part] ?? 0);
    atk += item.atk * mult;
    hp += item.hp * mult;
    def += item.def * mult;
    subs.push(subMods(item));
  }
  return { atk: safe(atk), hp: safe(hp), def: safe(def), mods: addMods(...subs) };
}

export function capped(mods: Mods, key: ModKey): number {
  const v = safe(mods[key] ?? 0);
  const cap = CAPS[key];
  return cap === undefined ? v : clamp(v, 0, cap);
}

export function buildStats(
  hero: HeroDef,
  star: number,
  flat: { atk: number; hp: number; def: number; critRate: number; critDmg: number },
  mods: Mods,
  /** 주인공 계급 배율 */
  rank = 1,
): UnitStats {
  const cls = CLASSES[hero.cls];
  const power = RARITY[hero.rarity].power * (STAR_POWER[starIndex(star)] ?? 1) * rank;
  return {
    atk: Math.max(1, safe(flat.atk * cls.atk * hero.atk * power * (1 + (mods.atkPct ?? 0)))),
    hp: Math.max(1, safe(flat.hp * cls.hp * hero.hp * power * (1 + (mods.hpPct ?? 0)))),
    def: Math.max(0, safe(flat.def * cls.def * hero.def * power * (1 + (mods.defPct ?? 0)))),
    critRate: clamp(hero.critRate + flat.critRate + (mods.critRate ?? 0), 0, 1),
    critDmg: safe(hero.critDmg + flat.critDmg + (mods.critDmg ?? 0)),
    mods,
  };
}

/** 전투력. 능력치에 선형이라 성장 폭이 그대로 숫자로 보인다. */
export function combatPower(s: UnitStats): number {
  const m = s.mods;
  const crit = 1 + s.critRate * s.critDmg;
  const offense =
    1 + (m.basicDmg ?? 0) * 0.5 + (m.skillDmg ?? 0) * 0.5 + capped(m, 'counterRate') * 0.5 + (m.counterDmg ?? 0) * 0.15 +
    (m.dotDmg ?? 0) * 0.15 + (m.bossDmg ?? 0) * 0.3 + capped(m, 'atkSpeed') * 0.8 + capped(m, 'cdr') * 0.5 +
    capped(m, 'chainChance') * (m.chainCoef ?? 0) + (m.shieldAtk ?? 0) * 0.4;
  const defense =
    (1 + capped(m, 'lifesteal') * 2 + (m.shieldPower ?? 0) * 0.3 + (m.healPower ?? 0) * 0.15 + capped(m, 'statusResist') * 0.2 +
      (m.startShield ?? 0) * 0.6) / (1 - capped(m, 'dmgReduce'));
  return safe(s.atk * crit * offense * 8 + (s.hp * 0.7 + s.def * 9) * defense);
}

/**
 * 슬롯 하나를 계산하는 함수를 만든다. 공용 능력치는 한 번만 모으므로 장비를 여러 번 바꿔 끼워 견줄 때 가볍다.
 * 한 영웅의 능력치는 자기 슬롯의 장비로만 정해진다.
 */
export function memberBuilder(src: StatSource, presetId: PresetId): { build: (slot: number, gear: SlotGear | undefined) => PartyMember | null; shared: Mods; synergies: ReturnType<typeof activeSynergies> } {
  const preset = src.presets[presetId];
  const synergies = activeSynergies(presetHeroes(preset));
  const shared = addMods(
    collectionMods(src.heroes),
    bondMods(src.heroes),
    TITLE_MAP.get(src.profile.title)?.mods,
    skinMods(src.skins),
    { bossDmg: guildSkill(src.guild.skills, 'boss') },
    tacticMods(src.tactics),
    presetRelicMods(preset, src.relics),
    ...synergies.map((s) => s.mods),
  );
  const lvMult = 1 + BASE.perLevel * (Math.max(1, src.userLevel) - 1);
  const grow = {
    atk: growthValue('atk', src.growth.atk),
    hp: growthValue('hp', src.growth.hp),
    def: growthValue('def', src.growth.def),
    critRate: growthValue('critRate', src.growth.critRate),
    critDmg: growthValue('critDmg', src.growth.critDmg),
  };
  // 단련 구간 보너스는 장비까지 더한 고정 합에 곱한다.
  const step = { atk: 1 + growthBonus(src.growth.atk), hp: 1 + growthBonus(src.growth.hp), def: 1 + growthBonus(src.growth.def) };
  const build = (slot: number, slotGear: SlotGear | undefined): PartyMember | null => {
    const id = preset.heroes[slot];
    const hero = id ? HERO_MAP.get(id) : undefined;
    if (!hero) return null;
    const star = src.heroes[hero.id]?.star ?? 1;
    const cell = preset.cells[slot] ?? slot;
    const gear = gearStats(slotGear);
    const mods = addMods(shared, gear.mods, columnDef(cell).mods, starMods(hero.cls, star));
    if (hero.cls === 'swordsman') mods.counterRate = (mods.counterRate ?? 0) + PASSIVE.counterRate;
    if (hero.cls === 'guardian') mods.dmgReduce = (mods.dmgReduce ?? 0) + PASSIVE.guardianReduce;
    const stats = buildStats(
      hero,
      star,
      {
        atk: (BASE.atk * lvMult + grow.atk + gear.atk) * step.atk,
        hp: (BASE.hp * lvMult + grow.hp + gear.hp) * step.hp,
        def: (BASE.def * lvMult + grow.def + gear.def) * step.def,
        critRate: grow.critRate,
        critDmg: grow.critDmg,
      },
      mods,
      hero.leader ? rankOf(src.rank).mult : 1,
    );
    return { slot, hero, star, cell, stats, cp: combatPower(stats) };
  };
  return { build, shared, synergies };
}

export function computeParty(src: StatSource, presetId: PresetId): Party {
  const { build, shared, synergies } = memberBuilder(src, presetId);
  const members = src.presets[presetId].heroes.flatMap((_, slot) => build(slot, src.gear[slot]) ?? []);
  // 파티 트리거는 장비 부 옵션에 없으므로 공용 표에서만 모은다.
  const teamMods: Mods = {};
  for (const key of Object.keys(shared) as ModKey[]) if (TEAM_KEYS.has(key)) teamMods[key] = shared[key] ?? 0;
  return { name: src.profile.name, look: leaderLook(src), members, cp: safe(members.reduce((sum, m) => sum + m.cp, 0)), teamMods, synergies };
}

const cache = new Map<PresetId, { src: StatSource; party: Party }>();

/** 관련 상태가 바뀌었을 때만 다시 계산한다. 처치마다 엽전이 바뀌어도 비용이 들지 않는다. */
export function partyOf(src: StatSource, presetId: PresetId): Party {
  const hit = cache.get(presetId);
  if (
    hit &&
    hit.src.userLevel === src.userLevel &&
    hit.src.heroes === src.heroes &&
    hit.src.presets[presetId] === src.presets[presetId] &&
    hit.src.gear === src.gear &&
    hit.src.growth === src.growth &&
    hit.src.tactics === src.tactics &&
    hit.src.relics === src.relics &&
    hit.src.rank === src.rank &&
    hit.src.skins === src.skins &&
    hit.src.worn === src.worn &&
    hit.src.guild.skills === src.guild.skills &&
    hit.src.profile.title === src.profile.title &&
    hit.src.profile.name === src.profile.name
  ) {
    return hit.party;
  }
  const party = computeParty(src, presetId);
  cache.set(presetId, { src, party });
  return party;
}
