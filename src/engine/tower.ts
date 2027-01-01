import { elementMultiplier, weaknessOf, type ElementId } from '../data/elements';
import { getMonster } from '../data/monsters';
import { enemyScale, ENEMY, type ThemeId } from '../data/stages';
import { DWELLERS, floorPlan, MINION, TOWER, type FloorPlan } from '../data/tower';
import { mulberry32, pick } from '../lib/math';
import type { SaveState } from '../store/types';
import type { UnitInit } from './battle';
import { bossUnit, monsterUnit, placeMonsters } from './encounterBuilder';
import type { Foe } from './recommend';
import { partyOf } from './stats';

/** 졸개가 설 수 있는 칸. 가운데는 층지기의 자리다. */
const CENTER = 4;

/** 층의 적. 같은 층은 언제 도전해도 똑같다. */
export function floorUnits(floor: number): UnitInit[] {
  const plan = floorPlan(floor);
  const { trait } = plan;
  const { mobs, lord } = DWELLERS[plan.element];
  const rng = mulberry32(plan.floor * 977 + 13);
  const scale = enemyScale(plan.power);
  const hp = TOWER.hp * trait.hp * (plan.lord ? TOWER.lordHp : 1);
  const atk = TOWER.atk * trait.atk * (plan.lord ? TOWER.lordAtk : 1);
  const def = ENEMY.bossDef * trait.def;
  const skill = bossUnit(lord, scale, { hp, atk, def }, 2.4);
  const keeper = ((): UnitInit => {
    if (plan.lord) return { ...skill, name: `탑주 ${skill.name}`, interval: skill.interval * trait.interval, ...(skill.sprite.type === 'monster' ? { sprite: { ...skill.sprite, rank: 'chapter' } } : {}) };
    const mob = getMonster(mobs[(plan.floor - 1) % mobs.length] ?? 'ashSlime');
    const unit = monsterUnit({ ...mob, atk: 1, hp: 1, def, interval: 1.8 * trait.interval }, scale, CENTER, { hp, atk }, 1.9);
    // 층지기는 그 속성 지역 보스의 기술을 한 줄에만 쓴다.
    return { ...unit, name: `층지기 ${mob.name}`, boss: true, critRate: 0.08, mods: { statusResist: 0.25 }, skill: skill.skill ? { ...skill.skill, target: 'row' } : null };
  })();
  if (trait.id !== 'horde') return [keeper];
  const ids = Array.from({ length: MINION.count }, () => pick(mobs, rng));
  const minions = placeMonsters(ids, rng).map(({ id, cell }) => monsterUnit(getMonster(id), scale, cell, MINION));
  const taken = new Set(minions.map((m) => m.cell));
  const free = [0, 1, 2, 3, 5, 6, 7, 8].find((c) => !taken.has(c)) ?? 0;
  return [keeper, ...minions.map((m) => (m.cell === CENTER ? { ...m, cell: free } : m))];
}

export interface FloorFoe extends Foe {
  plan: FloorPlan;
  weak: ElementId;
  theme: ThemeId;
}

const THEME_OF: Record<ElementId, ThemeId> = { fire: 'ash', water: 'frost', nature: 'fungal', light: 'cathedral', dark: 'abyss' };

export function floorFoe(floor: number): FloorFoe {
  const plan = floorPlan(floor);
  const units = floorUnits(floor);
  return {
    plan, units, element: plan.element, weak: weaknessOf(plan.element), name: units[0]?.name ?? '층지기', time: plan.time, rule: 'tower',
    theme: THEME_OF[plan.element],
  };
}

/** 출격 중인 동료 가운데 이 적의 약점을 찌르는 사람 수 */
export function weakCount(s: SaveState, element: ElementId): number {
  return partyOf(s, 'stage').members.filter((m) => elementMultiplier(m.hero.element, element) > 1).length;
}

/** 아직 도전하지 않은 층이거나, 진 뒤로 눈에 띄게 강해졌으면 알린다. */
export const TOWER_RETRY = 1.15;
export const towerAlert = (s: SaveState): boolean => s.tower.cp <= 0 || partyOf(s, 'stage').cp >= s.tower.cp * TOWER_RETRY;
