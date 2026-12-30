import { STAGES_PER_CHAPTER } from '../data/stages';
import { mulberry32 } from '../lib/math';
import type { SaveState } from '../store/types';
import { createBattle, runToEnd } from './battle';
import { partyUnits, stageBoss } from './encounterBuilder';
import { partyOf } from './stats';

/**
 * v1 세이브를 새 난이도 곡선에 맞춘다. 적이 훨씬 강해졌으므로 예전 스테이지를 그대로 두면 사냥조차 못 한다.
 * 지금 파티가 일반 보스를 이길 수 있는 가장 높은 스테이지로 내린다. 성장·장비·동료는 건드리지 않는다.
 */
export function rescaleLegacy(state: SaveState): SaveState {
  const party = partyOf(state, 'stage');
  const wins = (stage: number): boolean => {
    // 중보스·챕터 보스는 벽이라 기준으로 삼지 않는다.
    const s = stage % (STAGES_PER_CHAPTER / 2) === 0 ? Math.max(1, stage - 1) : stage;
    const b = createBattle({
      allies: partyUnits(party), allyTeam: party.teamMods, waves: [stageBoss(s)], timeLimit: 40, rng: mulberry32(s + 7),
    });
    runToEnd(b);
    return b.over === 'win';
  };
  let low = 1;
  let high = state.stage;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (wins(mid)) low = mid;
    else high = mid - 1;
  }
  return { ...state, stage: low, waves: 0, notice: { from: state.stage, to: low } };
}
