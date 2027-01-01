import { guildAlert } from './guild';
import { towerAlert } from './tower';
import { ARENA_TRIES, tierIndex } from '../data/arena';
import { BOND_MAX, bondLevels, BONDS } from '../data/bonds';
import { DUNGEON_IDS } from '../data/dungeons';
import { ANVIL_EXP, ANVIL_MAX, anvilUpgradeGold } from '../data/equipment';
import { featuresAt, openSlots, type FeatureId } from '../data/features';
import { GROWTH } from '../data/growth';
import { getHero, HEROES } from '../data/heroes';
import { canPromote } from '../data/stars';
import {
  ACHIEVEMENTS, achievementTarget, CHEST_POINTS, DAILY_CHESTS, DAILY_QUESTS, isStateKind, PASS_LENGTH, passStep, TRACKS, WEEKLY_CHESTS, WEEKLY_QUESTS,
  type AchievementDef, type CounterId, type Counts, type GuideContext, type GuideQuest, type QuestDef, type TrackId,
} from '../data/quests';
import { RAID } from '../data/guild';
import { RANKS } from '../data/ranks';
import { cratesToday, goodsOf, marketAt, type Good } from '../data/market';
import { RELIC_MAP, RELIC_MAX, RELIC_OVERFLOW, RELIC_SLOTS, relicCost, RELICS } from '../data/relics';
import type { Reward } from '../data/rewards';
import { killGold } from '../data/stages';
import { MILEAGE, SUMMON_COST_DIA, SUMMON_LEVEL_REWARDS, summonLevel } from '../data/summon';
import { isTacticUnlocked, tacticCost, TACTICS } from '../data/tactics';
import { bulkCost, safe } from '../lib/math';
import { localDayKey } from '../lib/time';
import type { SaveState, Tally } from '../store/types';

/** 숙제·업적·해금의 규칙. 화면과 스토어가 같은 판정을 쓰도록 순수 함수로만 둔다. */

export const isOpen = (s: Pick<SaveState, 'unlocked'>, id: FeatureId): boolean => s.unlocked.includes(id);

export function addCounts(a: Counts, b: Counts): Counts {
  const out: Counts = { ...a };
  for (const k of Object.keys(b) as CounterId[]) out[k] = safe((out[k] ?? 0) + (b[k] ?? 0));
  return out;
}

type Ledgers = Pick<SaveState, 'counters' | 'daily' | 'weekly' | 'market'>;

/** 행동 하나를 누적·일일·주간 장부에 함께 적는다. 오늘의 횟수가 나무 궤 한 칸을 채우면 그만큼 모인다. */
export function bump(s: Ledgers, add: Counts): Ledgers {
  const today = addCounts(s.daily.counts, add);
  const crates = cratesToday(today) - cratesToday(s.daily.counts);
  return {
    counters: addCounts(s.counters, add),
    daily: { ...s.daily, counts: today },
    weekly: { ...s.weekly, counts: addCounts(s.weekly.counts, add) },
    market: crates > 0 ? { ...s.market, crates: s.market.crates + crates } : s.market,
  };
}

export function grant(s: SaveState, r: Reward): Partial<SaveState> {
  return {
    gold: safe(s.gold + Math.ceil((r.kills ?? 0) * killGold(s.stage))),
    dia: safe(s.dia + (r.dia ?? 0)),
    ticket: safe(s.ticket + (r.ticket ?? 0)),
    box: safe(s.box + (r.box ?? 0)),
    stone: safe(s.stone + (r.stone ?? 0)),
    scroll: safe(s.scroll + (r.scroll ?? 0)),
    memory: safe(s.memory + (r.memory ?? 0)),
    haste: safe(s.haste + (r.haste ?? 0)),
    pickup: safe(s.pickup + (r.pickup ?? 0)),
    coin: safe(s.coin + (r.coin ?? 0)),
    essence: safe(s.essence + (r.essence ?? 0)),
    ...(r.guildCoin ? { guild: { ...s.guild, coin: safe(s.guild.coin + r.guildCoin) } } : {}),
    ...(r.key ? {
      dungeons: Object.fromEntries(DUNGEON_IDS.map((id) => [id, { ...s.dungeons[id], keys: s.dungeons[id].keys + (r.key ?? 0) }])) as SaveState['dungeons'],
    } : {}),
    picks: { SR: s.picks.SR + (r.pickSR ?? 0), SSR: s.picks.SSR + (r.pickSSR ?? 0), UR: s.picks.UR + (r.pickUR ?? 0) },
  };
}

/** 트로피 신물을 건넨다. 이미 가진 신물이면 등급에 맞는 고대의 기억으로 바꿔 준다. */
export function giveTrophies(s: Pick<SaveState, 'relics' | 'memory'>, ids: readonly string[]): Pick<SaveState, 'relics' | 'memory'> {
  const relics = { ...s.relics };
  let memory = s.memory;
  for (const id of ids) {
    const def = RELIC_MAP.get(id);
    if (!def) continue;
    if (relics[id]) memory += RELIC_OVERFLOW[def.grade];
    else relics[id] = 1;
  }
  return { relics, memory };
}

/** 스테이지, 길잡이 진행도, 소환 레벨로 새로 열리는 기능 */
export function freshFeatures(s: Pick<SaveState, 'unlocked' | 'stage' | 'guide' | 'summonCount'>): FeatureId[] {
  return featuresAt(s.stage - 1, s.guide.index, summonLevel(s.summonCount)).filter((id) => !s.unlocked.includes(id));
}

// ── 길잡이 ─────────────────────────────────────────────────
export function guideContext(s: SaveState): GuideContext {
  return {
    stage: s.stage, counters: s.counters, unlocked: s.unlocked,
    keys: DUNGEON_IDS.reduce((sum, id) => sum + s.dungeons[id].keys, 0),
    tries: s.arena.tries,
    raids: s.guild.id ? Math.max(0, RAID.tries - s.guild.today.tries) : 0,
  };
}

export function guideValue(s: SaveState, q: GuideQuest = s.guide): number {
  if (!isStateKind(q.kind)) return Math.max(0, (s.counters[q.kind as CounterId] ?? 0) - q.base);
  switch (q.kind) {
    case 'stage':
      return s.stage - 1;
    case 'atk':
      return s.growth.atk;
    case 'hp':
      return s.growth.hp;
    case 'party':
      return s.presets.stage.heroes.filter(Boolean).length;
    case 'anvil':
      return s.anvilLevel;
    case 'push':
      return s.stage > (q.stage ?? 0) ? q.target : Math.max(0, (s.counters.challenge ?? 0) - q.base);
    default:
      return s.rank;
  }
}

export const guideDone = (s: SaveState): boolean => guideValue(s) >= s.guide.target;

// ── 일일·주간 ───────────────────────────────────────────────
export type Board = 'daily' | 'weekly';
export const QUESTS: Record<Board, readonly QuestDef[]> = { daily: DAILY_QUESTS, weekly: WEEKLY_QUESTS };
export const CHESTS: Record<Board, readonly Reward[]> = { daily: DAILY_CHESTS, weekly: WEEKLY_CHESTS };

export function questReady(tally: Tally, q: QuestDef): boolean {
  return !tally.claimed.includes(q.id) && (tally.counts[q.counter] ?? 0) >= q.target;
}

export function activity(board: Board, tally: Tally): number {
  return QUESTS[board].reduce((sum, q) => sum + (tally.claimed.includes(q.id) ? q.points : 0), 0);
}

/** 지금 받을 수 있는 활약도 보따리 수 */
export function chestsReady(board: Board, tally: Tally): number {
  const points = activity(board, tally);
  return CHEST_POINTS.filter((p, i) => i >= tally.chests && points >= p).length;
}

const boardAlert = (s: SaveState, board: Board) => QUESTS[board].some((q) => questReady(s[board], q)) || chestsReady(board, s[board]) > 0;

// ── 업적 ───────────────────────────────────────────────────
export function achievementValue(s: SaveState, def: AchievementDef): number {
  switch (def.source) {
    case 'stage':
      return s.stage - 1;
    case 'hero':
      return Object.keys(s.heroes).length;
    case 'level':
      return s.userLevel;
    case 'bond':
      return bondLevels(s.heroes).reduce((sum, lv) => sum + lv, 0);
    case 'trophy':
      return Object.keys(s.relics).length;
    default:
      return s.counters[def.source] ?? 0;
  }
}

/** 끝이 있는 업적의 최댓값 */
const LIMITS: Partial<Record<AchievementDef['source'], number>> = { hero: HEROES.length, bond: BONDS.length * BOND_MAX, trophy: RELICS.length };

export function achievementState(s: SaveState, def: AchievementDef): { tier: number; value: number; target: number; ready: boolean; done: boolean } {
  const tier = s.achievements[def.id] ?? 0;
  const target = achievementTarget(def, tier);
  const value = achievementValue(s, def);
  return { tier, value, target, ready: value >= target, done: target > (LIMITS[def.source] ?? Infinity) };
}

// ── 패스·출석 ───────────────────────────────────────────────
/** 받을 수 있는 패스 칸 수 */
export function passReady(s: SaveState): number {
  let n = 0;
  while (s.pass + n < PASS_LENGTH && s.stage - 1 >= passStep(s.pass + n).stage) n += 1;
  return n;
}

/** 접속·처치 보상의 i번째 칸을 받았다고 일일 장부에 적는 이름 */
export const trackKey = (id: TrackId, i: number): string => `${id}${i}`;
/** 채웠지만 아직 받지 않은 칸 */
export function trackDue(daily: Tally, id: TrackId): number[] {
  const { counter, steps } = TRACKS[id];
  return steps.flatMap((step, i) => ((daily.counts[counter] ?? 0) >= step.at && !daily.claimed.includes(trackKey(id, i)) ? [i] : []));
}
/** 오늘 치를 모두 받았는지 */
export const trackDone = (daily: Tally, id: TrackId): boolean => TRACKS[id].steps.every((_, i) => daily.claimed.includes(trackKey(id, i)));

// ── 도깨비 장터 ─────────────────────────────────────────────
/** 아직 바꿀 수 있는 물건. 잠긴 기능의 물건과 이미 가진 칭호는 빼고, 횟수를 다 쓴 것도 뺀다. */
export function openGoods(s: Pick<SaveState, 'market' | 'unlocked' | 'profile'>, now = new Date()): Good[] {
  return goodsOf(marketAt(now)).filter((g) =>
    (!g.need || s.unlocked.includes(g.need)) && (s.market.bought[g.id] ?? 0) < g.limit && !(g.title && s.profile.earned.includes(g.title)));
}

const LAST_CALL_MS = 2 * 86_400_000;
/** 남은 물건 가운데 무엇이든 바꿀 만큼 모였을 때, 그리고 걷히기 이틀 전부터는 하나라도 바꿀 수 있을 때 켠다. 늘 켜져 있는 점은 아무도 보지 않는다. */
export function marketAlert(s: SaveState, now = new Date()): boolean {
  if (!isOpen(s, 'menu')) return false;
  const prices = openGoods(s, now).map((g) => g.price);
  if (prices.length === 0) return false;
  const last = marketAt(now).end - now.getTime() < LAST_CALL_MS;
  return s.market.crates >= (last ? Math.min(...prices) : Math.max(...prices));
}

export const attendReady = (s: SaveState, today = localDayKey()): boolean => s.attendance.last !== today;
export const supplyReady = (s: SaveState, today = localDayKey()): boolean => s.attendance.supply !== today;

// ── 승급전 ─────────────────────────────────────────────────
export function trialReady(s: SaveState): boolean {
  const next = RANKS[s.rank + 1];
  return isOpen(s, 'promotion') && next !== undefined && s.userLevel >= next.level && s.stage - 1 >= next.stage;
}

// ── 화로 ───────────────────────────────────────────────────
export function anvilState(s: Pick<SaveState, 'anvilLevel' | 'anvilExp' | 'anvilEnd' | 'gold'>): { max: boolean; need: number; full: boolean; gold: number; working: boolean } {
  const working = s.anvilEnd > 0;
  // 승급하는 동안에도 보따리 경험치는 다음 레벨 몫으로 쌓인다.
  const level = s.anvilLevel + (working ? 1 : 0);
  const max = level >= ANVIL_MAX;
  const need = max ? 0 : (ANVIL_EXP[level - 1] ?? 0);
  return { max, need, full: !working && !max && s.anvilExp >= need, gold: anvilUpgradeGold(s.anvilLevel), working };
}

/** 소환 레벨 보상·확정권·천장 중 받을 것이 있는지 */
export function summonBonusReady(s: SaveState): boolean {
  return (
    s.summonClaimed < Math.min(SUMMON_LEVEL_REWARDS.length, summonLevel(s.summonCount) - 1) ||
    s.picks.SR + s.picks.SSR + s.picks.UR > 0 || MILEAGE.some((m) => s.mileage >= m.cost)
  );
}

/** 빈 출격 자리와 세울 동료가 함께 있는지 */
export function seatFree(s: SaveState): boolean {
  const used = s.presets.stage.heroes.filter(Boolean).length;
  return used < openSlots(s.unlocked) && Object.keys(s.heroes).length > used;
}

/** 지금 승급할 수 있는 영웅이 있는지 */
export const promotable = (s: SaveState): boolean => Object.entries(s.heroes).some(([id, h]) => canPromote(getHero(id).rarity, h));

/** 스테이지·보스덱의 신물에 할 일이 있는지: 빈 칸에 낄 신물이 있거나, 낀 신물을 강화할 수 있다 */
export function relicDue(s: Pick<SaveState, 'relics' | 'memory' | 'presets'>): boolean {
  const worn = s.presets.stage.relics;
  const used = worn.filter(Boolean).length;
  if (used < RELIC_SLOTS && Object.keys(s.relics).length > used) return true;
  return worn.some((id) => {
    const level = id ? (s.relics[id] ?? 0) : 0;
    return level > 0 && level < RELIC_MAX && s.memory >= relicCost(level);
  });
}

// ── 빨간 점 ─────────────────────────────────────────────────
export const ALERTS = {
  quest: (s: SaveState) => boardAlert(s, 'daily') || boardAlert(s, 'weekly') || trackDue(s.daily, 'hunt').length > 0,
  achievement: (s: SaveState) => ACHIEVEMENTS.some((a) => { const st = achievementState(s, a); return st.ready && !st.done; }),
  benefit: (s: SaveState) => passReady(s) > 0 || attendReady(s) || supplyReady(s),
  rank: trialReady,
  forge: (s: SaveState) => {
    const a = anvilState(s);
    return s.pending !== null || s.stashNew > 0 || (a.working ? Date.now() >= s.anvilEnd : a.full && s.gold >= a.gold) || (s.box >= 10 && !s.autoForge.on);
  },
  party: (s: SaveState) => seatFree(s) || promotable(s) || relicDue(s),
  growth: (s: SaveState) => {
    const g = GROWTH.atk;
    const h = GROWTH.hp;
    if (s.gold >= Math.min(bulkCost(g.cost, g.costGrowth, s.growth.atk, 5), bulkCost(h.cost, h.costGrowth, s.growth.hp, 5))) return true;
    return isOpen(s, 'tactic') && tacticAlert(s);
  },
  summon: (s: SaveState) =>
    s.ticket + Math.floor(s.dia / SUMMON_COST_DIA) >= 10 || summonBonusReady(s) || (isOpen(s, 'pickup') && s.pickup >= 10),
  field: (s: SaveState) => dungeonAlert(s) || (isOpen(s, 'arena') && arenaAlert(s)) || (isOpen(s, 'tower') && towerAlert(s)),
  shop: (s: SaveState) => !s.shop.free || monthlyReady(s),
  guild: (s: SaveState) => isOpen(s, 'guild') && guildAlert(s),
} as const;

export const dungeonAlert = (s: SaveState): boolean => DUNGEON_IDS.some((id) => s.dungeons[id].keys > 0);

/** 월간 보급을 오늘 아직 받지 않았는지 */
export const monthlyReady = (s: SaveState, now = Date.now(), today = localDayKey()): boolean => s.monthly.until > now && s.monthly.last !== today;

export function tacticAlert(s: SaveState): boolean {
  return TACTICS.some((t) => (s.tactics[t.id] ?? 0) < t.max && isTacticUnlocked(t, s.tactics) && s.scroll >= tacticCost(t, s.tactics[t.id] ?? 0));
}

export function arenaAlert(s: SaveState): boolean {
  return !s.arena.dailyClaimed || tierIndex(s.arena.score) > s.arena.tierClaimed || s.arena.tries >= ARENA_TRIES;
}
