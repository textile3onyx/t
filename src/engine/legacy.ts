import { DUNGEON_IDS } from '../data/dungeons';
import { featuresAt, isSlotFeature, openSlots } from '../data/features';
import { summonLevel } from '../data/summon';
import { rankFirstDia } from '../data/ranks';
import { chapterTrophy, dungeonTrophies } from '../data/relics';
import type { Reward } from '../data/rewards';
import { chapterFirstDia, killGold, STAGES_PER_CHAPTER } from '../data/stages';
import { mulberry32 } from '../lib/math';
import { PRESET_IDS, type SaveState } from '../store/types';
import { createBattle, runToEnd } from './battle';
import { partyUnits, stageBoss, stageWave } from './encounterBuilder';
import { enforceSlots } from './presetOps';
import { giveTrophies, grant } from './progress';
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
  const earned = featuresAt(state.stage - 1, state.guide.index, summonLevel(state.summonCount));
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
  const notice = version < 2 || benched.size > 0 ? { from: state.stage, to: cur.stage, benched: [...benched], paid: null, trophies: [] } : state.notice;
  return { ...cur, notice };
}

// ── v4 → v5 ───────────────────────────────────────────────
type Loose = Record<string, unknown>;
const loose = (v: unknown): Loose => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Loose) : {});
const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : 0);

/** 사라진 신물 소환권 한 장의 값과, 모험 문지기에게 받을 신물 하나를 대신하는 고대의 기억 */
const RELIC_TICKET_DIA = 200;
const GUARD_MEMORY = 10;

/** 저장본에 남은 신물 소환권, 정산하지 않은 모험, 아직 받지 않은 기념비 보상을 지금 쓰는 재화로 바꾼다. */
function refund(saved: Loose, stage: number): Reward {
  const run = loose(loose(saved.adventure).run);
  const loot = loose(run.loot);
  const day = Math.max(0, count(run.day) - (run.status === 'lose' ? 1 : 0));
  const pending = loose(saved.fame).pending;
  const fame = (Array.isArray(pending) ? pending : []).reduce((sum: number, f: unknown) => {
    const { kind, level } = loose(f);
    return sum + (count(level) === 0 ? 0 : kind === 'chapter' ? chapterFirstDia(count(level)) : kind === 'rank' ? rankFirstDia(count(level)) : 0);
  }, 0);
  const all: Reward = {
    kills: count(loot.gold) / killGold(stage),
    dia: count(saved.relicTicket) * RELIC_TICKET_DIA + count(loot.dia) + fame,
    ticket: count(loot.ticket),
    box: count(loot.box),
    memory: count(loot.memory) + (day > 0 ? Math.floor(day * (0.6 + 0.2 * Math.max(1, count(run.chapter)))) : 0) + count(run.bosses) * GUARD_MEMORY,
  };
  return Object.fromEntries(Object.entries(all).filter(([, n]) => n > 0).map(([k, n]) => [k, k === 'kills' ? n : Math.floor(n)]));
}

/**
 * v4까지의 세이브에서 모험과 신물 소환을 걷어 낸다. 가진 신물과 레벨은 그대로 둔다.
 * 남은 소환권·원정 전리품·기념비 보상은 재화로 돌려주고, 이미 넘은 챕터와 던전 단계의 트로피를 소급해 준다.
 */
export function settleDiet(state: SaveState, saved: unknown): SaveState {
  const src = loose(saved);
  const paid = refund(src, state.stage);
  const trophies = [
    ...Array.from({ length: state.firsts.chapter }, (_, i) => chapterTrophy(i + 1)).filter((id): id is string => id !== undefined),
    ...DUNGEON_IDS.flatMap((id) => dungeonTrophies(id, 0, state.dungeons[id].best)),
  ];
  const rich: SaveState = { ...state, ...grant(state, paid) };
  const next: SaveState = { ...rich, ...giveTrophies(rich, trophies) };
  const trip = loose(src.adventure);
  // 예순 날을 다 걸은 기록이 있으면 그 칭호를 잃지 않게 적어 둔다.
  const walked = (count(trip.chapter) > 1 || count(trip.bestDay) >= 60) && !next.profile.earned.includes('returner');
  const changed = Object.keys(paid).length > 0 || trophies.length > 0;
  const base = state.notice ?? { from: state.stage, to: state.stage, benched: [], paid: null, trophies: [] };
  return {
    ...next,
    profile: walked ? { ...next.profile, earned: [...next.profile.earned, 'returner'] } : next.profile,
    notice: changed || state.notice ? { ...base, paid: Object.keys(paid).length > 0 ? paid : null, trophies } : null,
  };
}
