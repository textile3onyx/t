import type { HeroState } from '../store/types';
import type { Mods } from './mods';

export interface BondDef {
  id: string;
  name: string;
  desc: string;
  heroes: readonly string[];
  /** Lv.1 효과. 레벨이 오르면 BOND_SCALE을 곱한다. */
  mods: Mods;
}

/** 구성원을 모두 모으면 Lv.1. 이후로는 구성원의 별 합계가 인원 × 2·3·4·5에 닿을 때마다 오른다. */
export const BOND_MAX = 5;
export const BOND_SCALE: readonly number[] = [1, 2, 3.2, 4.6, 6.5];

/** 동료는 누구나 하나 이상의 인연에 들어간다. 낮은 등급도 끝까지 키울 이유가 된다. */
export const BONDS: readonly BondDef[] = [
  { id: 'watch', name: '산문 파수대', desc: '교대는 오지 않았지만 자리는 지켰다', heroes: ['gildo', 'hilda', 'abel'], mods: { defPct: 0.015 } },
  { id: 'cinder', name: '한밤 장돌뱅이', desc: '품삯은 떼여도 곁불은 나눠 쓴다', heroes: ['pik', 'ben', 'rat', 'tomi'], mods: { atkPct: 0.012 } },
  { id: 'village', name: '사라진 마을', desc: '지도에서 지워진 마을의 마지막 주민들', heroes: ['seni', 'mari', 'dolsoe', 'ceda'], mods: { hpPct: 0.015, defPct: 0.008 } },
  { id: 'hunt', name: '산포수의 모닥불', desc: '놓친 사냥감 이야기로 밤을 새운다', heroes: ['lino', 'moro', 'rowen'], mods: { bossDmg: 0.02 } },
  { id: 'duel', name: '얼음길 결투', desc: '셋이 만나면 반드시 한 번은 칼을 뽑는다', heroes: ['kori', 'ryu', 'hayak'], mods: { atkPct: 0.015 } },
  { id: 'books', name: '금서 연구회', desc: '회비는 눈썹으로 받는다', heroes: ['nokt', 'pina', 'rubio'], mods: { atkPct: 0.01, bossDmg: 0.012 } },
  { id: 'struck', name: '벼락 맞은 이들', desc: '한 번 맞은 사람은 서로를 알아본다', heroes: ['pell', 'serafin', 'kaz', 'torben'], mods: { atkPct: 0.022 } },
  { id: 'shields', name: '사천왕의 맹세', desc: '넷이 서면 산문이 닫힌다', heroes: ['bronte', 'volkan', 'greta', 'arden'], mods: { defPct: 0.03, hpPct: 0.015 } },
  { id: 'nameless', name: '이름을 버린 자들', desc: '위패에는 아무것도 새기지 않기로 했다', heroes: ['os', 'hayak', 'serak'], mods: { bossDmg: 0.025 } },
  { id: 'forest', name: '숲의 목소리', desc: '나무가 걷기 시작한 이유를 셋만 안다', heroes: ['bran', 'doto', 'silvar'], mods: { hpPct: 0.025, defPct: 0.02 } },
  { id: 'stagelight', name: '핏빛 탈춤판', desc: '막이 오르면 구경꾼부터 줄어든다', heroes: ['rowen', 'serak', 'belisa'], mods: { atkPct: 0.025 } },
  { id: 'furnace', name: '꺼지지 않는 불', desc: '화로에서 태어나 화로로 돌아간다', heroes: ['volkan', 'targon', 'elkarion'], mods: { atkPct: 0.035 } },
  { id: 'north', name: '얼음 바다 너머', desc: '봄이 오지 않는 바다를 건넜다', heroes: ['greta', 'isolde', 'nasra'], mods: { bossDmg: 0.04 } },
  { id: 'gate', name: '황천의 문', desc: '여는 자와 닫는 자, 그 사이를 적는 자', heroes: ['nokt', 'morkan', 'orpheon'], mods: { defPct: 0.03, bossDmg: 0.025 } },
  { id: 'verdict', name: '하늘의 판결', desc: '항소는 받지 않는다', heroes: ['arden', 'torben', 'reivine'], mods: { atkPct: 0.03, bossDmg: 0.02 } },
  { id: 'last', name: '마지막 다섯', desc: '화로가 다시 켜지는 날 부를 이름들', heroes: ['silvar', 'reivine', 'elkarion', 'nasra', 'orpheon'], mods: { atkPct: 0.05, defPct: 0.05, bossDmg: 0.05 } },
];

export interface BondState {
  owned: number;
  stars: number;
  /** 0이면 아직 다 모으지 못했다 */
  level: number;
  /** 다음 레벨에 필요한 별 합계. 최대 레벨이면 0 */
  next: number;
}

export function bondState(bond: BondDef, heroes: Readonly<Record<string, HeroState>>): BondState {
  const n = bond.heroes.length;
  const have = bond.heroes.flatMap((id) => heroes[id] ?? []);
  const stars = have.reduce((sum, h) => sum + h.star, 0);
  if (have.length < n) return { owned: have.length, stars, level: 0, next: n };
  const level = Math.min(BOND_MAX, Math.max(1, Math.floor(stars / n)));
  return { owned: n, stars, level, next: level >= BOND_MAX ? 0 : n * (level + 1) };
}

export function bondLevels(heroes: Readonly<Record<string, HeroState>>): number[] {
  return BONDS.map((b) => bondState(b, heroes).level);
}
