import type { ClassId } from './classes';
import type { ElementId } from './elements';
import type { ModKey } from './mods';

export type Rarity = 'N' | 'UC' | 'R' | 'SR' | 'SSR' | 'UR';

export const RARITIES: readonly Rarity[] = ['N', 'UC', 'R', 'SR', 'SSR', 'UR'];
/** 등급 서열. 0이 가장 낮다. */
export const rarityRank = (r: Rarity): number => RARITIES.indexOf(r);

export const RARITY: Record<Rarity, { name: string; label: string; color: string; deep: string; power: number; owned: number }> = {
  // power: 출격 능력치 배율, owned: ★1 보유 효과 기준값
  N: { name: 'N', label: '일반', color: '#a9a2a6', deep: '#312c33', power: 0.72, owned: 0.004 },
  UC: { name: 'UC', label: '고급', color: '#7fbf6a', deep: '#22361e', power: 0.86, owned: 0.007 },
  R: { name: 'R', label: '희귀', color: '#5ea8e0', deep: '#17344d', power: 1, owned: 0.012 },
  SR: { name: 'SR', label: '영웅', color: '#b583ea', deep: '#3b2356', power: 1.22, owned: 0.022 },
  SSR: { name: 'SSR', label: '전설', color: '#f0b849', deep: '#5a3a0c', power: 1.52, owned: 0.04 },
  UR: { name: 'UR', label: '신화', color: '#ff4d5e', deep: '#5e1022', power: 1.9, owned: 0.07 },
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

export type HairStyle = 'short' | 'long' | 'spiky' | 'bob' | 'ponytail' | 'bald' | 'twin' | 'wild';
export type HeadGear =
  | 'none' | 'helm' | 'hood' | 'crown' | 'horns' | 'witchhat' | 'mushroom' | 'halo' | 'bandana'
  | 'antlers' | 'mask' | 'circlet' | 'ember' | 'strawhat' | 'goggles' | 'visor' | 'plume' | 'tophat' | 'hornhelm';
export type WeaponKind =
  | 'sword' | 'greatsword' | 'towershield' | 'axes' | 'trident' | 'staff' | 'book' | 'fists'
  | 'katana' | 'rapier' | 'hammer' | 'shovel' | 'match' | 'candle' | 'orb' | 'woodaxe' | 'lance'
  | 'halberd' | 'bomb' | 'daggers' | 'flail' | 'scythe' | 'harpoon' | 'bucket' | 'poker'
  | 'dagger' | 'mace' | 'runeblade' | 'spear';
/** 등 뒤에 지는 것 */
export type BackGear = 'wings' | 'pack' | 'banner' | 'quiver';

export interface HeroLook {
  skin: string;
  hair: string;
  hairStyle: HairStyle;
  armor: string;
  trim: string;
  cape?: string;
  head: HeadGear;
  weapon: WeaponKind;
  metal?: string;
  beard?: string;
  bulky?: boolean;
  robe?: boolean;
  back?: BackGear;
  // ── 아래는 장비 외형(data/skins.ts)이 쓴다. 없으면 metal·trim을 따른다.
  /** 무기 날과 자루 장식 */
  bladeMetal?: string;
  bladeTrim?: string;
  /** 투구 */
  headMetal?: string;
  headTrim?: string;
  /** 갑옷 겉면 무늬 */
  mail?: 'plate' | 'chain' | 'scale' | 'mantle';
  /** 망토 끝단과 깃 장식 */
  capeTrim?: string;
  /** 무기에서 새는 빛 */
  glow?: string;
  /** 무기·갑옷 장식의 화려함. 등급 번호와 같다 */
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
    id: LEADER_ID, name: '이름 없는 기사', title: '잿불의 계승자', rarity: 'R', element: 'fire', cls: 'swordsman', leader: true,
    atk: 1.05, hp: 1.1, def: 1.05, critRate: 0.12, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '불씨 가르기', cd: 7, target: 'row', hits: 2, coef: 1.7, effects: [{ kind: 'burn', chance: 0.7, dur: 4, val: 0.18 }], vfx: 'flame' },
    lore: '꺼진 왕국의 마지막 화로에서 불씨 하나를 훔쳐 나왔다. 그 불이 아직 꺼지지 않았다.',
    look: { skin: '#f0c7a0', hair: '#c9402a', hairStyle: 'wild', armor: '#3a3340', trim: '#ff8a3d', cape: '#8c2a1e', head: 'ember', weapon: 'sword', metal: '#ffb35c' },
  },
  // ── N 일반 ────────────────────────
  {
    id: 'gildo', name: '길도', title: '성문 보초', rarity: 'N', element: 'light', cls: 'guardian',
    atk: 1.0, hp: 0.98, def: 1.05, critRate: 0.04, critDmg: 0.5, owned: 'defPct',
    skill: { name: '창 막아서기', cd: 12, target: 'single', hits: 1, coef: 1.1, buffs: [{ kind: 'taunt', val: 0, dur: 3, self: true }], vfx: 'slash' },
    lore: '교대가 오지 않은 지 삼 년째다. 아직 근무 중이라고 우긴다.',
    look: { skin: '#edc6a2', hair: '#6b5a44', hairStyle: 'short', armor: '#7d8087', trim: '#b9a36a', head: 'helm', weapon: 'halberd', metal: '#b8bcc4', back: 'banner' },
  },
  {
    id: 'seni', name: '세니', title: '허수아비 검사', rarity: 'N', element: 'nature', cls: 'swordsman',
    atk: 1.0, hp: 1.0, def: 0.95, critRate: 0.07, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '어깨너머 검술', cd: 9, target: 'single', hits: 3, coef: 0.42, ramp: 0.35, vfx: 'slash' },
    lore: '허수아비를 상대로 천 번 이겼다.',
    look: { skin: '#f0cfae', hair: '#a9823f', hairStyle: 'ponytail', armor: '#6f7f52', trim: '#cbbf87', head: 'none', weapon: 'sword', metal: '#a8a49a' },
  },
  {
    id: 'ben', name: '벤', title: '탈영병', rarity: 'N', element: 'dark', cls: 'swordsman',
    atk: 1.02, hp: 0.95, def: 1.0, critRate: 0.08, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '도망치며 베기', cd: 9, target: 'lowest', hits: 1, coef: 1.5, execute: { under: 0.4, bonus: 0.6 }, vfx: 'slash' },
    lore: '도망친 날의 날씨를 정확히 기억한다. 맑았다.',
    look: { skin: '#d9b493', hair: '#4d4650', hairStyle: 'spiky', armor: '#4b4a58', trim: '#8d8798', head: 'bandana', weapon: 'sword', metal: '#9a97a4', back: 'quiver' },
  },
  {
    id: 'pik', name: '피크', title: '숯장수', rarity: 'N', element: 'fire', cls: 'fighter',
    atk: 1.0, hp: 1.0, def: 0.95, critRate: 0.06, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '달군 부지깽이', cd: 9, target: 'single', hits: 2, coef: 0.75, effects: [{ kind: 'burn', chance: 0.4, dur: 4, val: 0.1 }], vfx: 'flame' },
    lore: '얼굴의 검댕은 씻어도 지워지지 않는다. 씻은 적은 없다.',
    look: { skin: '#b98a6a', hair: '#2c2424', hairStyle: 'bald', armor: '#5a3a32', trim: '#c9764a', head: 'bandana', weapon: 'poker', beard: '#2c2424', bulky: true },
  },
  {
    id: 'rat', name: '라트', title: '하수구 도굴꾼', rarity: 'N', element: 'water', cls: 'fighter',
    atk: 1.03, hp: 0.95, def: 0.95, critRate: 0.08, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '언 구정물 끼얹기', cd: 10, target: 'random', hits: 3, coef: 0.5, effects: [{ kind: 'slow', chance: 0.4, dur: 3, val: 0.2 }], vfx: 'ice' },
    lore: '금니가 많은 도시일수록 하수구가 깊다고 믿는다.',
    look: { skin: '#c7b299', hair: '#5a6a6e', hairStyle: 'wild', armor: '#3f5456', trim: '#8fa7a2', head: 'goggles', weapon: 'axes', back: 'pack' },
  },
  {
    id: 'mari', name: '마리', title: '우물지기', rarity: 'N', element: 'water', cls: 'strategist',
    atk: 0.95, hp: 1.02, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '얼음물 한 바가지', cd: 12, target: 'all', hits: 1, coef: 0.4, heal: 0.08, vfx: 'wave' },
    lore: '우물이 마르던 날 처음 마을을 나섰다.',
    look: { skin: '#f3d6be', hair: '#7a5236', hairStyle: 'twin', armor: '#5b7f98', trim: '#dbe6ea', head: 'none', weapon: 'bucket', metal: '#8fb9cf', robe: true },
  },
  {
    id: 'tomi', name: '토미', title: '횃불잡이', rarity: 'N', element: 'fire', cls: 'strategist',
    atk: 1.02, hp: 0.95, def: 0.95, critRate: 0.06, critDmg: 0.5, owned: 'defPct',
    skill: { name: '횃불 휘두르기', cd: 11, target: 'all', hits: 1, coef: 0.6, effects: [{ kind: 'atkDown', chance: 0.4, dur: 4, val: 0.12 }], vfx: 'flame' },
    lore: '어둠이 무서워 횃불을 들었다. 지금은 횃불이 조금 무섭다.',
    look: { skin: '#f1cba6', hair: '#c97a3a', hairStyle: 'short', armor: '#6a4a3a', trim: '#e6b873', head: 'bandana', weapon: 'match', robe: true },
  },
  // ── UC 고급 ────────────────────────
  {
    id: 'dolsoe', name: '돌쇠', title: '마을 장정', rarity: 'UC', element: 'nature', cls: 'guardian',
    atk: 0.95, hp: 1.02, def: 1.0, critRate: 0.04, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '몸으로 막기', cd: 11, target: 'single', hits: 1, coef: 1.0, guardOne: 0.28, vfx: 'quake' },
    lore: '삽 한 자루로 마을 어귀를 지켰다. 품삯은 감자였다.',
    look: { skin: '#e2b188', hair: '#3f2d22', hairStyle: 'short', armor: '#8a7a55', trim: '#d9c79a', head: 'strawhat', weapon: 'shovel', bulky: true },
  },
  {
    id: 'hilda', name: '힐다', title: '여관 문지기', rarity: 'UC', element: 'fire', cls: 'guardian',
    atk: 1.02, hp: 1.02, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '문 닫을 시간', cd: 11, target: 'row', hits: 1, coef: 1.1, shield: 0.06, effects: [{ kind: 'atkDown', chance: 0.6, dur: 4, val: 0.2 }], vfx: 'quake' },
    lore: '취객 백이십 명을 하룻밤에 재웠다. 전부 주먹으로.',
    look: { skin: '#efc3a0', hair: '#b7472f', hairStyle: 'ponytail', armor: '#7a4a3a', trim: '#e8c07a', head: 'none', weapon: 'towershield', metal: '#a36a48', bulky: true },
  },
  {
    id: 'kori', name: '코리', title: '빙판 결투사', rarity: 'UC', element: 'water', cls: 'swordsman',
    atk: 1.05, hp: 0.97, def: 0.95, critRate: 0.12, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '미끄러지는 찌르기', cd: 8, target: 'single', hits: 3, coef: 0.65, buffs: [{ kind: 'haste', val: 0.35, dur: 4, self: true }], vfx: 'ice' },
    lore: '얼음 위에서만 진 적이 없다.',
    look: { skin: '#f4ddce', hair: '#a9d3e6', hairStyle: 'bob', armor: '#4c6f8c', trim: '#e6f3f8', head: 'mask', weapon: 'rapier', metal: '#cfe8f4' },
  },
  {
    id: 'lino', name: '리노', title: '들개 사냥꾼', rarity: 'UC', element: 'nature', cls: 'fighter',
    atk: 1.05, hp: 1.0, def: 0.95, critRate: 0.1, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '사냥 본능', cd: 8, target: 'single', hits: 4, coef: 0.5, buffs: [{ kind: 'atkUp', val: 0.25, dur: 5, self: true }], vfx: 'slash' },
    lore: '들개 서른 마리를 길들이고 서른한 마리째에게 물렸다.',
    look: { skin: '#cf9d74', hair: '#5a6b3a', hairStyle: 'wild', armor: '#6b5236', trim: '#a9b86a', head: 'horns', weapon: 'woodaxe' },
  },
  {
    id: 'pell', name: '펠', title: '벼락 종지기', rarity: 'UC', element: 'light', cls: 'fighter',
    atk: 1.0, hp: 1.08, def: 1.02, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '정오의 타종', cd: 10, target: 'all', hits: 1, coef: 0.75, effects: [{ kind: 'stun', chance: 0.18, dur: 0.8 }], vfx: 'lightning' },
    lore: '종이 벼락에 떨어진 뒤로는 망치만 들고 다닌다. 시간은 여전히 정확하다.',
    look: { skin: '#e9c39c', hair: '#d8d0c0', hairStyle: 'short', armor: '#9a8660', trim: '#f0dba0', head: 'none', weapon: 'hammer', beard: '#d8d0c0', bulky: true },
  },
  {
    id: 'ceda', name: '세다', title: '약초꾼', rarity: 'UC', element: 'nature', cls: 'strategist',
    atk: 0.95, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '쓴 약 달이기', cd: 11, target: 'all', hits: 1, coef: 0.4, heal: 0.1, cleanse: true, vfx: 'root' },
    lore: '쓸수록 잘 듣는다고 한다. 본인은 절대 마시지 않는다.',
    look: { skin: '#e6c3a0', hair: '#7a8f52', hairStyle: 'long', armor: '#5f6f45', trim: '#d9e0a8', head: 'hood', weapon: 'staff', metal: '#a5c86a', robe: true },
  },
  {
    id: 'nokt', name: '녹트', title: '금서 필경사', rarity: 'UC', element: 'dark', cls: 'strategist',
    atk: 1.05, hp: 0.96, def: 0.96, critRate: 0.08, critDmg: 0.55, owned: 'skillDmg',
    skill: { name: '잘못 읽은 주문', cd: 10, target: 'all', hits: 2, coef: 0.42, dispel: true, effects: [{ kind: 'silence', chance: 0.25, dur: 1.5 }], vfx: 'void' },
    lore: '베껴 쓰다 보니 외웠고, 외우다 보니 들렸다.',
    look: { skin: '#d9cbd6', hair: '#4a3a6a', hairStyle: 'bob', armor: '#3a3052', trim: '#a88fd6', head: 'circlet', weapon: 'book', metal: '#c9b3f0', robe: true },
  },
  // ── R 희귀 ────────────────────────
  {
    id: 'bronte', name: '브론테', title: '화산재 방패병', rarity: 'R', element: 'fire', cls: 'guardian',
    atk: 1.02, hp: 1.03, def: 1.02, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '달아오른 갑주', cd: 10, target: 'single', hits: 1, coef: 1.2, buffs: [{ kind: 'taunt', val: 0, dur: 3.5, self: true }, { kind: 'thorns', val: 0.3, dur: 5, self: true }], vfx: 'flame' },
    lore: '갑옷이 식은 적이 없다. 겨울마다 부대에서 가장 인기가 많았다.',
    look: { skin: '#a8714f', hair: '#4a2a22', hairStyle: 'short', armor: '#6a3a34', trim: '#ff9a4a', head: 'plume', weapon: 'towershield', metal: '#7d6a68', bulky: true },
  },
  {
    id: 'os', name: '오스', title: '묘지기', rarity: 'R', element: 'dark', cls: 'guardian',
    atk: 1.0, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '흙 덮기', cd: 9, target: 'single', hits: 2, coef: 1.1, shield: 0.1, effects: [{ kind: 'silence', chance: 0.6, dur: 2.5 }], vfx: 'void' },
    lore: '묻은 사람의 이름을 전부 기억한다. 자기 이름은 가끔 잊는다.',
    look: { skin: '#c9c0b0', hair: '#4a4650', hairStyle: 'short', armor: '#3c3a46', trim: '#8a7f68', cape: '#2a2833', head: 'hood', weapon: 'scythe', bulky: true },
  },
  {
    id: 'ryu', name: '류', title: '살얼음 검객', rarity: 'R', element: 'water', cls: 'swordsman',
    atk: 1.0, hp: 1.0, def: 1.0, critRate: 0.12, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '살얼음 베기', cd: 7, target: 'single', hits: 3, coef: 0.95, effects: [{ kind: 'defDown', chance: 0.6, dur: 4, val: 0.2 }], vfx: 'ice' },
    lore: '나룻배 삯 대신 결투를 받는다. 아직 배를 잃은 적은 없다.',
    look: { skin: '#e8bf98', hair: '#22303e', hairStyle: 'ponytail', armor: '#2e5168', trim: '#dfe9ec', head: 'strawhat', weapon: 'katana' },
  },
  {
    id: 'abel', name: '아벨', title: '순찰 기사', rarity: 'R', element: 'light', cls: 'swordsman',
    atk: 1.0, hp: 1.03, def: 1.03, critRate: 0.08, critDmg: 0.5, owned: 'defPct',
    skill: { name: '정석 자세', cd: 9, target: 'single', hits: 2, coef: 1.0, buffs: [{ kind: 'counterUp', val: 0.4, dur: 6, self: true }, { kind: 'defUp', val: 0.2, dur: 6, self: true }], vfx: 'slash' },
    lore: '순찰 일지를 하루도 거르지 않았다. 나라가 망한 날도 썼다.',
    look: { skin: '#f0cba8', hair: '#c9a96a', hairStyle: 'short', armor: '#8a93a3', trim: '#e2c878', cape: '#5a4a6a', head: 'helm', weapon: 'sword', metal: '#d6dbe4' },
  },
  {
    id: 'bran', name: '브란', title: '벌목꾼', rarity: 'R', element: 'nature', cls: 'fighter',
    atk: 1.0, hp: 1.1, def: 1.0, critRate: 0.06, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '장작 패기', cd: 7, target: 'single', hits: 4, coef: 0.74, breakShield: 0.12, vfx: 'quake' },
    lore: '나무만 벤다. 그것이 나무처럼 생겼다면 무엇이든.',
    look: { skin: '#e0ab80', hair: '#8a4a26', hairStyle: 'short', armor: '#9b3b30', trim: '#3a2a22', head: 'none', weapon: 'woodaxe', beard: '#8a4a26', bulky: true },
  },
  {
    id: 'moro', name: '모로', title: '빙해 작살잡이', rarity: 'R', element: 'water', cls: 'fighter',
    atk: 1.04, hp: 1.02, def: 0.98, critRate: 0.08, critDmg: 0.55, owned: 'atkPct',
    skill: { name: '작살 던지기', cd: 8, target: 'lowest', hits: 2, coef: 1.05, effects: [{ kind: 'mark', chance: 0.85, dur: 5, val: 0.15 }], vfx: 'wave' },
    lore: '고래를 놓친 뒤로 바다를 떠났다. 고래는 아직 살아 있다.',
    look: { skin: '#a06f4e', hair: '#1f2c36', hairStyle: 'bald', armor: '#35586a', trim: '#c9d8dc', head: 'bandana', weapon: 'harpoon', metal: '#b9cbd2', beard: '#1f2c36' },
  },
  {
    id: 'pina', name: '피나', title: '성냥팔이 술사', rarity: 'R', element: 'fire', cls: 'strategist',
    atk: 1.05, hp: 0.95, def: 0.95, critRate: 0.08, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '마지막 한 개비', cd: 8, target: 'all', hits: 1, coef: 1.15, detonate: { kind: 'burn', mult: 0.8 }, effects: [{ kind: 'burn', chance: 0.6, dur: 4, val: 0.16 }], vfx: 'flame' },
    lore: '한 개비에 은화 한 닢. 불이 붙은 다음 일은 책임지지 않는다.',
    look: { skin: '#f4d3b4', hair: '#e8a24c', hairStyle: 'bob', armor: '#7a3b3b', trim: '#f0d2a0', head: 'hood', weapon: 'match', robe: true },
  },
  {
    id: 'serafin', name: '세라핀', title: '벼락불 견습사제', rarity: 'R', element: 'light', cls: 'strategist',
    atk: 0.92, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '작은 기도', cd: 9, target: 'all', hits: 1, coef: 0.75, heal: 0.15, buffs: [{ kind: 'regen', val: 0.015, dur: 5 }], vfx: 'beam' },
    lore: '벼락이 붙여 준 촛불을 꺼뜨리지 않고 들고 다닌다. 기도문은 절반만 외운다.',
    look: { skin: '#f7dcc6', hair: '#b98a5a', hairStyle: 'bob', armor: '#e9e1cf', trim: '#c99a3f', head: 'hood', weapon: 'candle', robe: true },
  },
  // ── SR 영웅 ────────────────────────
  {
    id: 'volkan', name: '볼칸', title: '화로지기', rarity: 'SR', element: 'fire', cls: 'guardian',
    atk: 1.1, hp: 1.0, def: 1.05, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '용광로 방벽', cd: 10, target: 'all', hits: 1, coef: 0.9, shield: 0.16, effects: [{ kind: 'burn', chance: 0.5, dur: 4, val: 0.14 }], vfx: 'flame' },
    lore: '왕궁 대장간의 불을 서른 해 지켰다. 방패도 직접 녹여 만들었다.',
    look: { skin: '#c98a63', hair: '#3a2a26', hairStyle: 'bald', armor: '#5b3a2c', trim: '#e2873c', head: 'none', weapon: 'towershield', metal: '#a5583a', beard: '#b7532c', bulky: true },
  },
  {
    id: 'greta', name: '그레타', title: '서리방패', rarity: 'SR', element: 'water', cls: 'guardian',
    atk: 0.95, hp: 1.08, def: 1.05, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '빙벽 돌진', cd: 9, target: 'row', hits: 1, coef: 1.5, shield: 0.12, effects: [{ kind: 'stun', chance: 0.55, dur: 1.5 }], vfx: 'ice' },
    lore: '북쪽 관문에서 혼자 사흘을 버텼다. 지원군은 오지 않았다.',
    look: { skin: '#f2d5c4', hair: '#d8e6ee', hairStyle: 'twin', armor: '#40607c', trim: '#c7e4f2', head: 'none', weapon: 'towershield', metal: '#8fc4de' },
  },
  {
    id: 'hayak', name: '하야크', title: '바람 떠돌이', rarity: 'SR', element: 'nature', cls: 'swordsman',
    atk: 1.05, hp: 0.98, def: 0.95, critRate: 0.18, critDmg: 0.55, owned: 'critDmg',
    skill: { name: '잎새 일섬', cd: 7, target: 'lowest', hits: 1, coef: 2.6, crit: true, effects: [{ kind: 'bleed', chance: 0.8, dur: 4, val: 0.16 }], vfx: 'slash' },
    lore: '이름 있는 검은 전부 팔았다. 지금 든 것은 이름이 없다.',
    look: { skin: '#dcae84', hair: '#4d5b34', hairStyle: 'ponytail', armor: '#465a3a', trim: '#d8cf9a', cape: '#6d7c48', head: 'bandana', weapon: 'katana' },
  },
  {
    id: 'serak', name: '세라크', title: '그림자 암살자', rarity: 'SR', element: 'dark', cls: 'swordsman',
    atk: 1.08, hp: 0.94, def: 0.92, critRate: 0.18, critDmg: 0.65, owned: 'critDmg',
    skill: { name: '두 번째 그림자', cd: 8, target: 'lowest', hits: 2, coef: 1.35, execute: { under: 0.35, bonus: 0.8 }, reset: true, vfx: 'void' },
    lore: '의뢰서에 자기 이름이 적힌 날 은퇴했다. 의뢰는 아직 유효하다.',
    look: { skin: '#b9a7b8', hair: '#1f1a2c', hairStyle: 'short', armor: '#2a2438', trim: '#8f6ad0', cape: '#191426', head: 'mask', weapon: 'daggers', metal: '#c9bfe6' },
  },
  {
    id: 'kaz', name: '카즈', title: '번개 권사', rarity: 'SR', element: 'light', cls: 'fighter',
    atk: 1.04, hp: 1.0, def: 0.98, critRate: 0.14, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '벼락 난무', cd: 7, target: 'random', hits: 6, coef: 0.58, buffs: [{ kind: 'haste', val: 0.4, dur: 5, self: true }], vfx: 'lightning' },
    lore: '사막 투기장 구십구 연승. 백 번째 상대를 찾아 나왔다.',
    look: { skin: '#a8703f', hair: '#f1e3b6', hairStyle: 'spiky', armor: '#c89a4a', trim: '#5a3a1e', head: 'goggles', weapon: 'fists', metal: '#e8c26a' },
  },
  {
    id: 'rowen', name: '로웬', title: '쌍도끼 사냥꾼', rarity: 'SR', element: 'dark', cls: 'fighter',
    atk: 1.08, hp: 0.98, def: 0.92, critRate: 0.14, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '피의 추적', cd: 7, target: 'lowest', hits: 5, coef: 0.66, drain: 0.3, effects: [{ kind: 'bleed', chance: 0.7, dur: 5, val: 0.12 }], vfx: 'blood' },
    lore: '사냥감이 남긴 피 냄새로 날짜를 센다.',
    look: { skin: '#caa083', hair: '#6a3f5e', hairStyle: 'wild', armor: '#3b2a40', trim: '#a56bc4', head: 'bandana', weapon: 'axes' },
  },
  {
    id: 'doto', name: '도토', title: '버섯 드루이드', rarity: 'SR', element: 'nature', cls: 'strategist',
    atk: 0.95, hp: 1.1, def: 1.05, critRate: 0.06, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '포자 안개', cd: 9, target: 'all', hits: 2, coef: 0.65, heal: 0.16, effects: [{ kind: 'silence', chance: 0.5, dur: 2.5 }], vfx: 'root' },
    lore: '숲이 하는 말을 듣는다. 대부분은 불평이다.',
    look: { skin: '#f3d8b6', hair: '#e7dcc4', hairStyle: 'bob', armor: '#6b7a44', trim: '#f0e2bf', head: 'mushroom', weapon: 'staff', metal: '#d65a4a', robe: true, back: 'pack' },
  },
  {
    id: 'rubio', name: '루비오', title: '화약 연금술사', rarity: 'SR', element: 'fire', cls: 'strategist',
    atk: 1.05, hp: 0.96, def: 0.95, critRate: 0.08, critDmg: 0.55, owned: 'skillDmg',
    skill: { name: '불꽃놀이 재고 처분', cd: 9, target: 'all', hits: 2, coef: 0.78, breakShield: 0.2, effects: [{ kind: 'defDown', chance: 0.7, dur: 4, val: 0.18 }], vfx: 'flame' },
    lore: '눈썹은 세 번째 실험 때 사라졌다. 실험은 성공이라고 기록했다.',
    look: { skin: '#f0c9a4', hair: '#e0562f', hairStyle: 'spiky', armor: '#5a2a4a', trim: '#ffd05a', head: 'tophat', weapon: 'bomb', metal: '#4a3a4e', robe: true, back: 'pack' },
  },
  // ── SSR 전설 ────────────────────────
  {
    id: 'arden', name: '아르덴', title: '뇌명 성기사', rarity: 'SSR', element: 'light', cls: 'guardian',
    atk: 1.05, hp: 1.05, def: 1.1, critRate: 0.08, critDmg: 0.5, owned: 'defPct',
    skill: { name: '뇌명의 서약', cd: 10, target: 'random', hits: 3, coef: 0.9, shield: 0.18, buffs: [{ kind: 'defUp', val: 0.25, dur: 6 }], vfx: 'beam' },
    lore: '지킬 왕이 없는 기사단의 마지막 단원. 서약은 여전히 유효하다.',
    look: { skin: '#f3d3b5', hair: '#e6e0d2', hairStyle: 'short', armor: '#c9ced8', trim: '#f2cd6a', cape: '#3d4c7a', head: 'helm', weapon: 'lance', metal: '#eef2f8' },
  },
  {
    id: 'morkan', name: '모르칸', title: '흑철 요새', rarity: 'SSR', element: 'dark', cls: 'guardian',
    atk: 1.0, hp: 1.1, def: 1.12, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '닫힌 성문', cd: 11, target: 'single', hits: 2, coef: 1.0, buffs: [{ kind: 'taunt', val: 0, dur: 4, self: true }, { kind: 'undying', val: 0, dur: 3, self: true }, { kind: 'thorns', val: 0.4, dur: 4, self: true }], vfx: 'void' },
    lore: '갑옷 안을 본 사람은 없다. 비었다는 소문만 무성하다.',
    look: { skin: '#8d8494', hair: '#2b2533', hairStyle: 'bald', armor: '#24212c', trim: '#a24bd0', cape: '#3a1c4e', head: 'visor', weapon: 'flail', metal: '#3b3746', bulky: true },
  },
  {
    id: 'belisa', name: '벨리사', title: '흑장미 검무희', rarity: 'SSR', element: 'dark', cls: 'swordsman',
    atk: 1.08, hp: 0.95, def: 0.95, critRate: 0.22, critDmg: 0.7, owned: 'critDmg',
    skill: { name: '장미 폭풍', cd: 8, target: 'random', hits: 6, coef: 0.7, detonate: { kind: 'bleed', mult: 0.7 }, effects: [{ kind: 'bleed', chance: 0.5, dur: 5, val: 0.15 }], vfx: 'blood' },
    lore: '무대에서 은퇴한 적 없다. 관객이 살아 돌아가지 못할 뿐이다.',
    look: { skin: '#f1d6d0', hair: '#2a1a2e', hairStyle: 'twin', armor: '#5a1838', trim: '#e0567a', cape: '#2b0f22', head: 'mask', weapon: 'rapier', metal: '#e9b8c6' },
  },
  {
    id: 'targon', name: '타르곤', title: '용암 주먹', rarity: 'SSR', element: 'fire', cls: 'fighter',
    atk: 1.08, hp: 1.05, def: 1.0, critRate: 0.1, critDmg: 0.55, owned: 'atkPct',
    skill: { name: '화산 연타', cd: 8, target: 'single', hits: 7, coef: 0.58, ramp: 0.09, effects: [{ kind: 'burn', chance: 0.35, dur: 5, val: 0.2 }], vfx: 'flame' },
    lore: '분화구 바닥에서 태어났다는 소문을 부정하지 않는다.',
    look: { skin: '#b56b4a', hair: '#2b1b1b', hairStyle: 'spiky', armor: '#472019', trim: '#ff6a2a', head: 'horns', weapon: 'fists', metal: '#ff7a2f', bulky: true },
  },
  {
    id: 'torben', name: '토르벤', title: '뇌격 투사', rarity: 'SSR', element: 'light', cls: 'fighter',
    atk: 1.08, hp: 1.02, def: 1.0, critRate: 0.12, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '번개 사슬', cd: 8, target: 'single', hits: 4, coef: 0.8, chain: { count: 3, coef: 0.9 }, buffs: [{ kind: 'haste', val: 0.15, dur: 5 }], vfx: 'lightning' },
    lore: '벼락을 피해 달리다 앞질렀다. 그 뒤로 벼락이 따라다닌다.',
    look: { skin: '#e3b48c', hair: '#ffe27a', hairStyle: 'wild', armor: '#2f4f8a', trim: '#ffe27a', head: 'horns', weapon: 'hammer', metal: '#bcd4ff', beard: '#ffe27a', bulky: true, back: 'quiver' },
  },
  {
    id: 'isolde', name: '이졸데', title: '빙벽의 마녀', rarity: 'SSR', element: 'water', cls: 'strategist',
    atk: 1.05, hp: 1.0, def: 1.0, critRate: 0.1, critDmg: 0.6, owned: 'skillDmg',
    skill: { name: '절대영도', cd: 11, target: 'all', hits: 1, coef: 2.4, effects: [{ kind: 'stun', chance: 0.5, dur: 1.8 }], vfx: 'ice' },
    lore: '여름을 한 번도 본 적이 없다. 보고 싶지 않다고 말한다.',
    look: { skin: '#eee0ea', hair: '#9fc4ea', hairStyle: 'long', armor: '#2c3f78', trim: '#cfe6ff', head: 'witchhat', weapon: 'staff', metal: '#a9e2ff', robe: true },
  },
  // ── UR 신화 ────────────────────────
  {
    id: 'silvar', name: '실바르', title: '세계수의 수호자', rarity: 'UR', element: 'nature', cls: 'guardian',
    atk: 1.05, hp: 1.12, def: 1.1, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '뿌리의 품', cd: 11, target: 'all', hits: 1, coef: 1.2, shield: 0.2, cleanse: true, effects: [{ kind: 'stun', chance: 0.35, dur: 1.5 }], buffs: [{ kind: 'regen', val: 0.02, dur: 6 }], vfx: 'root' },
    lore: '천 년을 서 있었고, 이번에 처음 걸었다.',
    look: { skin: '#b98d62', hair: '#5d7f34', hairStyle: 'wild', armor: '#4c3a24', trim: '#a5d15f', cape: '#2f4a20', head: 'antlers', weapon: 'towershield', metal: '#6d8f3c', beard: '#6f9440', bulky: true },
  },
  {
    id: 'reivine', name: '레이바인', title: '천공의 심판자', rarity: 'UR', element: 'light', cls: 'swordsman',
    atk: 1.12, hp: 1.0, def: 1.05, critRate: 0.18, critDmg: 0.8, owned: 'atkPct',
    skill: { name: '낙뢰 심판', cd: 9, target: 'all', hits: 3, coef: 1.05, effects: [{ kind: 'defDown', chance: 0.6, dur: 5, val: 0.25 }], buffs: [{ kind: 'sureCrit', val: 0, dur: 2.5 }], vfx: 'lightning' },
    lore: '하늘에서 떨어진 것인지 내려온 것인지, 본인은 답을 피한다.',
    look: { skin: '#f8e2cc', hair: '#fff0b8', hairStyle: 'long', armor: '#f1ead9', trim: '#e2a93c', cape: '#d8b45a', head: 'halo', weapon: 'greatsword', metal: '#fff3c4', back: 'wings' },
  },
  {
    id: 'elkarion', name: '엘카리온', title: '불사조 검성', rarity: 'UR', element: 'fire', cls: 'swordsman',
    atk: 1.12, hp: 1.04, def: 1.02, critRate: 0.16, critDmg: 0.75, owned: 'atkPct',
    skill: { name: '재의 귀환', cd: 10, target: 'row', hits: 3, coef: 1.35, revive: 0.35, drain: 0.15, effects: [{ kind: 'burn', chance: 0.8, dur: 5, val: 0.2 }], buffs: [{ kind: 'undying', val: 0, dur: 3.5, self: true }], vfx: 'flame' },
    lore: '일곱 번 죽었고 여덟 번 일어났다. 셈이 맞지 않는 이유는 말해 주지 않는다.',
    look: { skin: '#f6d2b0', hair: '#ff7a2f', hairStyle: 'long', armor: '#8a1f2a', trim: '#ffc95a', cape: '#c23a1c', head: 'circlet', weapon: 'greatsword', metal: '#ffb060', back: 'wings' },
  },
  {
    id: 'nasra', name: '나스라', title: '빙해의 창', rarity: 'UR', element: 'water', cls: 'fighter',
    atk: 1.1, hp: 1.05, def: 1.0, critRate: 0.15, critDmg: 0.7, owned: 'hpPct',
    skill: { name: '삼중 해일', cd: 8, target: 'all', hits: 4, coef: 0.7, effects: [{ kind: 'slow', chance: 0.5, dur: 4, val: 0.25 }], buffs: [{ kind: 'atkUp', val: 0.2, dur: 5 }], vfx: 'wave' },
    lore: '가라앉은 도시의 마지막 창병. 비가 오면 노래를 부른다.',
    look: { skin: '#8f5f48', hair: '#2fa8b8', hairStyle: 'long', armor: '#125a6e', trim: '#ffd27a', cape: '#0d3f58', head: 'circlet', weapon: 'trident', metal: '#ffd98a' },
  },
  {
    id: 'orpheon', name: '오르페온', title: '심연의 책략가', rarity: 'UR', element: 'dark', cls: 'strategist',
    atk: 1.12, hp: 1.0, def: 1.0, critRate: 0.12, critDmg: 0.7, owned: 'skillDmg',
    skill: { name: '심연 개방', cd: 10, target: 'all', hits: 4, coef: 0.82, hasten: 1.5, effects: [{ kind: 'silence', chance: 0.6, dur: 3 }, { kind: 'stun', chance: 0.2, dur: 1.5 }], vfx: 'void' },
    lore: '백 수 앞을 읽는다. 읽지 못한 단 한 수 때문에 심연에 떨어졌다.',
    look: { skin: '#cfc4dc', hair: '#3a2a5e', hairStyle: 'long', armor: '#241a3a', trim: '#b07be0', cape: '#160f26', head: 'crown', weapon: 'orb', metal: '#c89aff', robe: true },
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
