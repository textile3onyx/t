import type { Mods } from './mods';

export type AdvRarity = 'common' | 'rare' | 'legend' | 'mythic';

export const ADV_RARITY: Record<AdvRarity, { name: string; color: string; deep: string; weight: number }> = {
  common: { name: '일반', color: '#b9b2ae', deep: '#322d35', weight: 54 },
  rare: { name: '희귀', color: '#63aee6', deep: '#17344d', weight: 30 },
  legend: { name: '전설', color: '#f3bd4c', deep: '#54380d', weight: 13 },
  mythic: { name: '신화', color: '#ff6060', deep: '#5c1520', weight: 3 },
};

export type AdvIcon =
  | 'sword' | 'heart' | 'shield' | 'target' | 'wind' | 'cloud-lightning' | 'dagger' | 'droplet' | 'refresh'
  | 'sparkles' | 'vampire' | 'flame' | 'skull' | 'zap' | 'phoenix' | 'gavel' | 'crown' | 'clock' | 'swords' | 'bandage';

export interface AdvSkillDef {
  id: string;
  name: string;
  rarity: AdvRarity;
  desc: string;
  icon: AdvIcon;
  max: number;
  /** 1중첩당 효과. 중첩 수만큼 합산된다. */
  mods: Mods;
  /** 전투 뒤 체력 회복(최대 생명력 비율, 중첩당) */
  afterHeal?: number;
}

export const ADV_SKILLS: readonly AdvSkillDef[] = [
  { id: 'whet', name: '숫돌질', rarity: 'common', desc: '공격력 +14%', icon: 'sword', max: 5, mods: { atkPct: 0.14 } },
  { id: 'ration', name: '든든한 식량', rarity: 'common', desc: '생명력 +16%', icon: 'heart', max: 5, mods: { hpPct: 0.16 } },
  { id: 'plate', name: '덧댄 철판', rarity: 'common', desc: '방어력 +20%', icon: 'shield', max: 5, mods: { defPct: 0.2 } },
  { id: 'aim', name: '매의 눈', rarity: 'common', desc: '치명타 확률 +7%', icon: 'target', max: 4, mods: { critRate: 0.07 } },
  { id: 'step', name: '가벼운 발', rarity: 'common', desc: '공격 속도 +8%', icon: 'wind', max: 4, mods: { atkSpeed: 0.08 } },
  { id: 'bandage', name: '여분의 붕대', rarity: 'common', desc: '전투가 끝날 때마다 체력 8% 회복', icon: 'bandage', max: 3, mods: {}, afterHeal: 0.08 },

  { id: 'chain', name: '연쇄 번개', rarity: 'rare', desc: '평타 시 25% 확률로 적 3명에게 공격력 60% 번개', icon: 'cloud-lightning', max: 3, mods: { chainChance: 0.25, chainCoef: 0.6 } },
  { id: 'dagger', name: '단검 투척', rarity: 'rare', desc: '턴 시작마다 무작위 적에게 단검 2자루(공격력 45%)', icon: 'dagger', max: 3, mods: { daggers: 2 } },
  { id: 'gash', name: '벌어진 상처', rarity: 'rare', desc: '치명타 시 출혈 1중첩 추가', icon: 'droplet', max: 3, mods: { critBleed: 1, dotDmg: 0.15 } },
  { id: 'riposte', name: '되찾는 숨', rarity: 'rare', desc: '받아치기 발동 시 체력 5% 회복, 받아치기 확률 +5%', icon: 'refresh', max: 3, mods: { counterHeal: 0.05, counterRate: 0.05 } },
  { id: 'ward', name: '새벽 결계', rarity: 'rare', desc: '전투 시작 시 최대 생명력 18% 보호막', icon: 'shield', max: 3, mods: { startShield: 0.18 } },
  { id: 'focus', name: '예열된 기술', rarity: 'rare', desc: '스킬 쿨타임 -12%, 스킬 피해 +12%', icon: 'sparkles', max: 3, mods: { cdr: 0.12, skillDmg: 0.12 } },
  { id: 'leech', name: '붉은 이빨', rarity: 'rare', desc: '입힌 피해의 4%를 체력으로 흡수', icon: 'vampire', max: 3, mods: { lifesteal: 0.04 } },

  { id: 'bulwark', name: '방패 안의 칼', rarity: 'legend', desc: '보호막 보유 시 공격력 +40%', icon: 'swords', max: 2, mods: { shieldAtk: 0.4 } },
  { id: 'mirrorEdge', name: '거울 칼날', rarity: 'legend', desc: '받아치기 확률 +18%, 받아치기 피해 +70%', icon: 'refresh', max: 2, mods: { counterRate: 0.18, counterDmg: 0.7 } },
  { id: 'pyre', name: '장작더미', rarity: 'legend', desc: '스킬 적중 시 화상(초당 공격력 20%, 4초)', icon: 'flame', max: 2, mods: { skillBurn: 0.2, dotDmg: 0.2 } },
  { id: 'reaper', name: '마지막 일격', rarity: 'legend', desc: '체력 35% 이하의 적에게 피해 +60%', icon: 'skull', max: 2, mods: { execute: 0.6 } },
  { id: 'echo', name: '메아리 타격', rarity: 'legend', desc: '일반 공격 시 30% 확률로 한 번 더 타격', icon: 'zap', max: 2, mods: { extraHit: 0.3 } },

  { id: 'phoenix', name: '잿더미의 새', rarity: 'mythic', desc: '전투마다 쓰러진 동료 1명을 체력 50%로 부활', icon: 'phoenix', max: 2, mods: { revive: 1, hpPct: 0.2 } },
  { id: 'judge', name: '하늘의 판결', rarity: 'mythic', desc: '5턴마다 적 전체에 공격력 450% 낙뢰', icon: 'gavel', max: 2, mods: { judgment: 4.5 } },
  { id: 'crown', name: '피의 왕관', rarity: 'mythic', desc: '잃은 체력 1%당 공격력 +1.2%, 흡혈 +4%', icon: 'crown', max: 1, mods: { lostHpAtk: 1.2, lifesteal: 0.04 } },
  { id: 'rift', name: '멈춘 시계', rarity: 'mythic', desc: '스킬 쿨타임 -25%, 공격 속도 +20%', icon: 'clock', max: 1, mods: { cdr: 0.25, atkSpeed: 0.2 } },
];

export const ADV_SKILL_MAP: ReadonlyMap<string, AdvSkillDef> = new Map(ADV_SKILLS.map((s) => [s.id, s]));
