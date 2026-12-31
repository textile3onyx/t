import type { ClassId } from './classes';
import type { ElementId } from './elements';
import type { ModKey } from './mods';

export type Rarity = 'N' | 'UC' | 'R' | 'SR' | 'SSR' | 'UR';

export const RARITIES: readonly Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR'];
/** 등급 서열. 0이 가장 낮다. */
export const rarityRank = (r: Rarity): number => RARITIES.indexOf(r);

export const RARITY: Record<Rarity, { name: string; label: string; color: string; deep: string; power: number; owned: number }> = {
  // power: 출격 능력치 배율, owned: ★1 보유 효과 기준값
  N: { name: 'N', label: '일반', color: '#9AA7C7', deep: '#1c2744', power: 0.72, owned: 0.004 },
  UC: { name: 'UC', label: '고급', color: '#5fd07a', deep: '#123a2c', power: 0.86, owned: 0.007 },
  R: { name: 'R', label: '희귀', color: '#4db4ff', deep: '#10335c', power: 1, owned: 0.012 },
  SR: { name: 'SR', label: '영웅', color: '#c07aff', deep: '#35196a', power: 1.22, owned: 0.022 },
  SSR: { name: 'SSR', label: '전설', color: '#FFC940', deep: '#5a3a0c', power: 1.52, owned: 0.04 },
  UR: { name: 'UR', label: '신화', color: '#F42C56', deep: '#5e0c26', power: 1.9, owned: 0.07 },
};

/** 해로운 상태와 이로운 상태. 뒤쪽 아홉 가지는 아군에게만 건다. */
export type StatusKind =
  | 'stun' | 'silence' | 'bleed' | 'burn' | 'defDown' | 'atkDown' | 'slow' | 'mark'
  | 'atkUp' | 'defUp' | 'regen' | 'haste' | 'sureCrit' | 'taunt' | 'undying' | 'thorns' | 'counterUp';
export type BuffKind = Extract<StatusKind, 'atkUp' | 'defUp' | 'regen' | 'haste' | 'sureCrit' | 'taunt' | 'undying' | 'thorns' | 'counterUp'>;

export const STATUS_LABEL: Record<StatusKind, string> = {
  stun: '기절', silence: '침묵', bleed: '출혈', burn: '화상', defDown: '방어 약화', atkDown: '공격 약화', slow: '둔화', mark: '표식',
  atkUp: '공격 강화', defUp: '방어 강화', regen: '재생', haste: '공격 속도 증가', sureCrit: '치명타 확정', taunt: '도발', undying: '불사',
  thorns: '피해 반사', counterUp: '받아치기 태세',
};

export interface SkillEffect {
  kind: StatusKind;
  chance: number;
  dur: number;
  /** 지속 피해는 초당 공격력 계수, 강화·약화는 비율 */
  val?: number;
}

export type SkillVfx = 'slash' | 'flame' | 'ice' | 'root' | 'beam' | 'void' | 'quake' | 'lightning' | 'wave' | 'blood';

export interface SkillDef {
  name: string;
  cd: number;
  target: 'single' | 'all' | 'row' | 'random' | 'lowest';
  hits: number;
  /** 1타당 공격력 계수 */
  coef: number;
  effects?: SkillEffect[];
  /** 아군 전체 보호막: 시전자 최대 생명력 대비 */
  shield?: number;
  /** 아군 전체 회복: 시전자 최대 생명력 대비 */
  heal?: number;
  /** 강화. self가 있으면 자신에게만, 없으면 아군 전체에 건다 */
  buffs?: { kind: BuffKind; val: number; dur: number; self?: boolean }[];

  // ── 고유 기믹. 해석은 engine/battle.ts에서만 한다 ──
  /** 모든 타격이 치명타 */
  crit?: boolean;
  /** 타격마다 피해가 더해지는 비율 */
  ramp?: number;
  /** 대상 보호막을 최대 생명력의 이 비율만큼 먼저 부순다. 황금 골렘의 성벽도 더 깎는다 */
  breakShield?: number;
  /** 준 피해 중 자신의 생명력으로 가져오는 비율 */
  drain?: number;
  /** 생명력이 under 이하인 적에게 추가 피해 */
  execute?: { under: number; bonus: number };
  /** 마지막 타격이 다른 적에게 번개로 튄다 */
  chain?: { count: number; coef: number };
  /** 걸려 있는 지속 피해의 남은 양을 이 비율로 즉시 터뜨린다 */
  detonate?: { kind: 'bleed' | 'burn'; mult: number };
  /** 쓰러진 아군 하나를 최대 생명력의 이 비율로 되살린다 */
  revive?: number;
  /** 아군 전체의 해로운 상태를 지운다 */
  cleanse?: boolean;
  /** 맞은 적의 보호막과 강화를 지운다 */
  dispel?: boolean;
  /** 이 기술로 쓰러뜨리면 바로 다시 쓴다 */
  reset?: boolean;
  /** 아군 전체의 스킬 대기 시간을 줄이는 초 */
  hasten?: number;
  /** 생명력 비율이 가장 낮은 아군 하나에게 주는 보호막: 시전자 최대 생명력 대비 */
  guardOne?: number;
  vfx: SkillVfx;
}

/** pixelArtKit의 2등신 베이스 네 가지 */
export type BodyBase = 'dokkaebi' | 'reaper' | 'gumiho' | 'vajra';
/** 머리 파츠. base는 베이스가 타고난 머리를 그대로 쓴다 */
export type HeadPart =
  | 'base' | 'horn1' | 'horn2' | 'horn3' | 'samjoko' | 'satgat' | 'haetae' | 'fox' | 'gat' | 'samo' | 'jeonrip' | 'sangtu' | 'daenggi' | 'twin'
  | 'jokduri' | 'myeonryu' | 'dugeon' | 'knot' | 'helm' | 'tiger' | 'ginseng' | 'antler' | 'coral' | 'flame' | 'wild' | 'gokkal' | 'bald' | 'mouse' | 'crown';
/** 얼굴에 덧쓰는 것 */
export type MaskPart = 'hahoe' | 'foureyes' | 'veil' | 'beard' | 'mustache';
export type WeaponKind =
  | 'club' | 'greatclub' | 'blade' | 'hwando' | 'dagger' | 'daggers' | 'wolgeom' | 'sainsword' | 'spear' | 'trident' | 'harpoon' | 'axe' | 'axes' | 'bigaxe'
  | 'fists' | 'mallet' | 'staff' | 'bells' | 'brush' | 'fan' | 'scroll' | 'lantern' | 'jar' | 'poker' | 'ladle' | 'bomb' | 'orb' | 'scythe' | 'flail' | 'shovel'
  | 'shield' | 'haetaeshield' | 'treeshield' | 'lid' | 'totem';
/** 등 뒤에 지는 것 */
export type BackGear = 'cape' | 'tails' | 'wings' | 'bundle' | 'flags' | 'drums' | 'gourd' | 'halo';

export interface HeroLook {
  base: BodyBase;
  head: HeadPart;
  mask?: MaskPart;
  skin: string;
  hair: string;
  /** 옷의 바탕색과 허리띠·깃의 장식색 */
  cloth: string;
  trim: string;
  /** 금장식. 없으면 금색 */
  metal?: string;
  /** 모자와 투구, 탈의 색. 없으면 옷 색 */
  hat?: string;
  weapon: WeaponKind;
  /** 무기의 바탕색(날, 방패 면, 부채 종이)과 수술 */
  blade?: string;
  tassel?: string;
  back?: BackGear;
  backColor?: string;
  // ── 아래는 장비 외형(data/skins.ts)이 쓴다
  /** 투구의 띠 */
  headTrim?: string;
  /** 도포 위에 덧입는 갑옷 무늬 */
  mail?: 'plate' | 'chain' | 'scale' | 'mantle';
  mailColor?: string;
  /** 무기에서 새는 빛 */
  glow?: string;
  /** 무기와 갑옷의 등급 번호 */
  bladeTier?: number;
  armorTier?: number;
}

export interface HeroDef {
  id: string;
  name: string;
  title: string;
  rarity: Rarity;
  element: ElementId;
  cls: ClassId;
  /** 직업 기본 성향 위에 곱하는 개인차 */
  atk: number;
  hp: number;
  def: number;
  critRate: number;
  critDmg: number;
  skill: SkillDef;
  owned: Extract<ModKey, 'atkPct' | 'hpPct' | 'defPct' | 'critDmg' | 'skillDmg'>;
  lore: string;
  look: HeroLook;
  /** 주인공: 출격에서 뺄 수 없고 소환되지 않는다 */
  leader?: boolean;
}

/** 플레이어의 분신. 화면에는 언제나 닉네임으로 나온다(`heroName`). */
export const LEADER_ID = 'me';

/**
 * 주인공 1명 + 동료 41명(N 7 · UC 7 · R 8 · SR 8 · SSR 6 · UR 5).
 * 속성은 8~9명씩, 직업은 10~11명씩이고 기술마다 기믹이 하나씩 다르다.
 */
export const HEROES: readonly HeroDef[] = [
  // ── 주인공 ────────────────────────
  {
    id: LEADER_ID, name: '이름 없는 도깨비', title: '도깨비불의 계승자', rarity: 'R', element: 'fire', cls: 'swordsman', leader: true,
    atk: 1.05, hp: 1.1, def: 1.05, critRate: 0.12, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '도깨비불 가르기', cd: 7, target: 'row', hits: 2, coef: 1.7, effects: [{ kind: 'burn', chance: 0.7, dur: 4, val: 0.18 }], vfx: 'flame' },
    lore: '꺼져 가던 대장간에서 도깨비불 하나를 품고 나왔다. 그 불이 아직 꺼지지 않았다.',
    look: { base: 'dokkaebi', head: 'base', skin: '#F2C6A0', hair: '#2A1B1B', cloth: '#233052', trim: '#D93829', weapon: 'blade' },
  },
  // ── N 일반 ────────────────────────
  {
    id: 'gildo', name: '장승이', title: '마을 어귀 장승', rarity: 'N', element: 'light', cls: 'guardian',
    atk: 1.0, hp: 0.98, def: 1.05, critRate: 0.04, critDmg: 0.5, owned: 'defPct',
    skill: { name: '두 눈 부릅뜨기', cd: 12, target: 'single', hits: 1, coef: 1.1, buffs: [{ kind: 'taunt', val: 0, dur: 3, self: true }], vfx: 'slash' },
    lore: '마을 어귀에서 삼백 년째 눈을 부릅뜨고 있다. 요즘은 눈이 시리다.',
    look: { base: 'vajra', head: 'samo', skin: '#b98a5a', hair: '#3a2a1c', cloth: '#6b4a2c', trim: '#c84a2c', metal: '#d8b26a', hat: '#2c2620', weapon: 'totem', blade: '#a87444' },
  },
  {
    id: 'seni', name: '짚신이', title: '짚신 도깨비', rarity: 'N', element: 'nature', cls: 'swordsman',
    atk: 1.0, hp: 1.0, def: 0.95, critRate: 0.07, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '어깨너머 검무', cd: 9, target: 'single', hits: 3, coef: 0.42, ramp: 0.35, vfx: 'slash' },
    lore: '버려진 짚신이 백 년을 묵어 눈을 떴다. 왼짝은 아직 찾지 못했다.',
    look: { base: 'dokkaebi', head: 'knot', skin: '#e8c08c', hair: '#8a6a3a', cloth: '#a88a4c', trim: '#6f7f42', metal: '#d9bb74', hat: '#d9c48a', weapon: 'hwando', blade: '#b8b4a4', tassel: '#6f7f42' },
  },
  {
    id: 'ben', name: '도칠', title: '저승길 도망자', rarity: 'N', element: 'dark', cls: 'swordsman',
    atk: 1.02, hp: 0.95, def: 1.0, critRate: 0.08, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '줄행랑 베기', cd: 9, target: 'lowest', hits: 1, coef: 1.5, execute: { under: 0.4, bonus: 0.6 }, vfx: 'slash' },
    lore: '저승길에서 세 번 도망쳤다. 차사들이 전부 이름을 외운다.',
    look: { base: 'reaper', head: 'wild', skin: '#b9c4d6', hair: '#4a4560', cloth: '#c9cbd8', trim: '#7a5fa8', metal: '#8f8ca4', weapon: 'dagger', blade: '#aab0c8' },
  },
  {
    id: 'pik', name: '숯돌이', title: '숯가마 도깨비', rarity: 'N', element: 'fire', cls: 'fighter',
    atk: 1.0, hp: 1.0, def: 0.95, critRate: 0.06, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '달군 부지깽이', cd: 9, target: 'single', hits: 2, coef: 0.75, effects: [{ kind: 'burn', chance: 0.4, dur: 4, val: 0.1 }], vfx: 'flame' },
    lore: '얼굴의 검댕은 씻어도 지워지지 않는다. 씻은 적은 없다.',
    look: { base: 'dokkaebi', head: 'bald', skin: '#8f6a58', hair: '#1e1a1c', cloth: '#3a3034', trim: '#e06a2c', metal: '#b98a4a', hat: '#c8502a', weapon: 'poker' },
  },
  {
    id: 'rat', name: '물쥐', title: '둔갑한 들쥐', rarity: 'N', element: 'water', cls: 'fighter',
    atk: 1.03, hp: 0.95, def: 0.95, critRate: 0.08, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '언 구정물 끼얹기', cd: 10, target: 'random', hits: 3, coef: 0.5, effects: [{ kind: 'slow', chance: 0.4, dur: 3, val: 0.2 }], vfx: 'ice' },
    lore: '손톱을 주워 먹고 사람으로 둔갑했다. 꼬리는 아직 숨기는 중이다.',
    look: { base: 'dokkaebi', head: 'mouse', skin: '#d9c0a8', hair: '#6e7f8c', cloth: '#3f6470', trim: '#8fc4cc', metal: '#a8b8b8', hat: '#7d8d9a', weapon: 'daggers', blade: '#a9c8d0', back: 'bundle', backColor: '#5a7a7a' },
  },
  {
    id: 'mari', name: '옹달이', title: '우물 각시', rarity: 'N', element: 'water', cls: 'strategist',
    atk: 0.95, hp: 1.02, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '정화수 한 바가지', cd: 12, target: 'all', hits: 1, coef: 0.4, heal: 0.08, vfx: 'wave' },
    lore: '새벽마다 정화수를 떠 놓는다. 우물이 마르던 날 처음 마을을 나섰다.',
    look: { base: 'gumiho', head: 'twin', skin: '#f4d8c0', hair: '#5a3e2e', cloth: '#4c93b8', trim: '#e8f2f4', weapon: 'jar', blade: '#5a8fa8' },
  },
  {
    id: 'tomi', name: '초롱이', title: '등불 동자', rarity: 'N', element: 'fire', cls: 'strategist',
    atk: 1.02, hp: 0.95, def: 0.95, critRate: 0.06, critDmg: 0.5, owned: 'defPct',
    skill: { name: '초롱 휘두르기', cd: 11, target: 'all', hits: 1, coef: 0.6, effects: [{ kind: 'atkDown', chance: 0.4, dur: 4, val: 0.12 }], vfx: 'flame' },
    lore: '어둠이 무서워 초롱을 들었다. 지금은 초롱이 조금 무섭다.',
    look: { base: 'gumiho', head: 'sangtu', skin: '#f2cca8', hair: '#3a2420', cloth: '#c8583a', trim: '#ffd98a', weapon: 'lantern', tassel: '#D93829' },
  },
  // ── UC 고급 ────────────────────────
  {
    id: 'dolsoe', name: '돌쇠', title: '돌하르방 머슴', rarity: 'UC', element: 'nature', cls: 'guardian',
    atk: 0.95, hp: 1.02, def: 1.0, critRate: 0.04, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '몸으로 막기', cd: 11, target: 'single', hits: 1, coef: 1.0, guardOne: 0.28, vfx: 'quake' },
    lore: '삽 한 자루로 마을 어귀를 지켰다. 품삯은 감자였다.',
    look: { base: 'vajra', head: 'dugeon', skin: '#a9aa9c', hair: '#5a5c50', cloth: '#6f7a58', trim: '#b8c08a', metal: '#c9c8a8', hat: '#7c7f6e', weapon: 'shovel', blade: '#a8b0a4' },
  },
  {
    id: 'hilda', name: '달순', title: '주막의 안주인', rarity: 'UC', element: 'fire', cls: 'guardian',
    atk: 1.02, hp: 1.02, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '문 닫을 시간', cd: 11, target: 'row', hits: 1, coef: 1.1, shield: 0.06, effects: [{ kind: 'atkDown', chance: 0.6, dur: 4, val: 0.2 }], vfx: 'quake' },
    lore: '취객 백이십 명을 하룻밤에 재웠다. 전부 솥뚜껑으로.',
    look: { base: 'vajra', head: 'daenggi', skin: '#f0c49c', hair: '#3a2220', cloth: '#b8482e', trim: '#f0d08a', metal: '#e8b060', weapon: 'lid', blade: '#5c5560' },
  },
  {
    id: 'kori', name: '설미', title: '살얼음 춤꾼', rarity: 'UC', element: 'water', cls: 'swordsman',
    atk: 1.05, hp: 0.97, def: 0.95, critRate: 0.12, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '미끄러지는 찌르기', cd: 8, target: 'single', hits: 3, coef: 0.65, buffs: [{ kind: 'haste', val: 0.35, dur: 4, self: true }], vfx: 'ice' },
    lore: '얼음 위에서만 진 적이 없다.',
    look: { base: 'gumiho', head: 'daenggi', mask: 'veil', skin: '#f8e2d4', hair: '#9fd0e4', cloth: '#3f86ac', trim: '#e4f8ff', weapon: 'dagger', blade: '#d4f4ff' },
  },
  {
    id: 'lino', name: '칠복', title: '범 쫓는 산포수', rarity: 'UC', element: 'nature', cls: 'fighter',
    atk: 1.05, hp: 1.0, def: 0.95, critRate: 0.1, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '사냥 본능', cd: 8, target: 'single', hits: 4, coef: 0.5, buffs: [{ kind: 'atkUp', val: 0.25, dur: 5, self: true }], vfx: 'slash' },
    lore: '범 서른 마리를 쫓고 서른한 마리째에게 물렸다.',
    look: { base: 'dokkaebi', head: 'tiger', skin: '#d6a274', hair: '#3a2a1c', cloth: '#5c6b38', trim: '#d8a04a', hat: '#d98a34', weapon: 'axe', tassel: '#6b8a3a' },
  },
  {
    id: 'pell', name: '뎅이', title: '벼락 맞은 종지기', rarity: 'UC', element: 'light', cls: 'fighter',
    atk: 1.0, hp: 1.08, def: 1.02, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '정오의 타종', cd: 10, target: 'all', hits: 1, coef: 0.75, effects: [{ kind: 'stun', chance: 0.18, dur: 0.8 }], vfx: 'lightning' },
    lore: '종이 벼락에 떨어진 뒤로는 당목만 들고 다닌다. 시간은 여전히 정확하다.',
    look: { base: 'dokkaebi', head: 'bald', mask: 'beard', skin: '#ecc8a0', hair: '#e4e0d4', cloth: '#c0a04a', trim: '#7a5a2a', hat: '#8a6a34', weapon: 'mallet', tassel: '#c89a3a' },
  },
  {
    id: 'ceda', name: '쑥이', title: '심마니', rarity: 'UC', element: 'nature', cls: 'strategist',
    atk: 0.95, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '쓴 약 달이기', cd: 11, target: 'all', hits: 1, coef: 0.4, heal: 0.1, cleanse: true, vfx: 'root' },
    lore: '쓸수록 잘 듣는다고 한다. 본인은 절대 마시지 않는다.',
    look: { base: 'gumiho', head: 'satgat', skin: '#e8c6a2', hair: '#4a3a28', cloth: '#5f8a48', trim: '#e4eab0', hat: '#c8b070', weapon: 'staff', back: 'bundle', backColor: '#8a6a3c' },
  },
  {
    id: 'nokt', name: '먹필', title: '부적 필사꾼', rarity: 'UC', element: 'dark', cls: 'strategist',
    atk: 1.05, hp: 0.96, def: 0.96, critRate: 0.08, critDmg: 0.55, owned: 'skillDmg',
    skill: { name: '잘못 쓴 부적', cd: 10, target: 'all', hits: 2, coef: 0.42, dispel: true, effects: [{ kind: 'silence', chance: 0.25, dur: 1.5 }], vfx: 'void' },
    lore: '베껴 쓰다 보니 외웠고, 외우다 보니 들렸다.',
    look: { base: 'gumiho', head: 'gat', skin: '#d8cede', hair: '#2c2440', cloth: '#4a3a70', trim: '#b89ae0', hat: '#1c1830', weapon: 'brush' },
  },
  // ── R 희귀 ────────────────────────
  {
    id: 'bronte', name: '불가', title: '쇠 먹는 불가사리', rarity: 'R', element: 'fire', cls: 'guardian',
    atk: 1.02, hp: 1.03, def: 1.02, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '달아오른 쇠가죽', cd: 10, target: 'single', hits: 1, coef: 1.2, buffs: [{ kind: 'taunt', val: 0, dur: 3.5, self: true }, { kind: 'thorns', val: 0.3, dur: 5, self: true }], vfx: 'flame' },
    lore: '쇠를 먹고 자랐다. 대장간에서는 출입 금지다.',
    look: { base: 'vajra', head: 'horn1', mask: 'beard', skin: '#8a6a62', hair: '#d8502a', cloth: '#5a3230', trim: '#ff9a4a', metal: '#c9a08a', weapon: 'shield', blade: '#a04030' },
  },
  {
    id: 'os', name: '곡소', title: '무덤지기', rarity: 'R', element: 'dark', cls: 'guardian',
    atk: 1.0, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '흙 덮기', cd: 9, target: 'single', hits: 2, coef: 1.1, shield: 0.1, effects: [{ kind: 'silence', chance: 0.6, dur: 2.5 }], vfx: 'void' },
    lore: '묻은 사람의 이름을 전부 기억한다. 자기 이름은 가끔 잊는다.',
    look: { base: 'vajra', head: 'gokkal', skin: '#c4c0c8', hair: '#4a4658', cloth: '#5a5470', trim: '#8a7f98', metal: '#a8a0b0', hat: '#e0d8c0', weapon: 'scythe', blade: '#b8b4cc' },
  },
  {
    id: 'ryu', name: '류하', title: '나루터 검객', rarity: 'R', element: 'water', cls: 'swordsman',
    atk: 1.0, hp: 1.0, def: 1.0, critRate: 0.12, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '살얼음 베기', cd: 7, target: 'single', hits: 3, coef: 0.95, effects: [{ kind: 'defDown', chance: 0.6, dur: 4, val: 0.2 }], vfx: 'ice' },
    lore: '나룻배 삯 대신 결투를 받는다. 아직 배를 잃은 적은 없다.',
    look: { base: 'reaper', head: 'satgat', skin: '#ecc49c', hair: '#1c2a38', cloth: '#24506c', trim: '#c8ecf4', hat: '#b89a5c', weapon: 'hwando', blade: '#c4ecfa', tassel: '#2CE6D8' },
  },
  {
    id: 'abel', name: '순돌', title: '야경 도는 순라꾼', rarity: 'R', element: 'light', cls: 'swordsman',
    atk: 1.0, hp: 1.03, def: 1.03, critRate: 0.08, critDmg: 0.5, owned: 'defPct',
    skill: { name: '정석 자세', cd: 9, target: 'single', hits: 2, coef: 1.0, buffs: [{ kind: 'counterUp', val: 0.4, dur: 6, self: true }, { kind: 'defUp', val: 0.2, dur: 6, self: true }], vfx: 'slash' },
    lore: '순라 일지를 하루도 거르지 않았다. 나라가 망한 날도 썼다.',
    look: { base: 'dokkaebi', head: 'jeonrip', skin: '#f2cca6', hair: '#2a2024', cloth: '#3c4a80', trim: '#ffd86a', hat: '#2c2c40', weapon: 'hwando', blade: '#e8ecf4', tassel: '#FFD60A' },
  },
  {
    id: 'bran', name: '떡쇠', title: '금도끼를 마다한 나무꾼', rarity: 'R', element: 'nature', cls: 'fighter',
    atk: 1.0, hp: 1.1, def: 1.0, critRate: 0.06, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '찍어 넘기기', cd: 7, target: 'single', hits: 4, coef: 0.74, breakShield: 0.12, vfx: 'quake' },
    lore: '금도끼도 은도끼도 제 것이 아니라고 했다. 그래서 쇠도끼만 세 자루다.',
    look: { base: 'dokkaebi', head: 'knot', mask: 'beard', skin: '#dea878', hair: '#6a3a20', cloth: '#8a3c2c', trim: '#4a6a30', hat: '#e8dcc0', weapon: 'bigaxe', blade: '#c0ccc8', back: 'bundle', backColor: '#7a5230' },
  },
  {
    id: 'moro', name: '해동', title: '먼바다 작살잡이', rarity: 'R', element: 'water', cls: 'fighter',
    atk: 1.04, hp: 1.02, def: 0.98, critRate: 0.08, critDmg: 0.55, owned: 'atkPct',
    skill: { name: '작살 던지기', cd: 8, target: 'lowest', hits: 2, coef: 1.05, effects: [{ kind: 'mark', chance: 0.85, dur: 5, val: 0.15 }], vfx: 'wave' },
    lore: '고래를 놓친 뒤로 바다를 떠났다. 고래는 아직 살아 있다.',
    look: { base: 'dokkaebi', head: 'dugeon', mask: 'mustache', skin: '#a8744e', hair: '#1c2830', cloth: '#e4e8e0', trim: '#2a7a98', hat: '#2a6a88', weapon: 'harpoon', blade: '#c0dce4', tassel: '#2CE6D8' },
  },
  {
    id: 'pina', name: '화연', title: '꽃불 무당', rarity: 'R', element: 'fire', cls: 'strategist',
    atk: 1.05, hp: 0.95, def: 0.95, critRate: 0.08, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '마지막 부싯돌', cd: 8, target: 'all', hits: 1, coef: 1.15, detonate: { kind: 'burn', mult: 0.8 }, effects: [{ kind: 'burn', chance: 0.6, dur: 4, val: 0.16 }], vfx: 'flame' },
    lore: '부싯돌 하나에 은화 한 닢. 불이 붙은 다음 일은 책임지지 않는다.',
    look: { base: 'gumiho', head: 'jokduri', skin: '#f8d8bc', hair: '#2c1c20', cloth: '#e0482c', trim: '#ffc84a', hat: '#8a1c34', weapon: 'fan', blade: '#ff8a3a', tassel: '#FFD24C' },
  },
  {
    id: 'serafin', name: '방울', title: '벼락 대추나무 무녀', rarity: 'R', element: 'light', cls: 'strategist',
    atk: 0.92, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '작은 비손', cd: 9, target: 'all', hits: 1, coef: 0.75, heal: 0.15, buffs: [{ kind: 'regen', val: 0.015, dur: 5 }], vfx: 'beam' },
    lore: '벼락 맞은 대추나무로 방울을 깎았다. 굿거리장단은 절반만 외운다.',
    look: { base: 'gumiho', head: 'gokkal', skin: '#f8dcc4', hair: '#4a342c', cloth: '#f0ead8', trim: '#e8b83a', hat: '#f8f4e8', weapon: 'bells', tassel: '#D93829' },
  },
  // ── SR 영웅 ────────────────────────
  {
    id: 'volkan', name: '노달', title: '대장간 화로지기', rarity: 'SR', element: 'fire', cls: 'guardian',
    atk: 1.1, hp: 1.0, def: 1.05, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '가마솥 방벽', cd: 10, target: 'all', hits: 1, coef: 0.9, shield: 0.16, effects: [{ kind: 'burn', chance: 0.5, dur: 4, val: 0.14 }], vfx: 'flame' },
    lore: '대장간의 불을 서른 해 지켰다. 방패도 제 손으로 두드려 만들었다.',
    look: { base: 'vajra', head: 'dugeon', mask: 'beard', skin: '#c88660', hair: '#c84a24', cloth: '#4a2c28', trim: '#ff8a2a', metal: '#e0963a', hat: '#a83420', weapon: 'lid', blade: '#c8642c', back: 'gourd', backColor: '#c89048' },
  },
  {
    id: 'greta', name: '설태', title: '서리 해태', rarity: 'SR', element: 'water', cls: 'guardian',
    atk: 0.95, hp: 1.08, def: 1.05, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '해태 들이받기', cd: 9, target: 'row', hits: 1, coef: 1.5, shield: 0.12, effects: [{ kind: 'stun', chance: 0.55, dur: 1.5 }], vfx: 'ice' },
    lore: '북쪽 관문에서 혼자 사흘을 버텼다. 지원군은 오지 않았다.',
    look: { base: 'vajra', head: 'haetae', skin: '#a9d8e8', hair: '#e4f6ff', cloth: '#2c5c88', trim: '#e8fbff', metal: '#9fd8e8', hat: '#4c94bc', weapon: 'haetaeshield', blade: '#5cb0d0' },
  },
  {
    id: 'hayak', name: '청풍', title: '대숲의 떠돌이', rarity: 'SR', element: 'nature', cls: 'swordsman',
    atk: 1.05, hp: 0.98, def: 0.95, critRate: 0.18, critDmg: 0.55, owned: 'critDmg',
    skill: { name: '댓잎 일섬', cd: 7, target: 'lowest', hits: 1, coef: 2.6, crit: true, effects: [{ kind: 'bleed', chance: 0.8, dur: 4, val: 0.16 }], vfx: 'slash' },
    lore: '이름 있는 검은 전부 팔았다. 지금 든 것은 이름이 없다.',
    look: { base: 'reaper', head: 'sangtu', skin: '#e2b48a', hair: '#24301c', cloth: '#3f7a3c', trim: '#e4f0a8', weapon: 'hwando', blade: '#d0f4c4', tassel: '#38E54D', back: 'cape', backColor: '#5a9a4a' },
  },
  {
    id: 'serak', name: '흑영', title: '명부에서 지워진 차사', rarity: 'SR', element: 'dark', cls: 'swordsman',
    atk: 1.08, hp: 0.94, def: 0.92, critRate: 0.18, critDmg: 0.65, owned: 'critDmg',
    skill: { name: '두 번째 그림자', cd: 8, target: 'lowest', hits: 2, coef: 1.35, execute: { under: 0.35, bonus: 0.8 }, reset: true, vfx: 'void' },
    lore: '명부에 자기 이름이 적힌 날 은퇴했다. 명부는 아직 유효하다.',
    look: { base: 'reaper', head: 'base', skin: '#a9a4c4', hair: '#161226', cloth: '#2a2244', trim: '#a866f0', metal: '#8a5ad0', weapon: 'daggers', blade: '#d0b8ff', tassel: '#B537F2', back: 'cape', backColor: '#3a2468' },
  },
  {
    id: 'kaz', name: '뇌랑', title: '번개야차', rarity: 'SR', element: 'light', cls: 'fighter',
    atk: 1.04, hp: 1.0, def: 0.98, critRate: 0.14, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '벼락 난무', cd: 7, target: 'random', hits: 6, coef: 0.58, buffs: [{ kind: 'haste', val: 0.4, dur: 5, self: true }], vfx: 'lightning' },
    lore: '씨름판 구십구 연승. 백 번째 상대를 찾아 나왔다.',
    look: { base: 'dokkaebi', head: 'horn2', skin: '#e8a83a', hair: '#fffbe0', cloth: '#3f2c8a', trim: '#ff8a1c', weapon: 'fists', blade: '#ffd24c' },
  },
  {
    id: 'rowen', name: '묵랑', title: '쌍도끼 추노꾼', rarity: 'SR', element: 'dark', cls: 'fighter',
    atk: 1.08, hp: 0.98, def: 0.92, critRate: 0.14, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '피의 추적', cd: 7, target: 'lowest', hits: 5, coef: 0.66, drain: 0.3, effects: [{ kind: 'bleed', chance: 0.7, dur: 5, val: 0.12 }], vfx: 'blood' },
    lore: '쫓는 이가 남긴 피 냄새로 날짜를 센다.',
    look: { base: 'dokkaebi', head: 'wild', mask: 'mustache', skin: '#cca488', hair: '#2a1a34', cloth: '#4a2850', trim: '#d060e0', weapon: 'axes', blade: '#c4b0d8', tassel: '#8a3ab0' },
  },
  {
    id: 'doto', name: '삼동이', title: '백 년 묵은 산삼', rarity: 'SR', element: 'nature', cls: 'strategist',
    atk: 0.95, hp: 1.1, def: 1.05, critRate: 0.06, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '삼 향기', cd: 9, target: 'all', hits: 2, coef: 0.65, heal: 0.16, effects: [{ kind: 'silence', chance: 0.5, dur: 2.5 }], vfx: 'root' },
    lore: '숲이 하는 말을 듣는다. 대부분은 불평이다.',
    look: { base: 'gumiho', head: 'ginseng', skin: '#f0dca8', hair: '#d8b878', cloth: '#e8d49a', trim: '#7ab84a', weapon: 'staff', metal: '#8ad05a' },
  },
  {
    id: 'rubio', name: '염초', title: '화약 방술사', rarity: 'SR', element: 'fire', cls: 'strategist',
    atk: 1.05, hp: 0.96, def: 0.95, critRate: 0.08, critDmg: 0.55, owned: 'skillDmg',
    skill: { name: '꽃불 재고 처분', cd: 9, target: 'all', hits: 2, coef: 0.78, breakShield: 0.2, effects: [{ kind: 'defDown', chance: 0.7, dur: 4, val: 0.18 }], vfx: 'flame' },
    lore: '눈썹은 세 번째 실험 때 사라졌다. 실험은 성공이라고 기록했다.',
    look: { base: 'gumiho', head: 'flame', mask: 'mustache', skin: '#f0c69c', hair: '#f0502a', cloth: '#6a2850', trim: '#ffd04a', hat: '#ffd04a', weapon: 'bomb', blade: '#4a4660', back: 'gourd', backColor: '#b8402c' },
  },
  // ── SSR 전설 ────────────────────────
  {
    id: 'arden', name: '금강', title: '뇌명 금강역사', rarity: 'SSR', element: 'light', cls: 'guardian',
    atk: 1.05, hp: 1.05, def: 1.1, critRate: 0.08, critDmg: 0.5, owned: 'defPct',
    skill: { name: '뇌명의 서원', cd: 10, target: 'random', hits: 3, coef: 0.9, shield: 0.18, buffs: [{ kind: 'defUp', val: 0.25, dur: 6 }], vfx: 'beam' },
    lore: '지킬 왕이 없는 사찰의 마지막 역사. 서원은 여전히 유효하다.',
    look: { base: 'vajra', head: 'base', skin: '#7EA1C4', hair: '#fff4d0', cloth: '#233052', trim: '#D93829', weapon: 'greatclub', back: 'halo', backColor: '#FFD60A' },
  },
  {
    id: 'morkan', name: '묵갑', title: '비어 있는 두정갑', rarity: 'SSR', element: 'dark', cls: 'guardian',
    atk: 1.0, hp: 1.1, def: 1.12, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '닫힌 성문', cd: 11, target: 'single', hits: 2, coef: 1.0, buffs: [{ kind: 'taunt', val: 0, dur: 4, self: true }, { kind: 'undying', val: 0, dur: 3, self: true }, { kind: 'thorns', val: 0.4, dur: 4, self: true }], vfx: 'void' },
    lore: '갑옷 안을 본 사람은 없다. 비었다는 소문만 무성하다.',
    look: { base: 'vajra', head: 'horn3', mask: 'veil', skin: '#2c2438', hair: '#1a1424', cloth: '#282038', trim: '#5a3a80', metal: '#a050e0', hat: '#3a3050', weapon: 'flail', blade: '#5a5074', back: 'cape', backColor: '#5c1c80' },
  },
  {
    id: 'belisa', name: '월하', title: '흑모란 검무희', rarity: 'SSR', element: 'dark', cls: 'swordsman',
    atk: 1.08, hp: 0.95, def: 0.95, critRate: 0.22, critDmg: 0.7, owned: 'critDmg',
    skill: { name: '모란 폭풍', cd: 8, target: 'random', hits: 6, coef: 0.7, detonate: { kind: 'bleed', mult: 0.7 }, effects: [{ kind: 'bleed', chance: 0.5, dur: 5, val: 0.15 }], vfx: 'blood' },
    lore: '무대에서 은퇴한 적 없다. 구경꾼이 살아 돌아가지 못할 뿐이다.',
    look: { base: 'gumiho', head: 'jokduri', mask: 'veil', skin: '#f8dcd8', hair: '#1e1024', cloth: '#8a1448', trim: '#ff5a92', metal: '#ff9ac0', hat: '#3a0c2c', weapon: 'daggers', blade: '#ffc4dc', tassel: '#F42C56', back: 'cape', backColor: '#5a0c34' },
  },
  {
    id: 'targon', name: '적두', title: '업화 야차', rarity: 'SSR', element: 'fire', cls: 'fighter',
    atk: 1.08, hp: 1.05, def: 1.0, critRate: 0.1, critDmg: 0.55, owned: 'atkPct',
    skill: { name: '화산 연타', cd: 8, target: 'single', hits: 7, coef: 0.58, ramp: 0.09, effects: [{ kind: 'burn', chance: 0.35, dur: 5, val: 0.2 }], vfx: 'flame' },
    lore: '분화구 바닥에서 태어났다는 소문을 부정하지 않는다.',
    look: { base: 'vajra', head: 'horn2', skin: '#d84a28', hair: '#1c1014', cloth: '#3a1410', trim: '#ff9a2a', metal: '#ffb52e', weapon: 'fists', blade: '#ff7a1c', back: 'flags', backColor: '#c8301c' },
  },
  {
    id: 'torben', name: '뇌공', title: '벼락 북잡이', rarity: 'SSR', element: 'light', cls: 'fighter',
    atk: 1.08, hp: 1.02, def: 1.0, critRate: 0.12, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '번개 사슬', cd: 8, target: 'single', hits: 4, coef: 0.8, chain: { count: 3, coef: 0.9 }, buffs: [{ kind: 'haste', val: 0.15, dur: 5 }], vfx: 'lightning' },
    lore: '벼락을 피해 달리다 앞질렀다. 그 뒤로 벼락이 따라다닌다.',
    look: { base: 'dokkaebi', head: 'flame', mask: 'foureyes', skin: '#e8b484', hair: '#ffe25a', cloth: '#2c4ca0', trim: '#ffd60a', hat: '#c8702a', weapon: 'mallet', tassel: '#3a6ad8', back: 'drums', backColor: '#c83a2c' },
  },
  {
    id: 'isolde', name: '설화', title: '백면 구미호', rarity: 'SSR', element: 'water', cls: 'strategist',
    atk: 1.05, hp: 1.0, def: 1.0, critRate: 0.1, critDmg: 0.6, owned: 'skillDmg',
    skill: { name: '만년설', cd: 11, target: 'all', hits: 1, coef: 2.4, effects: [{ kind: 'stun', chance: 0.5, dur: 1.8 }], vfx: 'ice' },
    lore: '여름을 한 번도 본 적이 없다. 보고 싶지 않다고 말한다.',
    look: { base: 'gumiho', head: 'base', skin: '#fbe8e4', hair: '#FFFDF7', cloth: '#2c6cb0', trim: '#2CE6D8', metal: '#bff4ff', weapon: 'fan', blade: '#a8ecff', tassel: '#2CE6D8', back: 'tails', backColor: '#e4f8ff' },
  },
  // ── UR 신화 ────────────────────────
  {
    id: 'silvar', name: '단목', title: '걸어 나온 신단수', rarity: 'UR', element: 'nature', cls: 'guardian',
    atk: 1.05, hp: 1.12, def: 1.1, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '뿌리의 품', cd: 11, target: 'all', hits: 1, coef: 1.2, shield: 0.2, cleanse: true, effects: [{ kind: 'stun', chance: 0.35, dur: 1.5 }], buffs: [{ kind: 'regen', val: 0.02, dur: 6 }], vfx: 'root' },
    lore: '천 년을 서 있었고, 이번에 처음 걸었다.',
    look: { base: 'vajra', head: 'antler', mask: 'beard', skin: '#b88a58', hair: '#7ab84a', cloth: '#3c5a24', trim: '#a8e05a', metal: '#c8e070', hat: '#8a5c30', weapon: 'treeshield', blade: '#b08048', back: 'cape', backColor: '#2c6a34' },
  },
  {
    id: 'reivine', name: '벽라', title: '낙뢰의 심판자', rarity: 'UR', element: 'light', cls: 'swordsman',
    atk: 1.12, hp: 1.0, def: 1.05, critRate: 0.18, critDmg: 0.8, owned: 'atkPct',
    skill: { name: '낙뢰 심판', cd: 9, target: 'all', hits: 3, coef: 1.05, effects: [{ kind: 'defDown', chance: 0.6, dur: 5, val: 0.25 }], buffs: [{ kind: 'sureCrit', val: 0, dur: 2.5 }], vfx: 'lightning' },
    lore: '하늘에서 떨어진 것인지 내려온 것인지, 본인은 답을 피한다.',
    look: { base: 'reaper', head: 'helm', skin: '#fbe4c8', hair: '#fff0b0', cloth: '#f4ecd8', trim: '#ffb81c', metal: '#ffd60a', hat: '#f8d860', weapon: 'wolgeom', blade: '#fff4b8', tassel: '#FFD60A', back: 'wings', backColor: '#ffd84a' },
  },
  {
    id: 'elkarion', name: '해오', title: '삼족오 검선', rarity: 'UR', element: 'fire', cls: 'swordsman',
    atk: 1.12, hp: 1.04, def: 1.02, critRate: 0.16, critDmg: 0.75, owned: 'atkPct',
    skill: { name: '업화 환생', cd: 10, target: 'row', hits: 3, coef: 1.35, revive: 0.35, drain: 0.15, effects: [{ kind: 'burn', chance: 0.8, dur: 5, val: 0.2 }], buffs: [{ kind: 'undying', val: 0, dur: 3.5, self: true }], vfx: 'flame' },
    lore: '일곱 번 죽었고 여덟 번 일어났다. 셈이 맞지 않는 이유는 말해 주지 않는다.',
    look: { base: 'reaper', head: 'samjoko', skin: '#fbd4ac', hair: '#ff6a1c', cloth: '#c0241c', trim: '#ffd24c', metal: '#ffc02e', hat: '#8c1424', weapon: 'sainsword', blade: '#ffc88a', tassel: '#FF5722', back: 'wings', backColor: '#ff5722' },
  },
  {
    id: 'nasra', name: '아라', title: '용궁의 마지막 창', rarity: 'UR', element: 'water', cls: 'fighter',
    atk: 1.1, hp: 1.05, def: 1.0, critRate: 0.15, critDmg: 0.7, owned: 'hpPct',
    skill: { name: '삼중 해일', cd: 8, target: 'all', hits: 4, coef: 0.7, effects: [{ kind: 'slow', chance: 0.5, dur: 4, val: 0.25 }], buffs: [{ kind: 'atkUp', val: 0.2, dur: 5 }], vfx: 'wave' },
    lore: '가라앉은 용궁의 마지막 창잡이. 비가 오면 노래를 부른다.',
    look: { base: 'dokkaebi', head: 'coral', skin: '#f0c8b0', hair: '#1c9cb0', cloth: '#0c6078', trim: '#ffd27a', metal: '#ffd98a', weapon: 'trident', blade: '#a8f8f0', back: 'cape', backColor: '#0c4870' },
  },
  {
    id: 'orpheon', name: '묵현', title: '황천의 책사', rarity: 'UR', element: 'dark', cls: 'strategist',
    atk: 1.12, hp: 1.0, def: 1.0, critRate: 0.12, critDmg: 0.7, owned: 'skillDmg',
    skill: { name: '황천 개방', cd: 10, target: 'all', hits: 4, coef: 0.82, hasten: 1.5, effects: [{ kind: 'silence', chance: 0.6, dur: 3 }, { kind: 'stun', chance: 0.2, dur: 1.5 }], vfx: 'void' },
    lore: '백 수 앞을 읽는다. 읽지 못한 단 한 수 때문에 황천에 떨어졌다.',
    look: { base: 'gumiho', head: 'myeonryu', mask: 'mustache', skin: '#d8cce4', hair: '#241640', cloth: '#2c1850', trim: '#c07aff', metal: '#e0b0ff', hat: '#120c24', weapon: 'scroll', back: 'halo', backColor: '#8a3ad8' },
  },
];

export const HERO_MAP: ReadonlyMap<string, HeroDef> = new Map(HEROES.map((h) => [h.id, h]));

export function getHero(id: string): HeroDef {
  const hero = HERO_MAP.get(id);
  if (!hero) throw new Error(`알 수 없는 영웅: ${id}`);
  return hero;
}

/** 화면에 찍을 이름. 주인공은 플레이어의 닉네임을 쓴다. */
export function heroName(hero: HeroDef, nickname: string): string {
  return hero.leader ? nickname || hero.name : hero.name;
}

/** 소환·결투장에 나오는 동료 전체. 주인공은 빠진다. */
export const COMPANIONS: readonly HeroDef[] = HEROES.filter((h) => !h.leader);

export const SUMMON_POOL = Object.fromEntries(
  RARITIES.map((r) => [r, COMPANIONS.filter((h) => h.rarity === r)]),
) as Record<Rarity, HeroDef[]>;

export const MAX_STAR = 5;
/** ★n → ★n+1에 드는 조각 */
export const STAR_COST: readonly number[] = [20, 50, 100, 200];
/** 출격 능력치 배율. ★5 R(1.75)이 ★1 UR(1.9)을 넘지 않게 잡았다. */
export const STAR_POWER: readonly number[] = [1, 1.15, 1.32, 1.52, 1.75];
/** 보유 효과 배율 */
export const STAR_OWNED: readonly number[] = [1, 1.8, 2.8, 4.2, 6.5];
export const SHARDS_PER_DUPLICATE = 10;
/** ★5 이후에 쌓인 조각 10개를 교환소에서 바꿔 주는 영웅의 정수 */
export const SURPLUS_ESSENCE: Record<Rarity, number> = { N: 1, UC: 2, R: 5, SR: 15, SSR: 60, UR: 250 };

export function starIndex(star: number): number {
  return Math.min(MAX_STAR, Math.max(1, Math.floor(star))) - 1;
}

export function ownedValue(hero: HeroDef, star: number): number {
  const base = RARITY[hero.rarity].owned * (hero.owned === 'critDmg' ? 2 : 1);
  return base * (STAR_OWNED[starIndex(star)] ?? 1);
}

const TARGET_TEXT: Record<SkillDef['target'], string> = {
  single: '적 하나', all: '적 전체', row: '같은 줄의 적', random: '무작위 적', lowest: '체력이 가장 낮은 적',
};

/** 스킬 수치에서 설명을 만들어 데이터와 문구가 어긋나지 않게 한다. */
export function describeSkill(skill: SkillDef): string {
  const parts: string[] = [];
  const pct = (n: number) => `${Math.round(n * 1000) / 10}%`;
  parts.push(`${TARGET_TEXT[skill.target]}에게 공격력 ${pct(skill.coef)} 피해${skill.hits > 1 ? `를 ${skill.hits}회` : ''}`);
  if (skill.crit) parts.push('반드시 치명타');
  if (skill.ramp) parts.push(`타격마다 피해 ${pct(skill.ramp)}씩 증가`);
  if (skill.breakShield) parts.push(`최대 생명력 ${pct(skill.breakShield)}만큼의 보호막을 먼저 파괴`);
  if (skill.dispel) parts.push('적의 보호막과 강화 효과 제거');
  if (skill.execute) parts.push(`생명력 ${pct(skill.execute.under)} 이하인 적에게 피해 +${pct(skill.execute.bonus)}`);
  if (skill.chain) parts.push(`번개가 다른 적 ${skill.chain.count}명에게 튀어 ${pct(skill.chain.coef)} 피해`);
  if (skill.detonate) parts.push(`적에게 걸린 ${STATUS_LABEL[skill.detonate.kind]}의 남은 피해 ${pct(skill.detonate.mult)}를 즉시 폭발`);
  for (const e of skill.effects ?? []) {
    const label = STATUS_LABEL[e.kind];
    const detail = e.kind === 'bleed' || e.kind === 'burn' ? `(초당 ${pct(e.val ?? 0)})` : e.kind === 'mark' ? `(받는 피해 +${pct(e.val ?? 0)})` : e.val ? `(${pct(e.val)})` : '';
    parts.push(`${pct(e.chance)} 확률로 ${label} ${e.dur}초${detail}`);
  }
  if (skill.drain) parts.push(`준 피해의 ${pct(skill.drain)}만큼 흡혈`);
  if (skill.reset) parts.push('이 기술로 적을 쓰러뜨리면 바로 다시 사용');
  if (skill.revive) parts.push(`쓰러진 아군 하나를 생명력 ${pct(skill.revive)}로 부활`);
  if (skill.shield) parts.push(`아군 전체에 자신의 최대 생명력 ${pct(skill.shield)} 보호막`);
  if (skill.guardOne) parts.push(`가장 위험한 아군 하나에게 자신의 최대 생명력 ${pct(skill.guardOne)} 보호막`);
  if (skill.heal) parts.push(`아군 전체를 자신의 최대 생명력 ${pct(skill.heal)}만큼 회복`);
  if (skill.cleanse) parts.push('아군 전체의 해로운 상태 제거');
  if (skill.hasten) parts.push(`아군 전체의 스킬 대기 시간 ${skill.hasten}초 단축`);
  for (const b of skill.buffs ?? []) {
    const who = b.self ? '자신에게' : '아군 전체에';
    if (b.kind === 'regen') parts.push(`${b.self ? '자신' : '아군 전체'} 초당 생명력 ${pct(b.val)} 재생 ${b.dur}초`);
    else parts.push(`${who} ${STATUS_LABEL[b.kind]}${b.val > 0 ? ` ${pct(b.val)}` : ''} ${b.dur}초`);
  }
  return parts.join('. ') + '.';
}
