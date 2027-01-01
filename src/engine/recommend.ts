import { elementMultiplier, weaknessOf, type ElementId } from '../data/elements';
import { openSlots } from '../data/features';
import { getHero, LEADER_ID } from '../data/heroes';
import { BOSS_TIER, bossTier } from '../data/stages';
import { mulberry32 } from '../lib/math';
import type { Preset, SaveState } from '../store/types';
import { createBattle, hpRatio, runToEnd } from './battle';
import { partyUnits, stageBoss } from './encounterBuilder';
import { arrange, autoArrange, heroStrength } from './presetOps';
import { computeParty } from './stats';

/** 지금 스테이지를 막고 있는 보스와 그 약점 */
export function bossInfo(stage: number): { name: string; element: ElementId; weak: ElementId } {
  const boss = stageBoss(stage)[0];
  const element = boss?.element ?? 'dark';
  return { name: boss?.name ?? '보스', element, weak: weaknessOf(element) };
}

const SEEDS = [11, 29, 47] as const;

export interface Mock {
  /** 세 번 가운데 이긴 횟수 */
  wins: number;
  /** 진 판에서 남긴 보스 체력의 평균(0~1). 모두 이겼으면 0 */
  left: number;
  /** 견주는 점수. 이긴 판은 1에 남은 시간의 비율을 더하고, 진 판은 깎은 체력의 비율이다 */
  score: number;
}

function mock(state: SaveState, preset: Preset): Mock {
  const party = computeParty({ ...state, presets: { ...state.presets, stage: preset } }, 'stage');
  const time = BOSS_TIER[bossTier(state.stage)].time;
  let [wins, left, score] = [0, 0, 0];
  for (const seed of SEEDS) {
    const b = createBattle({ allies: partyUnits(party), allyTeam: party.teamMods, waves: [stageBoss(state.stage)], timeLimit: time, rng: mulberry32(seed) });
    runToEnd(b);
    if (b.over === 'win') {
      wins += 1;
      score += 2 - b.t / time;
    } else {
      left += hpRatio(b, 1);
      score += 1 - hpRatio(b, 1);
    }
  }
  return { wins, left: wins < SEEDS.length ? left / (SEEDS.length - wins) : 0, score: score / SEEDS.length };
}

export interface Advice {
  preset: Preset;
  before: Mock;
  after: Mock;
  changed: boolean;
}

/**
 * 다음 보스에게 가장 잘 싸우는 편성을 찾는다. 상성을 곱한 힘으로 후보를 추린 뒤 실제 전투 규칙으로 모의전을 치러 고르므로,
 * 지금 편성보다 못한 것을 권하지 않는다. 신명 폭주는 넣지 않고 계산한다.
 */
export function recommend(state: SaveState): Advice {
  const now = state.presets.stage;
  const open = openSlots(state.unlocked);
  const { element } = bossInfo(state.stage);
  const edge = (id: string) => {
    const mine = getHero(id).element;
    return elementMultiplier(mine, element) / elementMultiplier(element, mine);
  };
  const bench = Object.keys(state.heroes).filter((id) => id !== LEADER_ID)
    .map((id) => ({ id, power: heroStrength(id, state.heroes[id]?.star ?? 1) * edge(id) }))
    .sort((a, b) => b.power - a.power).map((h) => h.id);

  const before = mock(state, now);
  const strongest = autoArrange(now, state.heroes, open);
  const count = (p: Preset) => p.heroes.filter(Boolean).length;
  // 빈자리가 있으면 점수가 같아도 채운 편성에서 시작한다.
  let best = count(strongest) > count(now) ? { preset: strongest, result: mock(state, strongest) } : { preset: now, result: before };
  const offer = (preset: Preset) => {
    const result = mock(state, preset);
    if (result.score > best.result.score + 0.005) best = { preset, result };
  };
  offer(strongest);
  offer(arrange(now, bench.slice(0, open - 1), open));
  // 한 사람씩 바꿔 보며 더 나은 조합을 찾는다. 시너지와 직업의 궁합은 줄 세우기로는 보이지 않는다.
  for (let round = 0; round < 2; round += 1) {
    const from = best.preset;
    const seated = from.heroes.filter((id): id is string => id !== null && id !== LEADER_ID);
    for (const out of seated) {
      for (const id of bench.slice(0, 10)) {
        if (seated.includes(id)) continue;
        offer(arrange(from, [...seated.filter((h) => h !== out), id], open));
      }
    }
    if (best.preset === from) break;
  }
  return { preset: best.preset, before, after: best.result, changed: best.preset !== now };
}

const told = (m: Mock): string => (m.wins === SEEDS.length ? '승리' : m.wins > 0 ? `${SEEDS.length}번 중 ${m.wins}번 승리` : `보스 체력 ${Math.max(1, Math.round(m.left * 100))}% 남음`);

/** 추천 편성의 결과를 알리는 말 */
export function adviceText(a: Advice): string {
  const won = a.before.wins === SEEDS.length;
  if (!a.changed) return won ? '지금 편성으로 이길 수 있습니다.' : `지금 편성이 가장 좋습니다. 모의전 결과는 ${told(a.after)}입니다.`;
  return won ? '더 빨리 이기는 편성으로 바꿨습니다.' : `편성을 바꿨습니다. 모의전: ${told(a.before)} → ${told(a.after)}`;
}
