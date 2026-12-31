import { pick, type Rng } from '../lib/math';
import type { Mods } from './mods';

export const NAME_MIN = 2;
export const NAME_MAX = 8;
/** 첫 변경은 무료, 그다음부터 드는 레드 다이아 */
export const RENAME_DIA = 300;

const NAME_RULE = /^[가-힣a-zA-Z0-9]+$/;

/** 문제가 없으면 null, 있으면 화면에 보여 줄 문장 */
export function nameError(name: string): string | null {
  const n = [...name].length;
  if (n < NAME_MIN || n > NAME_MAX) return `${NAME_MIN}자에서 ${NAME_MAX}자 사이로 적어 주세요.`;
  if (!NAME_RULE.test(name)) return '한글, 영문, 숫자만 쓸 수 있습니다.';
  return null;
}

const FIRST = ['잿빛', '새벽', '무쇠', '검은', '붉은', '서리', '그믐', '은빛', '폐허', '불씨', '심연', '황혼', '강철', '칠흑', '달빛', '핏빛'];
const LAST = ['늑대', '까마귀', '칼날', '파수꾼', '방랑자', '기사', '송곳니', '망토', '서약', '등불', '사자', '그림자', '창끝', '맹세', '왕관', '사냥꾼'];

export function randomName(rng: Rng = Math.random): string {
  return pick(FIRST, rng) + pick(LAST, rng);
}

/** 칭호와 테두리를 얻는 조건. 판정은 engine/profile.ts에서 한다. */
export type Need =
  | { kind: 'free' }
  | { kind: 'rank' | 'stage' | 'tier' | 'summon' | 'kill' | 'forge' | 'bond' | 'relic' | 'dungeon' | 'skin'; value: number }
  | { kind: 'buy' };

export interface TitleDef {
  id: string;
  name: string;
  how: string;
  need: Need;
  /** 장착한 동안 파티 전체에 걸리는 작은 효과 */
  mods: Mods;
  color: string;
}

export const TITLES: readonly TitleDef[] = [
  { id: 'spark', name: '불씨를 훔친 자', how: '처음부터 보유', need: { kind: 'free' }, mods: {}, color: '#cbbfae' },
  { id: 'wall', name: '첫 벽을 넘은 자', how: '스테이지 1-10 클리어', need: { kind: 'stage', value: 10 }, mods: { hpPct: 0.02 }, color: '#e0b070' },
  { id: 'squire', name: '맹세한 종자', how: '계급 종자 달성', need: { kind: 'rank', value: 1 }, mods: { defPct: 0.02 }, color: '#c9bfae' },
  { id: 'hunter', name: '만 마리의 밤', how: '몬스터 10,000마리 처치', need: { kind: 'kill', value: 10000 }, mods: { atkPct: 0.02 }, color: '#ff9a4a' },
  { id: 'smith', name: '천 번 두드린 자', how: '모루 단조 1,000회', need: { kind: 'forge', value: 1000 }, mods: { defPct: 0.03 }, color: '#ffcf7a' },
  { id: 'caller', name: '이름을 부르는 자', how: '동료 소환 500회', need: { kind: 'summon', value: 500 }, mods: { atkPct: 0.02 }, color: '#c79bff' },
  { id: 'weaver', name: '인연을 엮는 자', how: '인연 5개 달성', need: { kind: 'bond', value: 5 }, mods: { hpPct: 0.02, defPct: 0.02 }, color: '#8ff0dc' },
  { id: 'returner', name: '예순 번 돌아온 자', how: '일일 던전 60회 클리어', need: { kind: 'dungeon', value: 60 }, mods: { atkPct: 0.03 }, color: '#a9e88a' },
  { id: 'curator', name: '폐허의 수집가', how: '트로피 유물 12종 수집', need: { kind: 'relic', value: 12 }, mods: { bossDmg: 0.03 }, color: '#e9d8a6' },
  { id: 'gate', name: '성벽을 지킨 자', how: '계급 성벽 수호자 달성', need: { kind: 'rank', value: 4 }, mods: { defPct: 0.05 }, color: '#c79bff' },
  { id: 'arena', name: '투기장의 이름', how: '결투장 골드 달성', need: { kind: 'tier', value: 2 }, mods: { bossDmg: 0.03 }, color: '#f0c05a' },
  { id: 'champion', name: '무패의 소문', how: '결투장 챌린저 달성', need: { kind: 'tier', value: 6 }, mods: { atkPct: 0.05 }, color: '#ff6a6a' },
  { id: 'broker', name: '암시장의 큰손', how: '교환소에서 영웅의 정수로 구매', need: { kind: 'buy' }, mods: { hpPct: 0.03 }, color: '#79d6c4' },
  { id: 'glove', name: '피 묻은 장갑', how: '교환소에서 결투 주화로 구매', need: { kind: 'buy' }, mods: { atkPct: 0.02 }, color: '#ff8f7a' },
  { id: 'heir', name: '꺼진 왕국의 후계자', how: '교환소에서 결투 주화로 구매', need: { kind: 'buy' }, mods: { atkPct: 0.04, bossDmg: 0.02 }, color: '#ffd257' },
  { id: 'tailor', name: '망토를 모으는 자', how: '장비 외형 40종 수집', need: { kind: 'skin', value: 40 }, mods: { defPct: 0.03 }, color: '#ff9fbe' },
  { id: 'oathguard', name: '방패를 겹친 자', how: '기사단 상점에서 구매', need: { kind: 'buy' }, mods: { hpPct: 0.03, defPct: 0.02 }, color: '#8fb8ff' },
  { id: 'dragonbane', name: '고대룡의 숙적', how: '기사단 상점에서 구매', need: { kind: 'buy' }, mods: { bossDmg: 0.05 }, color: '#ff8a4a' },
];
export const TITLE_MAP: ReadonlyMap<string, TitleDef> = new Map(TITLES.map((t) => [t.id, t]));

export interface FrameDef {
  id: string;
  name: string;
  how: string;
  need: Need;
  /** 바깥에서 안쪽으로 가는 두 색 */
  colors: readonly [string, string];
  /** 모서리 장식 */
  ornament: 'none' | 'studs' | 'horns' | 'laurel' | 'flame' | 'stars';
}

export const FRAMES: readonly FrameDef[] = [
  { id: 'iron', name: '무쇠 테', how: '처음부터 보유', need: { kind: 'free' }, colors: ['#8d8794', '#4a4650'], ornament: 'none' },
  { id: 'brass', name: '종자의 놋쇠', how: '계급 종자 달성', need: { kind: 'rank', value: 1 }, colors: ['#d9a860', '#7a5426'], ornament: 'studs' },
  { id: 'ash', name: '재의 고리', how: '스테이지 2-10 클리어', need: { kind: 'stage', value: 20 }, colors: ['#ff9a5a', '#6a2f22'], ornament: 'horns' },
  { id: 'silver', name: '서약의 은빛', how: '계급 정식 기사 달성', need: { kind: 'rank', value: 3 }, colors: ['#e3ecf5', '#6f8296'], ornament: 'studs' },
  { id: 'star', name: '별무리', how: '동료 소환 1,000회', need: { kind: 'summon', value: 1000 }, colors: ['#c79bff', '#4b2f7a'], ornament: 'stars' },
  { id: 'laurel', name: '투기장 월계', how: '결투장 골드 달성', need: { kind: 'tier', value: 2 }, colors: ['#f0c05a', '#54390c'], ornament: 'laurel' },
  { id: 'ember', name: '잿불 테', how: '계급 잿불의 기사 달성', need: { kind: 'rank', value: 5 }, colors: ['#ffcf6a', '#b0331a'], ornament: 'flame' },
];
export const FRAME_MAP: ReadonlyMap<string, FrameDef> = new Map(FRAMES.map((f) => [f.id, f]));
