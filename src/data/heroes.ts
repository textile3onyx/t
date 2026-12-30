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

export type StatusKind = 'stun' | 'silence' | 'bleed' | 'burn' | 'atkUp' | 'defUp' | 'defDown' | 'regen';

export const STATUS_LABEL: Record<StatusKind, string> = {
  stun: '기절', silence: '침묵', bleed: '출혈', burn: '화상',
  atkUp: '공격 강화', defUp: '방어 강화', defDown: '방어 약화', regen: '재생',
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
  /** 아군 전체 강화 */
  buffs?: { kind: 'atkUp' | 'defUp' | 'regen'; val: number; dur: number }[];
  vfx: SkillVfx;
}

export type HairStyle = 'short' | 'long' | 'spiky' | 'bob' | 'ponytail' | 'bald' | 'twin' | 'wild';
export type HeadGear =
  | 'none' | 'helm' | 'hood' | 'crown' | 'horns' | 'witchhat' | 'mushroom' | 'halo' | 'bandana'
  | 'antlers' | 'mask' | 'circlet' | 'ember' | 'strawhat' | 'goggles';
export type WeaponKind =
  | 'sword' | 'greatsword' | 'towershield' | 'axes' | 'trident' | 'staff' | 'book' | 'fists'
  | 'katana' | 'rapier' | 'hammer' | 'shovel' | 'match' | 'candle' | 'orb' | 'woodaxe' | 'lance';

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

export const LEADER_ID = 'igna';

/** R 이상은 5속성 × 4직업 칸마다 정확히 한 명, N·UC는 초반 자리를 채우는 용병이다. */
export const HEROES: readonly HeroDef[] = [
  // ── 불 ─────────────────────────────
  {
    id: 'igna', name: '이그나', title: '잿불의 계승자', rarity: 'R', element: 'fire', cls: 'swordsman', leader: true,
    atk: 1.05, hp: 1.1, def: 1.05, critRate: 0.12, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '불씨 가르기', cd: 7, target: 'row', hits: 2, coef: 1.7, effects: [{ kind: 'burn', chance: 0.7, dur: 4, val: 0.18 }], vfx: 'flame' },
    lore: '꺼진 왕국의 마지막 화로에서 불씨 하나를 훔쳐 나왔다. 그 불이 아직 꺼지지 않았다.',
    look: { skin: '#f0c7a0', hair: '#c9402a', hairStyle: 'wild', armor: '#3a3340', trim: '#ff8a3d', cape: '#8c2a1e', head: 'ember', weapon: 'sword', metal: '#ffb35c' },
  },
  {
    id: 'volkan', name: '볼칸', title: '화로지기', rarity: 'SR', element: 'fire', cls: 'guardian',
    atk: 1.1, hp: 1.0, def: 1.05, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '용광로 방벽', cd: 10, target: 'all', hits: 1, coef: 0.9, shield: 0.16, effects: [{ kind: 'burn', chance: 0.5, dur: 4, val: 0.14 }], vfx: 'flame' },
    lore: '왕궁 대장간의 불을 서른 해 지켰다. 방패도 직접 녹여 만들었다.',
    look: { skin: '#c98a63', hair: '#3a2a26', hairStyle: 'bald', armor: '#5b3a2c', trim: '#e2873c', head: 'none', weapon: 'towershield', metal: '#a5583a', beard: '#b7532c', bulky: true },
  },
  {
    id: 'targon', name: '타르곤', title: '용암 주먹', rarity: 'SSR', element: 'fire', cls: 'fighter',
    atk: 1.08, hp: 1.05, def: 1.0, critRate: 0.1, critDmg: 0.55, owned: 'atkPct',
    skill: { name: '화산 연타', cd: 8, target: 'single', hits: 7, coef: 0.72, effects: [{ kind: 'burn', chance: 0.35, dur: 5, val: 0.2 }], vfx: 'flame' },
    lore: '분화구 바닥에서 태어났다는 소문을 부정하지 않는다.',
    look: { skin: '#b56b4a', hair: '#2b1b1b', hairStyle: 'spiky', armor: '#472019', trim: '#ff6a2a', head: 'horns', weapon: 'fists', metal: '#ff7a2f', bulky: true },
  },
  {
    id: 'pina', name: '피나', title: '성냥팔이 술사', rarity: 'R', element: 'fire', cls: 'strategist',
    atk: 1.05, hp: 0.95, def: 0.95, critRate: 0.08, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '마지막 한 개비', cd: 8, target: 'all', hits: 1, coef: 1.3, effects: [{ kind: 'burn', chance: 0.6, dur: 3, val: 0.16 }], vfx: 'flame' },
    lore: '한 개비에 은화 한 닢. 불이 붙은 다음 일은 책임지지 않는다.',
    look: { skin: '#f4d3b4', hair: '#e8a24c', hairStyle: 'bob', armor: '#7a3b3b', trim: '#f0d2a0', head: 'hood', weapon: 'match', robe: true },
  },
  // ── 물 ─────────────────────────────
  {
    id: 'greta', name: '그레타', title: '서리방패', rarity: 'SR', element: 'water', cls: 'guardian',
    atk: 0.95, hp: 1.08, def: 1.05, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '빙벽 돌진', cd: 9, target: 'row', hits: 1, coef: 1.5, shield: 0.12, effects: [{ kind: 'stun', chance: 0.55, dur: 1.5 }], vfx: 'ice' },
    lore: '북쪽 관문에서 혼자 사흘을 버텼다. 지원군은 오지 않았다.',
    look: { skin: '#f2d5c4', hair: '#d8e6ee', hairStyle: 'twin', armor: '#40607c', trim: '#c7e4f2', head: 'none', weapon: 'towershield', metal: '#8fc4de' },
  },
  {
    id: 'ryu', name: '류', title: '강나루 검객', rarity: 'R', element: 'water', cls: 'swordsman',
    atk: 1.0, hp: 1.0, def: 1.0, critRate: 0.12, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '물결 베기', cd: 7, target: 'single', hits: 3, coef: 0.95, effects: [{ kind: 'defDown', chance: 0.6, dur: 4, val: 0.2 }], vfx: 'wave' },
    lore: '나룻배 삯 대신 결투를 받는다. 아직 배를 잃은 적은 없다.',
    look: { skin: '#e8bf98', hair: '#22303e', hairStyle: 'ponytail', armor: '#2e5168', trim: '#dfe9ec', head: 'strawhat', weapon: 'katana' },
  },
  {
    id: 'nasra', name: '나스라', title: '해일의 창', rarity: 'UR', element: 'water', cls: 'fighter',
    atk: 1.1, hp: 1.05, def: 1.0, critRate: 0.15, critDmg: 0.7, owned: 'hpPct',
    skill: { name: '삼중 해일', cd: 8, target: 'all', hits: 4, coef: 0.72, effects: [{ kind: 'bleed', chance: 0.4, dur: 5, val: 0.14 }], buffs: [{ kind: 'atkUp', val: 0.18, dur: 5 }], vfx: 'wave' },
    lore: '가라앉은 도시의 마지막 창병. 비가 오면 노래를 부른다.',
    look: { skin: '#8f5f48', hair: '#2fa8b8', hairStyle: 'long', armor: '#125a6e', trim: '#ffd27a', cape: '#0d3f58', head: 'circlet', weapon: 'trident', metal: '#ffd98a' },
  },
  {
    id: 'isolde', name: '이졸데', title: '빙벽의 마녀', rarity: 'SSR', element: 'water', cls: 'strategist',
    atk: 1.05, hp: 1.0, def: 1.0, critRate: 0.1, critDmg: 0.6, owned: 'skillDmg',
    skill: { name: '절대영도', cd: 11, target: 'all', hits: 1, coef: 2.4, effects: [{ kind: 'stun', chance: 0.5, dur: 1.8 }], vfx: 'ice' },
    lore: '여름을 한 번도 본 적이 없다. 보고 싶지 않다고 말한다.',
    look: { skin: '#eee0ea', hair: '#9fc4ea', hairStyle: 'long', armor: '#2c3f78', trim: '#cfe6ff', head: 'witchhat', weapon: 'staff', metal: '#a9e2ff', robe: true },
  },
  // ── 숲 ─────────────────────────────
  {
    id: 'silvar', name: '실바르', title: '세계수의 수호자', rarity: 'UR', element: 'nature', cls: 'guardian',
    atk: 1.05, hp: 1.12, def: 1.1, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '뿌리의 품', cd: 11, target: 'all', hits: 1, coef: 1.2, shield: 0.2, effects: [{ kind: 'stun', chance: 0.35, dur: 1.5 }], buffs: [{ kind: 'regen', val: 0.02, dur: 6 }], vfx: 'root' },
    lore: '천 년을 서 있었고, 이번에 처음 걸었다.',
    look: { skin: '#b98d62', hair: '#5d7f34', hairStyle: 'wild', armor: '#4c3a24', trim: '#a5d15f', cape: '#2f4a20', head: 'antlers', weapon: 'towershield', metal: '#6d8f3c', beard: '#6f9440', bulky: true },
  },
  {
    id: 'hayak', name: '하야크', title: '바람 떠돌이', rarity: 'SR', element: 'nature', cls: 'swordsman',
    atk: 1.05, hp: 0.98, def: 0.95, critRate: 0.18, critDmg: 0.55, owned: 'critDmg',
    skill: { name: '잎새 일섬', cd: 6, target: 'lowest', hits: 1, coef: 3.6, effects: [{ kind: 'bleed', chance: 0.8, dur: 4, val: 0.16 }], vfx: 'slash' },
    lore: '이름 있는 검은 전부 팔았다. 지금 든 것은 이름이 없다.',
    look: { skin: '#dcae84', hair: '#4d5b34', hairStyle: 'ponytail', armor: '#465a3a', trim: '#d8cf9a', cape: '#6d7c48', head: 'bandana', weapon: 'katana' },
  },
  {
    id: 'bran', name: '브란', title: '벌목꾼', rarity: 'R', element: 'nature', cls: 'fighter',
    atk: 1.0, hp: 1.1, def: 1.0, critRate: 0.06, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '장작 패기', cd: 7, target: 'single', hits: 4, coef: 0.78, effects: [{ kind: 'stun', chance: 0.2, dur: 1.2 }], vfx: 'quake' },
    lore: '나무만 벤다. 그것이 나무처럼 생겼다면 무엇이든.',
    look: { skin: '#e0ab80', hair: '#8a4a26', hairStyle: 'short', armor: '#9b3b30', trim: '#3a2a22', head: 'none', weapon: 'woodaxe', beard: '#8a4a26', bulky: true },
  },
  {
    id: 'doto', name: '도토', title: '버섯 드루이드', rarity: 'SR', element: 'nature', cls: 'strategist',
    atk: 0.95, hp: 1.1, def: 1.05, critRate: 0.06, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '포자 안개', cd: 9, target: 'all', hits: 2, coef: 0.65, heal: 0.16, effects: [{ kind: 'silence', chance: 0.5, dur: 2.5 }], vfx: 'root' },
    lore: '숲이 하는 말을 듣는다. 대부분은 불평이다.',
    look: { skin: '#f3d8b6', hair: '#e7dcc4', hairStyle: 'bob', armor: '#6b7a44', trim: '#f0e2bf', head: 'mushroom', weapon: 'staff', metal: '#d65a4a', robe: true },
  },
  // ── 빛 ─────────────────────────────
  {
    id: 'arden', name: '아르덴', title: '은월 성기사', rarity: 'SSR', element: 'light', cls: 'guardian',
    atk: 1.05, hp: 1.05, def: 1.1, critRate: 0.08, critDmg: 0.5, owned: 'defPct',
    skill: { name: '은월의 서약', cd: 10, target: 'random', hits: 3, coef: 0.9, shield: 0.18, buffs: [{ kind: 'defUp', val: 0.25, dur: 6 }], vfx: 'beam' },
    lore: '지킬 왕이 없는 기사단의 마지막 단원. 서약은 여전히 유효하다.',
    look: { skin: '#f3d3b5', hair: '#e6e0d2', hairStyle: 'short', armor: '#c9ced8', trim: '#f2cd6a', cape: '#3d4c7a', head: 'helm', weapon: 'lance', metal: '#eef2f8' },
  },
  {
    id: 'reivine', name: '레이바인', title: '천공의 심판자', rarity: 'UR', element: 'light', cls: 'swordsman',
    atk: 1.12, hp: 1.0, def: 1.05, critRate: 0.18, critDmg: 0.8, owned: 'atkPct',
    skill: { name: '낙뢰 심판', cd: 9, target: 'all', hits: 3, coef: 1.1, effects: [{ kind: 'stun', chance: 0.25, dur: 1.2 }, { kind: 'defDown', chance: 0.6, dur: 5, val: 0.25 }], vfx: 'lightning' },
    lore: '하늘에서 떨어진 것인지 내려온 것인지, 본인은 답을 피한다.',
    look: { skin: '#f8e2cc', hair: '#fff0b8', hairStyle: 'long', armor: '#f1ead9', trim: '#e2a93c', cape: '#d8b45a', head: 'halo', weapon: 'greatsword', metal: '#fff3c4' },
  },
  {
    id: 'kaz', name: '카즈', title: '모래바람 권사', rarity: 'SR', element: 'light', cls: 'fighter',
    atk: 1.04, hp: 1.0, def: 0.98, critRate: 0.14, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '백사장 난무', cd: 7, target: 'random', hits: 6, coef: 0.62, vfx: 'quake' },
    lore: '사막 투기장 구십구 연승. 백 번째 상대를 찾아 나왔다.',
    look: { skin: '#a8703f', hair: '#f1e3b6', hairStyle: 'spiky', armor: '#c89a4a', trim: '#5a3a1e', head: 'goggles', weapon: 'fists', metal: '#e8c26a' },
  },
  {
    id: 'serafin', name: '세라핀', title: '촛불 견습사제', rarity: 'R', element: 'light', cls: 'strategist',
    atk: 0.92, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'defPct',
    skill: { name: '작은 기도', cd: 9, target: 'all', hits: 1, coef: 0.8, heal: 0.2, vfx: 'beam' },
    lore: '기도문을 절반만 외운다. 나머지 절반은 진심으로 채운다.',
    look: { skin: '#f7dcc6', hair: '#b98a5a', hairStyle: 'bob', armor: '#e9e1cf', trim: '#c99a3f', head: 'hood', weapon: 'candle', robe: true },
  },
  // ── 어둠 ───────────────────────────
  {
    id: 'os', name: '오스', title: '묘지기', rarity: 'R', element: 'dark', cls: 'guardian',
    atk: 1.0, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '흙 덮기', cd: 9, target: 'single', hits: 2, coef: 1.1, shield: 0.1, effects: [{ kind: 'silence', chance: 0.6, dur: 2.5 }], vfx: 'void' },
    lore: '묻은 사람의 이름을 전부 기억한다. 자기 이름은 가끔 잊는다.',
    look: { skin: '#c9c0b0', hair: '#4a4650', hairStyle: 'short', armor: '#3c3a46', trim: '#8a7f68', cape: '#2a2833', head: 'hood', weapon: 'shovel', bulky: true },
  },
  {
    id: 'belisa', name: '벨리사', title: '흑장미 검무희', rarity: 'SSR', element: 'dark', cls: 'swordsman',
    atk: 1.08, hp: 0.95, def: 0.95, critRate: 0.22, critDmg: 0.7, owned: 'critDmg',
    skill: { name: '장미 폭풍', cd: 8, target: 'random', hits: 6, coef: 0.78, effects: [{ kind: 'bleed', chance: 0.5, dur: 5, val: 0.15 }], vfx: 'blood' },
    lore: '무대에서 은퇴한 적 없다. 관객이 살아 돌아가지 못할 뿐이다.',
    look: { skin: '#f1d6d0', hair: '#2a1a2e', hairStyle: 'twin', armor: '#5a1838', trim: '#e0567a', cape: '#2b0f22', head: 'mask', weapon: 'rapier', metal: '#e9b8c6' },
  },
  {
    id: 'rowen', name: '로웬', title: '쌍도끼 사냥꾼', rarity: 'SR', element: 'dark', cls: 'fighter',
    atk: 1.08, hp: 0.98, def: 0.92, critRate: 0.14, critDmg: 0.6, owned: 'atkPct',
    skill: { name: '피의 추적', cd: 7, target: 'lowest', hits: 5, coef: 0.7, effects: [{ kind: 'bleed', chance: 0.7, dur: 5, val: 0.12 }], vfx: 'blood' },
    lore: '사냥감이 남긴 피 냄새로 날짜를 센다.',
    look: { skin: '#caa083', hair: '#6a3f5e', hairStyle: 'wild', armor: '#3b2a40', trim: '#a56bc4', head: 'bandana', weapon: 'axes' },
  },
  {
    id: 'orpheon', name: '오르페온', title: '심연의 책략가', rarity: 'UR', element: 'dark', cls: 'strategist',
    atk: 1.12, hp: 1.0, def: 1.0, critRate: 0.12, critDmg: 0.7, owned: 'skillDmg',
    skill: { name: '심연 개방', cd: 10, target: 'all', hits: 4, coef: 0.85, effects: [{ kind: 'silence', chance: 0.6, dur: 3 }, { kind: 'stun', chance: 0.25, dur: 1.5 }], vfx: 'void' },
    lore: '백 수 앞을 읽는다. 읽지 못한 단 한 수 때문에 심연에 떨어졌다.',
    look: { skin: '#cfc4dc', hair: '#3a2a5e', hairStyle: 'long', armor: '#241a3a', trim: '#b07be0', cape: '#160f26', head: 'crown', weapon: 'orb', metal: '#c89aff', robe: true },
  },
  // ── N 용병 ─────────────────────────
  {
    id: 'dolsoe', name: '돌쇠', title: '마을 장정', rarity: 'N', element: 'nature', cls: 'guardian',
    atk: 0.95, hp: 1.02, def: 1.0, critRate: 0.04, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '몸으로 막기', cd: 12, target: 'single', hits: 1, coef: 1.0, shield: 0.06, vfx: 'quake' },
    lore: '삽 한 자루로 마을 어귀를 지켰다. 품삯은 감자였다.',
    look: { skin: '#e2b188', hair: '#3f2d22', hairStyle: 'short', armor: '#8a7a55', trim: '#d9c79a', head: 'strawhat', weapon: 'shovel', bulky: true },
  },
  {
    id: 'gildo', name: '길도', title: '성문 보초', rarity: 'N', element: 'light', cls: 'guardian',
    atk: 1.0, hp: 0.98, def: 1.05, critRate: 0.04, critDmg: 0.5, owned: 'defPct',
    skill: { name: '창 막아서기', cd: 12, target: 'single', hits: 1, coef: 1.2, effects: [{ kind: 'stun', chance: 0.2, dur: 0.8 }], vfx: 'slash' },
    lore: '교대가 오지 않은 지 삼 년째다. 아직 근무 중이라고 우긴다.',
    look: { skin: '#edc6a2', hair: '#6b5a44', hairStyle: 'short', armor: '#7d8087', trim: '#b9a36a', head: 'helm', weapon: 'lance', metal: '#b8bcc4' },
  },
  {
    id: 'seni', name: '세니', title: '허수아비 검사', rarity: 'N', element: 'nature', cls: 'swordsman',
    atk: 1.0, hp: 1.0, def: 0.95, critRate: 0.07, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '어깨너머 검술', cd: 9, target: 'single', hits: 2, coef: 0.8, vfx: 'slash' },
    lore: '허수아비를 상대로 천 번 이겼다.',
    look: { skin: '#f0cfae', hair: '#a9823f', hairStyle: 'ponytail', armor: '#6f7f52', trim: '#cbbf87', head: 'none', weapon: 'sword', metal: '#a8a49a' },
  },
  {
    id: 'ben', name: '벤', title: '탈영병', rarity: 'N', element: 'dark', cls: 'swordsman',
    atk: 1.02, hp: 0.95, def: 1.0, critRate: 0.08, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '도망치며 베기', cd: 9, target: 'lowest', hits: 1, coef: 1.7, vfx: 'slash' },
    lore: '도망친 날의 날씨를 정확히 기억한다. 맑았다.',
    look: { skin: '#d9b493', hair: '#4d4650', hairStyle: 'spiky', armor: '#4b4a58', trim: '#8d8798', head: 'bandana', weapon: 'sword', metal: '#9a97a4' },
  },
  {
    id: 'pik', name: '피크', title: '숯장수', rarity: 'N', element: 'fire', cls: 'fighter',
    atk: 1.0, hp: 1.0, def: 0.95, critRate: 0.06, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '달군 부지깽이', cd: 9, target: 'single', hits: 2, coef: 0.75, effects: [{ kind: 'burn', chance: 0.3, dur: 3, val: 0.1 }], vfx: 'flame' },
    lore: '얼굴의 검댕은 씻어도 지워지지 않는다. 씻은 적은 없다.',
    look: { skin: '#b98a6a', hair: '#2c2424', hairStyle: 'bald', armor: '#5a3a32', trim: '#c9764a', head: 'bandana', weapon: 'hammer', beard: '#2c2424', bulky: true },
  },
  {
    id: 'rat', name: '라트', title: '하수구 도굴꾼', rarity: 'N', element: 'water', cls: 'fighter',
    atk: 1.03, hp: 0.95, def: 0.95, critRate: 0.08, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '구정물 끼얹기', cd: 10, target: 'random', hits: 3, coef: 0.55, vfx: 'wave' },
    lore: '금니가 많은 도시일수록 하수구가 깊다고 믿는다.',
    look: { skin: '#c7b299', hair: '#5a6a6e', hairStyle: 'wild', armor: '#3f5456', trim: '#8fa7a2', head: 'goggles', weapon: 'axes' },
  },
  {
    id: 'mari', name: '마리', title: '우물지기', rarity: 'N', element: 'water', cls: 'strategist',
    atk: 0.95, hp: 1.02, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '시원한 물 한 바가지', cd: 12, target: 'all', hits: 1, coef: 0.4, heal: 0.08, vfx: 'wave' },
    lore: '우물이 마르던 날 처음 마을을 나섰다.',
    look: { skin: '#f3d6be', hair: '#7a5236', hairStyle: 'twin', armor: '#5b7f98', trim: '#dbe6ea', head: 'none', weapon: 'staff', metal: '#8fb9cf', robe: true },
  },
  {
    id: 'tomi', name: '토미', title: '횃불잡이', rarity: 'N', element: 'fire', cls: 'strategist',
    atk: 1.02, hp: 0.95, def: 0.95, critRate: 0.06, critDmg: 0.5, owned: 'defPct',
    skill: { name: '횃불 휘두르기', cd: 11, target: 'all', hits: 1, coef: 0.6, effects: [{ kind: 'burn', chance: 0.25, dur: 3, val: 0.08 }], vfx: 'flame' },
    lore: '어둠이 무서워 횃불을 들었다. 지금은 횃불이 조금 무섭다.',
    look: { skin: '#f1cba6', hair: '#c97a3a', hairStyle: 'bob', armor: '#6a4a3a', trim: '#e6b873', head: 'hood', weapon: 'match', robe: true },
  },
  // ── UC 용병 ────────────────────────
  {
    id: 'hilda', name: '힐다', title: '여관 문지기', rarity: 'UC', element: 'fire', cls: 'guardian',
    atk: 1.02, hp: 1.02, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '문 닫을 시간', cd: 11, target: 'row', hits: 1, coef: 1.1, shield: 0.08, vfx: 'quake' },
    lore: '취객 백이십 명을 하룻밤에 재웠다. 전부 주먹으로.',
    look: { skin: '#efc3a0', hair: '#b7472f', hairStyle: 'ponytail', armor: '#7a4a3a', trim: '#e8c07a', head: 'none', weapon: 'towershield', metal: '#a36a48', bulky: true },
  },
  {
    id: 'abel', name: '아벨', title: '순찰 기사', rarity: 'UC', element: 'light', cls: 'swordsman',
    atk: 1.0, hp: 1.03, def: 1.03, critRate: 0.08, critDmg: 0.5, owned: 'defPct',
    skill: { name: '정석 베기', cd: 8, target: 'single', hits: 2, coef: 1.0, effects: [{ kind: 'defDown', chance: 0.4, dur: 3, val: 0.12 }], vfx: 'slash' },
    lore: '순찰 일지를 하루도 거르지 않았다. 나라가 망한 날도 썼다.',
    look: { skin: '#f0cba8', hair: '#c9a96a', hairStyle: 'short', armor: '#8a93a3', trim: '#e2c878', cape: '#5a4a6a', head: 'helm', weapon: 'sword', metal: '#d6dbe4' },
  },
  {
    id: 'kori', name: '코리', title: '빙판 결투사', rarity: 'UC', element: 'water', cls: 'swordsman',
    atk: 1.05, hp: 0.97, def: 0.95, critRate: 0.12, critDmg: 0.5, owned: 'critDmg',
    skill: { name: '미끄러지는 찌르기', cd: 8, target: 'single', hits: 3, coef: 0.7, vfx: 'ice' },
    lore: '얼음 위에서만 진 적이 없다.',
    look: { skin: '#f4ddce', hair: '#a9d3e6', hairStyle: 'bob', armor: '#4c6f8c', trim: '#e6f3f8', head: 'mask', weapon: 'rapier', metal: '#cfe8f4' },
  },
  {
    id: 'moro', name: '모로', title: '작살잡이', rarity: 'UC', element: 'water', cls: 'fighter',
    atk: 1.04, hp: 1.02, def: 0.98, critRate: 0.08, critDmg: 0.55, owned: 'atkPct',
    skill: { name: '작살 던지기', cd: 9, target: 'lowest', hits: 2, coef: 1.0, effects: [{ kind: 'bleed', chance: 0.5, dur: 4, val: 0.1 }], vfx: 'wave' },
    lore: '고래를 놓친 뒤로 바다를 떠났다. 고래는 아직 살아 있다.',
    look: { skin: '#a06f4e', hair: '#1f2c36', hairStyle: 'bald', armor: '#35586a', trim: '#c9d8dc', head: 'bandana', weapon: 'trident', metal: '#b9cbd2', beard: '#1f2c36' },
  },
  {
    id: 'lino', name: '리노', title: '들개 사냥꾼', rarity: 'UC', element: 'nature', cls: 'fighter',
    atk: 1.05, hp: 1.0, def: 0.95, critRate: 0.1, critDmg: 0.5, owned: 'atkPct',
    skill: { name: '도끼 난타', cd: 8, target: 'single', hits: 4, coef: 0.55, vfx: 'slash' },
    lore: '들개 서른 마리를 길들이고 서른한 마리째에게 물렸다.',
    look: { skin: '#cf9d74', hair: '#5a6b3a', hairStyle: 'wild', armor: '#6b5236', trim: '#a9b86a', head: 'horns', weapon: 'woodaxe' },
  },
  {
    id: 'pell', name: '펠', title: '종지기', rarity: 'UC', element: 'light', cls: 'fighter',
    atk: 1.0, hp: 1.08, def: 1.02, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '정오의 타종', cd: 10, target: 'all', hits: 1, coef: 0.75, effects: [{ kind: 'stun', chance: 0.15, dur: 0.8 }], vfx: 'beam' },
    lore: '종이 떨어진 뒤로는 망치만 들고 다닌다. 시간은 여전히 정확하다.',
    look: { skin: '#e9c39c', hair: '#d8d0c0', hairStyle: 'short', armor: '#9a8660', trim: '#f0dba0', head: 'none', weapon: 'hammer', beard: '#d8d0c0', bulky: true },
  },
  {
    id: 'ceda', name: '세다', title: '약초꾼', rarity: 'UC', element: 'nature', cls: 'strategist',
    atk: 0.95, hp: 1.05, def: 1.0, critRate: 0.05, critDmg: 0.5, owned: 'hpPct',
    skill: { name: '쓴 약 달이기', cd: 11, target: 'all', hits: 1, coef: 0.45, heal: 0.12, vfx: 'root' },
    lore: '쓸수록 잘 듣는다고 한다. 본인은 절대 마시지 않는다.',
    look: { skin: '#e6c3a0', hair: '#7a8f52', hairStyle: 'long', armor: '#5f6f45', trim: '#d9e0a8', head: 'hood', weapon: 'staff', metal: '#a5c86a', robe: true },
  },
  {
    id: 'nokt', name: '녹트', title: '금서 필경사', rarity: 'UC', element: 'dark', cls: 'strategist',
    atk: 1.05, hp: 0.96, def: 0.96, critRate: 0.08, critDmg: 0.55, owned: 'skillDmg',
    skill: { name: '잘못 읽은 주문', cd: 10, target: 'all', hits: 2, coef: 0.45, effects: [{ kind: 'silence', chance: 0.25, dur: 1.5 }], vfx: 'void' },
    lore: '베껴 쓰다 보니 외웠고, 외우다 보니 들렸다.',
    look: { skin: '#d9cbd6', hair: '#4a3a6a', hairStyle: 'bob', armor: '#3a3052', trim: '#a88fd6', head: 'circlet', weapon: 'book', metal: '#c9b3f0', robe: true },
  },
];

export const HERO_MAP: ReadonlyMap<string, HeroDef> = new Map(HEROES.map((h) => [h.id, h]));

export function getHero(id: string): HeroDef {
  const hero = HERO_MAP.get(id);
  if (!hero) throw new Error(`알 수 없는 영웅: ${id}`);
  return hero;
}

export const SUMMON_POOL = Object.fromEntries(
  RARITIES.map((r) => [r, HEROES.filter((h) => h.rarity === r && !h.leader)]),
) as Record<Rarity, HeroDef[]>;

export const MAX_STAR = 5;
/** ★n → ★n+1에 드는 조각 */
export const STAR_COST: readonly number[] = [20, 50, 100, 200];
/** 출격 능력치 배율. ★5 R(1.75)이 ★1 UR(1.9)을 넘지 않게 잡았다. */
export const STAR_POWER: readonly number[] = [1, 1.15, 1.32, 1.52, 1.75];
/** 보유 효과 배율 */
export const STAR_OWNED: readonly number[] = [1, 1.8, 2.8, 4.2, 6.5];
export const SHARDS_PER_DUPLICATE = 10;
/** ★5 이후의 중복은 병법서로 바뀐다 */
export const MAXED_DUPLICATE_SCROLLS: Record<Rarity, number> = { N: 1, UC: 2, R: 5, SR: 12, SSR: 40, UR: 120 };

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
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  parts.push(`${TARGET_TEXT[skill.target]}에게 공격력 ${pct(skill.coef)} 피해${skill.hits > 1 ? `를 ${skill.hits}회` : ''}`);
  for (const e of skill.effects ?? []) {
    const label = STATUS_LABEL[e.kind];
    const detail = e.kind === 'bleed' || e.kind === 'burn' ? `(초당 ${pct(e.val ?? 0)})` : e.val ? `(${pct(e.val)})` : '';
    parts.push(`${pct(e.chance)} 확률로 ${label} ${e.dur}초${detail}`);
  }
  if (skill.shield) parts.push(`아군 전체에 자신의 최대 생명력 ${pct(skill.shield)} 보호막`);
  if (skill.heal) parts.push(`아군 전체를 자신의 최대 생명력 ${pct(skill.heal)}만큼 회복`);
  for (const b of skill.buffs ?? []) {
    parts.push(b.kind === 'regen' ? `아군 전체 초당 생명력 ${pct(b.val)} 재생 ${b.dur}초` : `아군 전체 ${STATUS_LABEL[b.kind]} ${pct(b.val)} ${b.dur}초`);
  }
  return parts.join('. ') + '.';
}
