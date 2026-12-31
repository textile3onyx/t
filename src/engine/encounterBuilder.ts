import { CLASSES, PASSIVE } from '../data/classes';
import { COMPANIONS, heroName, rarityRank, type HeroDef } from '../data/heroes';
import { getBoss, getMonster, type MonsterDef } from '../data/monsters';
import { addMods } from '../data/mods';
import { rankOf, TRIAL } from '../data/ranks';
import { BOSS_TIER, bossTier, enemyScale, ENEMY, themeOf, type EnemyScale } from '../data/stages';
import { starMods } from '../data/stars';
import { mulberry32, pick, powSafe, safe, shuffle, type Rng } from '../lib/math';
import type { UnitInit } from './battle';
import { columnDef } from './formation';
import { buildStats, combatPower, type Party } from './stats';

export function partyUnits(party: Party): UnitInit[] {
  return party.members.map((m) => ({
    key: m.hero.id,
    sprite: { type: 'hero', id: m.hero.id, ...(m.hero.leader ? { look: party.look } : {}) },
    name: heroName(m.hero, party.name),
    cls: m.hero.cls,
    element: m.hero.element,
    cell: m.cell,
    star: m.star,
    atk: m.stats.atk,
    hp: m.stats.hp,
    def: m.stats.def,
    critRate: m.stats.critRate,
    critDmg: m.stats.critDmg,
    interval: CLASSES[m.hero.cls].interval,
    skill: m.hero.skill,
    mods: m.stats.mods,
  }));
}

export function monsterUnit(def: MonsterDef, scale: EnemyScale, cell: number, mult = { hp: 1, atk: 1 }, size = 1): UnitInit {
  return {
    key: def.id,
    sprite: { type: 'monster', shape: def.shape, color: def.color, accent: def.accent },
    name: def.name,
    cls: null,
    element: def.element,
    cell,
    size,
    atk: scale.atk * def.atk * mult.atk,
    hp: scale.hp * def.hp * mult.hp,
    def: scale.def * def.def,
    critRate: 0.05,
    critDmg: 0.5,
    interval: def.interval,
    skill: null,
    mods: {},
  };
}

export function bossUnit(id: string, scale: EnemyScale, mult: { hp: number; atk: number; def?: number }, size = 2.1): UnitInit {
  const def = getBoss(id);
  return {
    key: def.id,
    sprite: { type: 'monster', shape: def.shape, color: def.color, accent: def.accent },
    name: def.name,
    cls: null,
    element: def.element,
    cell: 4,
    boss: true,
    size,
    atk: scale.atk * mult.atk,
    hp: scale.hp * mult.hp,
    def: scale.def * (mult.def ?? ENEMY.bossDef),
    critRate: 0.08,
    critDmg: 0.5,
    interval: 1.8,
    skill: def.skill,
    mods: { statusResist: 0.25 },
  };
}

/** 요괴의 선호 열에 맞춰 빈칸에 세운다. */
export function placeMonsters(ids: readonly string[], rng: Rng): { id: string; cell: number }[] {
  const free = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  return ids.map((id) => {
    const col = getMonster(id).col;
    const options = [...free];
    const preferred = options.filter((c) => c % 3 === col);
    const cell = pick(preferred.length > 0 ? preferred : options, rng);
    free.delete(cell);
    return { id, cell };
  });
}

export function stageWave(stage: number, wave: number, rng: Rng = Math.random): UnitInit[] {
  const theme = themeOf(stage);
  const count = Math.min(5, 3 + Math.floor(rng() * 2) + (wave % 5 === 4 ? 1 : 0));
  const ids = Array.from({ length: count }, () => pick(theme.monsters, rng));
  const scale = enemyScale(stage);
  return placeMonsters(ids, rng).map(({ id, cell }) => monsterUnit(getMonster(id), scale, cell));
}

/** 일반 보스는 그 지역 요괴의 우두머리, 중보스는 한 줄을 때리는 지역 보스, 챕터 보스는 전체 공격을 쓰는 지역 보스다. */
export function stageBoss(stage: number): UnitInit[] {
  const tier = bossTier(stage);
  const def = BOSS_TIER[tier];
  const theme = themeOf(stage);
  const scale = enemyScale(stage);
  const mult = { hp: ENEMY.bossHp * def.hp, atk: ENEMY.bossAtk * def.atk };
  // 우두머리와 중보스는 정예, 열 번째 스테이지의 보스는 챕터 보스의 격을 갖는다.
  const rank = tier === 'chapter' ? 'chapter' : 'elite';
  const ranked = (u: UnitInit): UnitInit => (u.sprite.type === 'monster' ? { ...u, sprite: { ...u.sprite, rank } } : u);
  if (tier === 'normal') {
    const mob = getMonster(theme.monsters[stage % theme.monsters.length] ?? theme.monsters[0] ?? 'ashSlime');
    const unit = monsterUnit({ ...mob, atk: 1, hp: 1, def: ENEMY.bossDef, interval: 1.8 }, scale, 4, mult, def.size);
    return [ranked({ ...unit, name: `우두머리 ${mob.name}`, boss: true, mods: { statusResist: 0.25 } })];
  }
  const unit = ranked(bossUnit(theme.boss, scale, mult, def.size));
  return [tier === 'mid' && unit.skill ? { ...unit, skill: { ...unit.skill, target: 'row' } } : unit];
}

/** 승급 시험 상대. rank번째 계급에 오르기 위해 주인공 혼자 이겨야 한다. */
export function trialBoss(rank: number): UnitInit[] {
  const trial = rankOf(rank).trial;
  if (!trial) return [];
  const scale = enemyScale(trial.power);
  return [{
    key: `trial${rank}`,
    sprite: { type: 'monster', shape: trial.shape, color: trial.color, accent: trial.accent, rank: 'elite' },
    name: trial.name, cls: null, element: 'light', cell: 4, boss: true, size: 2.2,
    atk: scale.atk * TRIAL.atk, hp: scale.hp * TRIAL.hp, def: scale.def * ENEMY.bossDef,
    critRate: 0.1, critDmg: 0.5, interval: 1.5,
    skill: { name: '시험의 일격', cd: 8, target: 'single', hits: 2, coef: 1.1, effects: [{ kind: 'stun', chance: 0.25, dur: 0.8 }], vfx: 'slash' },
    mods: { statusResist: 0.4 },
  }];
}

// ── 결투장 AI ───────────────────────────────────────────────
export interface ArenaFoe {
  index: number;
  name: string;
  score: number;
  heroes: { hero: HeroDef; cell: number; star: number }[];
  /** 스테이지 환산 전력 */
  power: number;
}

const FOE_FIRST = ['잠든', '붉은', '굶주린', '외눈', '떠도는', '무쇠', '새벽', '잿빛', '취한', '말없는', '열세 번째', '북쪽'];
const FOE_LAST = ['까마귀', '두꺼비', '나그네', '씨름꾼', '상여꾼', '수문장', '투전꾼', '탁발승', '왈패', '갖바치', '나루지기', '삽살개'];

export function arenaFoe(seed: number, index: number, score: number, power: number, foeScore: number): ArenaFoe {
  const rng = mulberry32(seed * 31 + index * 7919 + Math.floor(score));
  const strength = Math.min(1, foeScore / 3000);
  const pool = COMPANIONS.filter((h) => {
    // 승점이 오를수록 낮은 등급이 빠지고 높은 등급이 섞인다.
    const r = rarityRank(h.rarity);
    if (r >= 5) return strength > 0.75;
    if (r >= 4) return strength > 0.55;
    if (r >= 3) return strength > 0.36;
    return r >= 1 || strength < 0.4;
  });
  // 금강역사 1명은 반드시 포함해 진형이 성립하게 한다.
  const guard = pick(pool.filter((h) => h.cls === 'guardian'), rng);
  const rest = shuffle(pool.filter((h) => h.id !== guard.id), rng).slice(0, 4);
  const free = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const heroes = [guard, ...rest].map((hero) => {
    const col = CLASSES[hero.cls].preferCol;
    const options = [...free];
    const preferred = options.filter((c) => c % 3 === col);
    const cell = pick(preferred.length > 0 ? preferred : options, rng);
    free.delete(cell);
    return { hero, cell, star: 1 + Math.floor(rng() * (1 + strength * 4)) };
  });
  return { index, name: `${pick(FOE_FIRST, rng)} ${pick(FOE_LAST, rng)}`, score: foeScore, heroes, power };
}

/** 스테이지 환산 전력 power에서 플레이어가 가질 법한 능력치 */
export function peerFlat(power: number): { atk: number; hp: number; def: number } {
  const s = Math.max(1, power);
  // 시뮬레이션에서 스테이지 30~60의 동료 평균 공격력이 1.1^s에 비례했다.
  const atk = safe(125 * powSafe(1.1, s - 1));
  return { atk, hp: safe(atk * 9), def: atk * 0.45 };
}

export function arenaUnits(foe: ArenaFoe): { units: UnitInit[]; cp: number } {
  const flat = peerFlat(foe.power);
  let cp = 0;
  const units = foe.heroes.map(({ hero, cell, star }): UnitInit => {
    const mods = addMods(columnDef(cell).mods, starMods(hero.cls, star));
    if (hero.cls === 'swordsman') mods.counterRate = (mods.counterRate ?? 0) + PASSIVE.counterRate;
    if (hero.cls === 'guardian') mods.dmgReduce = (mods.dmgReduce ?? 0) + PASSIVE.guardianReduce;
    const stats = buildStats(hero, star, { ...flat, critRate: 0.05, critDmg: 0.2 }, mods);
    cp += combatPower(stats);
    return {
      key: hero.id,
      sprite: { type: 'hero', id: hero.id },
      name: hero.name,
      cls: hero.cls,
      element: hero.element,
      cell,
      star,
      atk: stats.atk,
      hp: stats.hp,
      def: stats.def,
      critRate: stats.critRate,
      critDmg: stats.critDmg,
      interval: CLASSES[hero.cls].interval,
      skill: hero.skill,
      mods: stats.mods,
    };
  });
  return { units, cp };
}
