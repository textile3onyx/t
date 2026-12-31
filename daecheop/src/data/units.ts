import { CLASSES, type ClassId } from './classes';
import type { FactionId, UnitKind } from './types';

export interface FactionDef {
  name: string;
  /** 갑옷·옷의 색, 밝은 면, 술과 깃의 색 */
  cloth: string;
  light: string;
  trim: string;
  /** 병종 이름을 달리 부르는 경우 */
  names: Partial<Record<ClassId, string>>;
}

/** 아군은 찬 색, 적군은 더운 색으로 가른다. */
export const FACTIONS: Record<FactionId, FactionDef> = {
  goguryeo: { name: '고구려', cloth: '#2f5d9a', light: '#5d8fd0', trim: '#e9c46a', names: { heavy: '개마무사' } },
  goryeo: { name: '고려', cloth: '#2a7f86', light: '#58b8b3', trim: '#f1ece0', names: {} },
  sui: { name: '수', cloth: '#b98a1f', light: '#e3bb4c', trim: '#7a2d1d', names: {} },
  tang: { name: '당', cloth: '#a83a2c', light: '#d96a4f', trim: '#f0cf6a', names: {} },
  khitan: { name: '거란', cloth: '#7a5a34', light: '#ab8651', trim: '#3f6b46', names: { heavy: '철기' } },
};

const HEROES: UnitKind[] = [
  // ── 고구려, 수와의 전쟁 ──
  {
    id: 'eulji', name: '을지문덕', cls: 'sword', faction: 'goguryeo', sprite: 'eulji', hero: true,
    title: '고구려의 대신',
    bio: '612년 수의 별동대 30만 5천을 평양 앞까지 끌어들였다가 살수에서 무너뜨렸다.',
    hp: 12, atk: 2, def: 2,
    skill: {
      kind: 'taunt', name: '여수장우중문시', cd: 3, range: 3, atk: 4, def: 3, turns: 2,
      text: '세 칸 안의 적 하나를 시로 조롱한다. 두 차례 동안 공격 -4, 방어 -3. 행동을 쓰지 않는다.',
    },
    passive: { kind: 'aura', name: '신책', radius: 2, atk: 2, def: 0, text: '두 칸 안의 아군은 공격 +2.' },
  },
  // ── 고구려, 당과의 전쟁 ──
  {
    id: 'ansi', name: '안시성주', cls: 'archer', faction: 'goguryeo', sprite: 'ansi', hero: true,
    title: '안시성의 성주',
    bio: '645년 당 태종의 포위를 석 달 가까이 버텨 냈다. 양만춘이라는 이름은 후대의 기록에 처음 보인다.',
    hp: 12, atk: 3, def: 3, rmax: 3,
    skill: {
      kind: 'strike', name: '명궁', cd: 3, rmin: 2, rmax: 4, mult: 1.6,
      text: '네 칸 안의 적 하나를 160%의 힘으로 쏜다. 반격받지 않는다.',
    },
    passive: { kind: 'aura', name: '성주의 독려', radius: 2, atk: 0, def: 2, text: '두 칸 안의 아군은 방어 +2.' },
  },
  {
    id: 'yeon', name: '연개소문', cls: 'sword', faction: 'goguryeo', sprite: 'yeon', hero: true,
    title: '고구려 대막리지',
    bio: '642년 정변으로 권력을 잡았다. 몸에 칼 다섯 자루를 찼다고 전한다. 662년 사수에서 방효태의 군대를 전멸시켰다.',
    hp: 16, atk: 4, def: 3,
    skill: {
      kind: 'whirl', name: '오도', cd: 3, mult: 1,
      text: '다섯 자루 칼로 붙어 있는 적 모두를 벤다. 반격받지 않는다.',
    },
    passive: { kind: 'dread', name: '위압', atk: 3, text: '붙어 있는 적은 공격 -3.' },
  },
  // ── 고려, 거란과의 전쟁 ──
  {
    id: 'gang', name: '강감찬', cls: 'sword', faction: 'goryeo', sprite: 'gang', hero: true,
    title: '고려 상원수',
    bio: '문과에 장원으로 급제한 문신. 일흔이 넘은 나이에 상원수가 되어 1019년 귀주에서 거란군을 무찔렀다.',
    hp: 10, atk: 1, def: 2,
    skill: {
      kind: 'command', name: '독전', cd: 2, range: 3,
      text: '세 칸 안에서 행동을 마친 아군 하나를 다시 움직이게 한다.',
    },
    passive: { kind: 'aura', name: '상원수', radius: 2, atk: 2, def: 1, text: '두 칸 안의 아군은 공격 +2, 방어 +1.' },
  },
  {
    id: 'minch', name: '강민첨', cls: 'cavalry', faction: 'goryeo', sprite: 'minch', hero: true,
    title: '고려 부원수',
    bio: '강감찬의 부원수. 개경으로 내달리는 거란군을 쫓아 자주 내구산에서 깨뜨렸다.',
    hp: 10, atk: 3, def: 2,
    skill: {
      kind: 'strike', name: '돌격', cd: 3, rmin: 1, rmax: 1, mult: 1.5,
      text: '붙어 있는 적 하나를 150%의 힘으로 친다. 반격받지 않는다.',
    },
    passive: { kind: 'pursuit', name: '추격', text: '적을 쓰러뜨리면 차례마다 한 번 다시 움직인다.' },
  },
  {
    id: 'jonghyeon', name: '김종현', cls: 'cavalry', faction: 'goryeo', sprite: 'jonghyeon', hero: true,
    title: '고려 병마판관',
    bio: '기병 1만을 이끌고 개경을 지키러 갔다가, 귀주 벌판의 싸움에 달려와 승부를 갈랐다.',
    hp: 8, atk: 3, def: 1,
    skill: {
      kind: 'strike', name: '질풍', cd: 3, rmin: 1, rmax: 1, mult: 1.5,
      text: '붙어 있는 적 하나를 150%의 힘으로 친다. 반격받지 않는다.',
    },
    passive: { kind: 'pursuit', name: '추격', text: '적을 쓰러뜨리면 차례마다 한 번 다시 움직인다.' },
  },
  {
    id: 'raider', name: '별동대장', cls: 'sword', faction: 'goryeo', sprite: 'captain', hero: true,
    title: '이름이 전하지 않는 지휘관',
    bio: '금교역으로 밤길을 달린 군사 백 명을 이끌었다. 기록에는 이름이 없다.',
    hp: 8, atk: 2, def: 1,
    skill: {
      kind: 'rally', name: '함성', cd: 3, radius: 2, atk: 3, heal: 6, turns: 2,
      text: '두 칸 안의 아군이 병력 6을 회복하고 두 차례 동안 공격 +3.',
    },
  },

  // ── 수의 장수 ──
  {
    id: 'ujungmun', name: '우중문', cls: 'sword', faction: 'sui', sprite: 'general', hero: true,
    title: '수 우익위대장군',
    bio: '을지문덕을 놓아 보낸 뒤 뒤늦게 추격을 고집했다.',
    hp: 16, atk: 2, def: 2,
    skill: { kind: 'strike', name: '강습', cd: 3, rmin: 1, rmax: 1, mult: 1.4, text: '붙어 있는 적 하나를 140%의 힘으로 친다.' },
    passive: { kind: 'aura', name: '독려', radius: 2, atk: 1, def: 0, text: '두 칸 안의 아군은 공격 +1.' },
  },
  {
    id: 'sinseung', name: '신세웅', cls: 'spear', faction: 'sui', sprite: 'general', hero: true,
    title: '수 우둔위장군',
    bio: '살수에서 후군을 맡았다가 전사했다.',
    hp: 16, atk: 3, def: 2,
    passive: { kind: 'aura', name: '후군의 방패', radius: 2, atk: 0, def: 1, text: '두 칸 안의 아군은 방어 +1.' },
  },
  {
    id: 'umunsul', name: '우문술', cls: 'cavalry', faction: 'sui', sprite: 'rider', hero: true,
    title: '수 좌익위대장군',
    bio: '별동대를 이끈 장수. 살수에서 살아 돌아가 죄를 물어 평민이 되었다.',
    hp: 12, atk: 2, def: 3,
  },
  // ── 당의 장수 ──
  {
    id: 'idojong', name: '이도종', cls: 'cavalry', faction: 'tang', sprite: 'rider', hero: true,
    title: '당 강하왕',
    bio: '안시성 동남쪽에 토산을 쌓는 일을 맡았다.',
    hp: 8, atk: 2, def: 2,
    skill: { kind: 'strike', name: '강습', cd: 3, rmin: 1, rmax: 1, mult: 1.4, text: '붙어 있는 적 하나를 140%의 힘으로 친다.' },
    passive: { kind: 'aura', name: '독려', radius: 2, atk: 1, def: 0, text: '두 칸 안의 아군은 공격 +1.' },
  },
  {
    id: 'sojeongbang', name: '소정방', cls: 'heavy', faction: 'tang', sprite: 'rider', hero: true,
    title: '당 평양도행군대총관',
    bio: '661년 바다를 건너와 평양성을 에워쌌다가 이듬해 봄 포위를 풀고 돌아갔다.',
    hp: 16, atk: 3, def: 2,
    passive: { kind: 'aura', name: '총관의 깃발', radius: 2, atk: 1, def: 1, text: '두 칸 안의 아군은 공격 +1, 방어 +1.' },
  },
  {
    id: 'banghyotae', name: '방효태', cls: 'sword', faction: 'tang', sprite: 'general', hero: true,
    title: '당 옥저도총관',
    bio: '662년 사수에서 연개소문과 싸우다 열세 아들과 함께 전사했다.',
    hp: 14, atk: 3, def: 2,
    skill: { kind: 'whirl', name: '난전', cd: 3, mult: 0.8, text: '붙어 있는 적 모두를 80%의 힘으로 벤다.' },
    passive: { kind: 'aura', name: '독려', radius: 2, atk: 1, def: 1, text: '두 칸 안의 아군은 공격 +1, 방어 +1.' },
  },
  {
    id: 'bangson', name: '방효태의 아들', cls: 'spear', faction: 'tang', sprite: 'captain', hero: false,
    hp: 2, atk: 1, def: 0,
  },
  // ── 거란의 장수 ──
  {
    id: 'sobaeap', name: '소배압', cls: 'heavy', faction: 'khitan', sprite: 'rider', hero: true,
    title: '거란 도통',
    bio: '1018년 겨울 10만 군사를 이끌고 압록강을 건넜다. 귀주에서 갑옷과 무기를 버리고 달아났다.',
    hp: 22, atk: 3, def: 2,
    skill: { kind: 'strike', name: '강습', cd: 3, rmin: 1, rmax: 1, mult: 1.4, text: '붙어 있는 적 하나를 140%의 힘으로 친다.' },
    passive: { kind: 'aura', name: '도통의 깃발', radius: 2, atk: 1, def: 1, text: '두 칸 안의 아군은 공격 +1, 방어 +1.' },
  },
  {
    id: 'soheoyeol', name: '소허열', cls: 'cavalry', faction: 'khitan', sprite: 'rider', hero: true,
    title: '거란 부통',
    hp: 12, atk: 2, def: 2,
  },
  {
    id: 'yayulpalga', name: '야율팔가', cls: 'horseArcher', faction: 'khitan', sprite: 'rider', hero: true,
    title: '거란 도감',
    hp: 14, atk: 3, def: 2,
  },
  {
    id: 'vanguard', name: '거란 선봉장', cls: 'heavy', faction: 'khitan', sprite: 'rider', hero: true,
    title: '이름이 전하지 않는 장수',
    hp: 10, atk: 2, def: 1,
  },
  {
    id: 'scoutchief', name: '거란 척후장', cls: 'cavalry', faction: 'khitan', sprite: 'rider', hero: true,
    title: '이름이 전하지 않는 장수',
    hp: 10, atk: 2, def: 2,
  },
  {
    id: 'pursuer', name: '수 추격대장', cls: 'cavalry', faction: 'sui', sprite: 'rider', hero: true,
    title: '이름이 전하지 않는 장수',
    hp: 6, atk: 1, def: 1,
  },
  {
    id: 'tosanjang', name: '토산 수비장', cls: 'sword', faction: 'tang', sprite: 'captain', hero: true,
    title: '토산을 지키던 장수',
    hp: 8, atk: 1, def: 1,
  },
];

/** 병종 그림. 장수가 아닌 부대는 병종마다 그림이 하나다. */
const CLASS_SPRITE: Record<ClassId, string> = {
  spear: 'spear', sword: 'sword', archer: 'archer', cavalry: 'cavalry', heavy: 'heavy', horseArcher: 'horseArcher', siege: 'siege',
};

const table = new Map<string, UnitKind>();
for (const hero of HEROES) table.set(hero.id, hero);
for (const faction of Object.keys(FACTIONS) as FactionId[]) {
  for (const cls of Object.keys(CLASSES) as ClassId[]) {
    const id = `${faction}.${cls}`;
    const name = `${FACTIONS[faction].name} ${FACTIONS[faction].names[cls] ?? CLASSES[cls].name}`;
    table.set(id, { id, name, cls, faction, sprite: CLASS_SPRITE[cls] });
  }
}

/** `eulji` 같은 장수 id, 또는 `sui.spear`처럼 `세력.병종` */
export function unitKind(id: string): UnitKind {
  const kind = table.get(id);
  if (!kind) throw new Error(`모르는 부대: ${id}`);
  return kind;
}

export const HERO_IDS = HEROES.filter((h) => h.hero).map((h) => h.id);
