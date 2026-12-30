import { featuresAt, isSlotFeature, openSlots } from '../data/features';
import { STAGES_PER_CHAPTER } from '../data/stages';
import { mulberry32 } from '../lib/math';
import { PRESET_IDS, type SaveState } from '../store/types';
import { createBattle, runToEnd } from './battle';
import { partyUnits, stageBoss, stageWave } from './encounterBuilder';
import { enforceSlots } from './presetOps';
import { partyOf } from './stats';

/** 지금 파티로 이길 수 있는 가장 높은 스테이지. 능력치는 스테이지와 무관하므로 이분 탐색한다. */
function reachable(state: SaveState, goal: 'boss' | 'hunt'): number {
  const party = partyOf(state, 'stage');
  const wins = (stage: number): boolean => {
    // 중보스·챕터 보스는 벽이라 기준으로 삼지 않는다.
    const s = goal === 'boss' && stage % (STAGES_PER_CHAPTER / 2) === 0 ? Math.max(1, stage - 1) : stage;
    const rng = mulberry32(s + 7);
    const waves = goal === 'boss' ? [stageBoss(s)] : [0, 1, 2].map((i) => stageWave(s, i, rng));
    const b = createBattle({ allies: partyUnits(party), allyTeam: party.teamMods, waves, waveHeal: 0.2, timeLimit: goal === 'boss' ? 40 : 90, rng });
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
  return low;
}

/** 해금 조건을 채운 슬롯만 남기고, 나머지 슬롯의 동료는 내린다. 다른 콘텐츠의 해금은 그대로 둔다. */
function relock(state: SaveState): { state: SaveState; benched: string[] } {
  const earned = featuresAt(state.stage - 1, state.guide.index);
  const unlocked = state.unlocked.filter((id) => !isSlotFeature(id) || earned.includes(id));
  const open = openSlots(unlocked);
  const benched = new Set<string>();
  const presets = Object.fromEntries(PRESET_IDS.map((id) => {
    const r = enforceSlots(state.presets[id], open);
    r.benched.forEach((h) => benched.add(h));
    return [id, r.preset];
  })) as SaveState['presets'];
  return { state: { ...state, unlocked, presets, selectedSlot: Math.min(state.selectedSlot, open - 1) }, benched: [...benched] };
}

/**
 * v1·v2 세이브를 지금 규칙에 맞춘다. 영웅·장비·재화·성장은 건드리지 않는다.
 * - v1: 적 곡선이 가팔라졌으므로 일반 보스를 이길 수 있는 스테이지까지 내린다.
 * - v1·v2: 출격 슬롯 해금 조건이 바뀌었으므로 조건에 못 미친 슬롯을 잠근다. 인원이 줄어 사냥조차 못 하게 되면 그때만 스테이지를 내린다.
 * 스테이지가 내려가면 슬롯이 더 잠길 수 있어 바뀌지 않을 때까지 되풀이한다.
 */
export function settleLegacy(state: SaveState, version: number): SaveState {
  const benched = new Set<string>();
  let cur = state;
  for (let i = 0; i < 6; i++) {
    const r = relock(cur);
    r.benched.forEach((h) => benched.add(h));
    cur = r.state;
    const stage = version < 2 ? reachable(cur, 'boss') : benched.size > 0 ? reachable(cur, 'hunt') : cur.stage;
    if (stage === cur.stage) break;
    cur = { ...cur, stage, waves: 0 };
  }
  const notice = version < 2 || benched.size > 0 ? { from: state.stage, to: cur.stage, benched: [...benched] } : state.notice;
  return { ...cur, notice };
}
