import { CH1 } from './battles/ch1';
import { CH2 } from './battles/ch2';
import { CH3 } from './battles/ch3';
import type { BattleDef, ChapterDef } from './types';

export const BATTLES: BattleDef[] = [...CH1, ...CH2, ...CH3];

export const CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    title: '살수대첩',
    years: '612년',
    hero: '을지문덕',
    foe: '수',
    blurb: '수 양제의 113만 대군이 요하를 건넜다. 을지문덕은 이기려 하지 않았다. 져 주며 끌어들였다.',
    battles: CH1.map((b) => b.id),
  },
  {
    id: 2,
    title: '안시성과 사수',
    years: '645~662년',
    hero: '연개소문',
    foe: '당',
    blurb: '당 태종은 안시성에서 돌아섰고, 열여섯 해 뒤 연개소문은 사수에서 당군을 묻었다.',
    battles: CH2.map((b) => b.id),
  },
  {
    id: 3,
    title: '귀주대첩',
    years: '1018~1019년',
    hero: '강감찬',
    foe: '거란',
    blurb: '거란의 세 번째 침입. 일흔이 넘은 문신 강감찬이 10만 군사를 귀주 벌판에서 무너뜨렸다.',
    battles: CH3.map((b) => b.id),
  },
];

export function battleDef(id: string): BattleDef {
  const def = BATTLES.find((b) => b.id === id);
  if (!def) throw new Error(`모르는 전장: ${id}`);
  return def;
}

/** 다음 전장. 마지막이면 null. */
export function nextBattle(id: string): BattleDef | null {
  const i = BATTLES.findIndex((b) => b.id === id);
  return BATTLES[i + 1] ?? null;
}

/** 승리의 별: 이기면 하나, 손실이 적으면 둘, 거기에 제때 끝내면(par가 0이면 손실 없이) 셋 */
export function starsFor(def: BattleDef, turns: number, losses: number): 1 | 2 | 3 {
  if (losses > def.maxLoss) return 1;
  if (def.par ? turns <= def.par : losses === 0) return 3;
  return 2;
}
