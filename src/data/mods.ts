/**
 * 모든 성장 요소(장비 옵션·병법·도감·유물·시너지·열 버프·모험 스킬)는 같은 키의 합산 표로 환산된다.
 * 새 효과를 추가할 때는 여기에 키를 더하고 stats.ts 또는 battle.ts에서 한 번만 해석한다.
 */
export const MOD_KEYS = [
  // 유닛 스탯에 곱해지는 값
  'atkPct', 'hpPct', 'defPct', 'critRate', 'critDmg',
  'basicDmg', 'skillDmg', 'counterRate', 'counterDmg', 'dotDmg', 'bossDmg',
  'dmgReduce', 'lifesteal', 'atkSpeed', 'cdr', 'healPower', 'shieldPower', 'statusResist',
  // 파티 단위로 발동하는 트리거
  'chainChance', 'chainCoef', 'daggers', 'critBleed', 'counterHeal', 'shieldAtk', 'startShield',
  'execute', 'extraHit', 'skillBurn', 'revive', 'judgment', 'lostHpAtk',
] as const;

export type ModKey = (typeof MOD_KEYS)[number];
export type Mods = Partial<Record<ModKey, number>>;

export const MOD_LABEL: Record<ModKey, string> = {
  atkPct: '공격력',
  hpPct: '생명력',
  defPct: '방어력',
  critRate: '치명타 확률',
  critDmg: '치명타 피해',
  basicDmg: '일반 공격 피해',
  skillDmg: '스킬 피해',
  counterRate: '받아치기 확률',
  counterDmg: '받아치기 피해',
  dotDmg: '지속 피해',
  bossDmg: '보스 피해',
  dmgReduce: '받는 피해 감소',
  lifesteal: '피해 흡혈',
  atkSpeed: '공격 속도',
  cdr: '스킬 쿨타임 감소',
  healPower: '회복량',
  shieldPower: '보호막 강도',
  statusResist: '상태이상 저항',
  chainChance: '연쇄 번개 확률',
  chainCoef: '연쇄 번개 피해',
  daggers: '턴 시작 단검',
  critBleed: '치명타 출혈 중첩',
  counterHeal: '받아치기 회복',
  shieldAtk: '보호막 보유 시 공격력',
  startShield: '전투 시작 보호막',
  execute: '빈사 적 피해',
  extraHit: '추가 타격 확률',
  skillBurn: '스킬 화상',
  revive: '부활 횟수',
  judgment: '심판 피해',
  lostHpAtk: '잃은 체력 비례 공격력',
};

export const EMPTY_MODS: Mods = {};

export function addMods(...list: readonly (Mods | null | undefined)[]): Mods {
  const out: Mods = {};
  for (const mods of list) {
    if (!mods) continue;
    for (const key of Object.keys(mods) as ModKey[]) {
      out[key] = (out[key] ?? 0) + (mods[key] ?? 0);
    }
  }
  return out;
}

export function scaleMods(mods: Mods, factor: number): Mods {
  const out: Mods = {};
  for (const key of Object.keys(mods) as ModKey[]) out[key] = (mods[key] ?? 0) * factor;
  return out;
}
