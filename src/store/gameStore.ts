import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { ARENA_TRIES, FOE_OFFSETS, losePoints, tierIndex, TIERS, winPoints } from '../data/arena';
import { DAILY_KEYS, DUNGEON_IDS, DUNGEONS, type DungeonReward } from '../data/dungeons';
import {
  ANVIL_OPEN_EXP, ANVIL_TIME, dismantleValue, ENHANCE_CAP, enhanceCost, gainAnvilExp, HASTE_SECONDS, hasteDia, rollEquip, rollGrade, type Equip,
  type PartId,
} from '../data/equipment';
import { FEATURE_IDS, FEATURES, featuresAt, openSlots } from '../data/features';
import { GROWTH, type GrowthId } from '../data/growth';
import {
  getHero, HERO_MAP, LEADER_ID, MAXED_DUPLICATE_SCROLLS, MAX_STAR, SHARDS_PER_DUPLICATE, STAR_COST, SUMMON_POOL, type HeroDef,
} from '../data/heroes';
import { ACHIEVEMENTS, ATTENDANCE, makeGuide, passStep, SUPPLY } from '../data/quests';
import { RANKS } from '../data/ranks';
import { mergeRewards, type Reward } from '../data/rewards';
import { RELICS, RELIC_MAP, RELIC_MAX, RELIC_SLOTS, relicCost } from '../data/relics';
import {
  bossTier, DROP, expToNext, killExp, killGold, OFFLINE, wavesFor,
} from '../data/stages';
import { FIRST_ROW, MILEAGE, rollHero, SUMMON_COST_DIA, SUMMON_LEVEL_REWARDS, summonLevel, summonRow } from '../data/summon';
import { isTacticUnlocked, TACTIC_MAP, tacticCost } from '../data/tactics';
import { TUTORIAL_IDS } from '../data/tutorials';
import {
  advanceDay, choose, finishBattle, LAST_DAY, newRun, pickSkill, runRewards, settle, type AdvContext, type AdvRewards,
} from '../engine/adventure';
import {
  achievementState, activity, anvilState, attendReady, bump, chestsReady, CHESTS, grant, guideContext, guideDone, isOpen, passReady, questReady,
  QUESTS, supplyReady, trialReady, type Board,
} from '../engine/progress';
import { rescaleLegacy } from '../engine/legacy';
import { placeHero, moveSlotToCell, removeSlot, swapSlots, autoArrange, type PresetResult } from '../engine/presetOps';
import { computeParty, partyOf } from '../engine/stats';
import { setUnitMode } from '../lib/format';
import { bulkCost, clamp, maxAffordable, pick, safe } from '../lib/math';
import { localDayKey, localWeekKey } from '../lib/time';
import { initialState, restoreSave } from './initial';
import { gameStorage, SAVE_KEY } from './storage';
import type { AutoForge, DungeonId, PickRarity, PresetId, SaveState, Settings } from './types';
import type { OfflineReward } from './uiStore';

export type Multiplier = 1 | 10 | 100 | 'max';

export interface SummonResult {
  heroId: string;
  isNew: boolean;
  shards: number;
  scrolls: number;
}

export type ForgeStep = 'empty' | 'held' | 'dismantled' | 'stopped';

export interface GameActions {
  rewardKill: (stage: number) => void;
  waveCleared: () => void;
  stageCleared: (stage: number) => void;
  bossChallenged: () => void;
  setAutoBoss: (on: boolean) => void;
  toggleSpeed: () => void;

  selectSlot: (slot: number) => void;
  openBox: () => Equip | null;
  equipPending: (slot: number) => void;
  dismantlePending: () => void;
  autoForgeStep: () => ForgeStep;
  setAutoForge: (patch: Partial<AutoForge>) => void;
  enhance: (slot: number, part: PartId, count: number) => boolean;
  startAnvil: () => boolean;
  /** 가속권을 필요한 만큼 쓰거나, 다이아로 남은 시간을 모두 건너뛴다 */
  hasteAnvil: (pay: 'haste' | 'dia') => boolean;
  /** 시간이 다 된 승급을 마무리한다. 레벨이 올랐으면 새 레벨을 돌려준다. */
  finishAnvil: () => number | null;

  buyGrowth: (id: GrowthId, multi: Multiplier) => boolean;
  buyTactic: (id: string, multi: Multiplier) => boolean;

  summon: (count: number) => SummonResult[] | null;
  usePick: (rarity: PickRarity) => SummonResult[] | null;
  useMileage: (rarity: PickRarity) => SummonResult[] | null;
  claimSummonLevel: () => Reward | null;
  promote: (heroId: string) => boolean;

  placeHero: (preset: PresetId, heroId: string, cell: number) => PresetResult;
  moveSlot: (preset: PresetId, slot: number, cell: number) => void;
  swapSlots: (preset: PresetId, a: number, b: number) => void;
  removeSlot: (preset: PresetId, slot: number) => PresetResult;
  autoArrange: (preset: PresetId) => void;
  copyPreset: (from: PresetId, to: PresetId) => void;
  equipRelic: (preset: PresetId, index: number, relic: string | null) => void;
  upgradeRelic: (id: string) => boolean;

  startAdventure: (chapter: number) => void;
  adventureNext: () => void;
  adventureChoose: (index: number) => void;
  adventurePick: (id: string) => void;
  adventureBattleEnd: (won: boolean, hp: number) => void;
  claimAdventure: () => { rewards: AdvRewards; relics: string[]; unlocked: boolean } | null;

  dungeonCleared: (id: DungeonId, level: number) => DungeonReward;
  sweep: (id: DungeonId) => DungeonReward | null;

  arenaResult: (index: number, foeScore: number, won: boolean) => { delta: number; dia: number };
  refreshArena: () => void;
  claimDaily: () => boolean;
  claimTier: () => boolean;

  claimGuide: () => Reward | null;
  /** id를 주면 그 퀘스트만, 없으면 활약도 상자까지 한꺼번에 받는다 */
  claimQuests: (board: Board, id?: string) => Reward | null;
  claimChests: (board: Board) => Reward | null;
  claimAchievements: (id?: string) => Reward | null;
  claimPass: () => Reward | null;
  claimAttendance: () => Reward | null;
  claimSupply: () => Reward | null;
  trialCleared: () => void;
  closeCelebrate: () => void;
  finishTutorial: (id: string) => void;
  closeNotice: () => void;

  rollDay: () => void;
  touch: () => void;
  collectOffline: (reward: OfflineReward) => void;
  setSettings: (patch: Partial<Settings>) => void;
  cheat: (kind: 'dia' | 'box' | 'gold' | 'keys' | 'misc' | 'unlock' | 'restart') => void;
}

export type GameState = SaveState & GameActions;

function grantExp(s: SaveState, amount: number): Pick<SaveState, 'userLevel' | 'userExp'> {
  let level = s.userLevel;
  let exp = safe(s.userExp + amount);
  let guard = 0;
  while (exp >= expToNext(level) && guard < 500) {
    exp -= expToNext(level);
    level += 1;
    guard += 1;
  }
  return { userLevel: level, userExp: exp };
}

function payDungeon(s: SaveState, reward: DungeonReward): Partial<SaveState> {
  return {
    gold: safe(s.gold + (reward.gold ?? 0)),
    scroll: safe(s.scroll + (reward.scroll ?? 0)),
    stone: safe(s.stone + (reward.stone ?? 0)),
    box: safe(s.box + (reward.box ?? 0)),
  };
}

/** 경험치를 모루에 넣는다. 승급 중이면 다음 레벨 몫으로 쌓인다. */
function anvilExp(s: SaveState, gain: number): number {
  return gainAnvilExp(s.anvilLevel + (s.anvilEnd > 0 ? 1 : 0), s.anvilExp, gain);
}

/** 영웅 하나를 얻는다. 중복이면 조각, 최대 별이면 병법서가 된다. heroes를 직접 고친다. */
function gainHero(heroes: SaveState['heroes'], hero: HeroDef): SummonResult {
  const owned = heroes[hero.id];
  if (!owned) {
    heroes[hero.id] = { star: 1, shards: 0 };
    return { heroId: hero.id, isNew: true, shards: 0, scrolls: 0 };
  }
  if (owned.star >= MAX_STAR) return { heroId: hero.id, isNew: false, shards: 0, scrolls: MAXED_DUPLICATE_SCROLLS[hero.rarity] };
  heroes[hero.id] = { ...owned, shards: owned.shards + SHARDS_PER_DUPLICATE };
  return { heroId: hero.id, isNew: false, shards: SHARDS_PER_DUPLICATE, scrolls: 0 };
}

/** 새로 열리는 기능과 해금 선물 */
function unlockAt(s: SaveState, cleared: number): Partial<SaveState> {
  const fresh = featuresAt(cleared).filter((id) => !s.unlocked.includes(id));
  if (fresh.length === 0) return {};
  const gift = mergeRewards(FEATURES.flatMap((f) => (f.grant && fresh.includes(f.id) ? [f.grant] : [])));
  return { ...grant(s, gift), unlocked: [...s.unlocked, ...fresh], celebrate: [...s.celebrate, ...fresh] };
}

/** 유물 n개 획득. 이미 가진 유물은 레벨이 1 오르고, 최대 레벨이면 고대의 기억으로 바뀐다. */
function grantRelics(s: SaveState, count: number): { relics: SaveState['relics']; gained: string[]; memory: number } {
  const relics = { ...s.relics };
  const gained: string[] = [];
  let memory = 0;
  for (let i = 0; i < count; i++) {
    const missing = RELICS.filter((r) => !relics[r.id]);
    // 처음에는 없는 유물이 나올 확률을 높여 장착 칸이 빨리 찬다.
    const def = pick(missing.length > 0 && Math.random() < 0.7 ? missing : RELICS);
    const level = relics[def.id] ?? 0;
    if (level >= RELIC_MAX) memory += 25;
    else relics[def.id] = level + 1;
    gained.push(def.id);
  }
  return { relics, gained, memory };
}

/** 이 장비를 slot에 끼웠을 때의 스테이지덱 전투력 변화 */
export function equipDelta(s: SaveState, slot: number, item: Equip): number {
  const gear = s.gear.map((g, i) => (i === slot ? { ...g, items: { ...g.items, [item.part]: item } } : g));
  return computeParty({ ...s, gear }, 'stage').cp - partyOf(s, 'stage').cp;
}

/** 전투력이 가장 많이 오르는 슬롯 */
export function bestSlotFor(s: SaveState, item: Equip): { slot: number; delta: number } {
  let best = { slot: s.selectedSlot, delta: equipDelta(s, s.selectedSlot, item) };
  s.gear.forEach((_, slot) => {
    if (slot === s.selectedSlot || !s.presets.stage.heroes[slot]) return;
    const delta = equipDelta(s, slot, item);
    if (delta > best.delta) best = { slot, delta };
  });
  return best;
}

export function growthPlan(gold: number, id: GrowthId, level: number, multi: Multiplier): { count: number; cost: number } {
  const g = GROWTH[id];
  const room = g.cap - level;
  const count = multi === 'max' ? Math.max(1, maxAffordable(gold, g.cost, g.costGrowth, level, g.cap)) : multi;
  const n = Math.min(room, count);
  return { count: n, cost: n > 0 ? bulkCost(g.cost, g.costGrowth, level, n) : 0 };
}

export function tacticPlan(scroll: number, id: string, level: number, multi: Multiplier): { count: number; cost: number } {
  const t = TACTIC_MAP.get(id);
  if (!t) return { count: 0, cost: 0 };
  const count = multi === 'max' ? Math.max(1, maxAffordable(scroll, t.cost, t.costGrowth, level, t.max)) : multi;
  const n = Math.min(t.max - level, count);
  return { count: n, cost: n > 0 ? tacticCost(t, level, n) : 0 };
}

export function offlineReward(s: SaveState, now: number): OfflineReward | null {
  // 기기 시계가 뒤로 가면 경과 시간이 음수가 된다. 그때는 보상 없이 넘어간다.
  const elapsed = Math.floor((now - s.lastSeen) / 1000);
  if (elapsed < OFFLINE.minSeconds) return null;
  const seconds = Math.min(elapsed, OFFLINE.maxSeconds);
  const kills = seconds * OFFLINE.killsPerSecond;
  const forge = isOpen(s, 'forge');
  return {
    seconds,
    gold: safe(Math.floor(kills * killGold(s.stage))),
    exp: safe(Math.floor(kills * killExp(s.stage))),
    box: forge ? Math.floor((seconds / 60) * OFFLINE.boxesPerMinute) : 0,
    ticket: isOpen(s, 'summon') ? Math.floor((seconds / 3600) * OFFLINE.ticketsPerHour) : 0,
    scroll: isOpen(s, 'tactic') ? Math.floor((seconds / 3600) * OFFLINE.scrollsPerHour) : 0,
    stone: forge ? Math.floor((seconds / 3600) * OFFLINE.stonesPerHour) : 0,
  };
}

export function adventureContext(s: SaveState): AdvContext {
  const classes = new Set<string>();
  for (const id of s.presets.stage.heroes) {
    const hero = id ? HERO_MAP.get(id) : undefined;
    if (hero) classes.add(hero.cls);
  }
  return { rng: Math.random, classes, stage: s.stage };
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => {
      const applyPreset = (id: PresetId, result: PresetResult): PresetResult => {
        if (result.ok) set((s) => ({ presets: { ...s.presets, [id]: result.preset } }));
        return result;
      };
      return {
        ...initialState(),

        // ── 스테이지 ──────────────────────────────
        rewardKill: (stage) =>
          set((s) => {
            const roll = (open: boolean, p: number) => (open && Math.random() < p ? 1 : 0);
            const forge = isOpen(s, 'forge');
            const gold = Math.ceil(killGold(stage) * (0.85 + Math.random() * 0.3));
            const box = roll(forge, DROP.box);
            return {
              gold: safe(s.gold + gold),
              box: s.box + box,
              ticket: s.ticket + roll(isOpen(s, 'summon'), DROP.ticket),
              scroll: s.scroll + roll(isOpen(s, 'tactic'), DROP.scroll),
              stone: s.stone + roll(forge, DROP.stone),
              ...grantExp(s, killExp(stage)),
              ...bump(s, { kill: 1, earnGold: gold, earnBox: box }),
            };
          }),
        waveCleared: () => set((s) => ({ waves: Math.min(wavesFor(s.stage), s.waves + 1) })),
        bossChallenged: () => set((s) => bump(s, { challenge: 1 })),
        stageCleared: (stage) =>
          set((s) => {
            if (stage !== s.stage) return s;
            const d = DROP.boss[bossTier(stage)];
            const leader = s.heroes[LEADER_ID] ?? { star: 1, shards: 0 };
            const gold = Math.ceil(killGold(stage) * DROP.bossGold);
            const forge = isOpen(s, 'forge');
            const box = forge ? d.box : 0;
            const next: SaveState = {
              ...s,
              stage: s.stage + 1,
              waves: 0,
              gold: safe(s.gold + gold),
              box: s.box + box,
              stone: s.stone + (forge ? d.stone : 0),
              ticket: s.ticket + (isOpen(s, 'summon') ? d.ticket : 0),
              dia: s.dia + (isOpen(s, 'summon') ? d.dia : 0),
              scroll: s.scroll + (isOpen(s, 'tactic') ? d.scroll : 0),
              heroes: isOpen(s, 'summon') ? { ...s.heroes, [LEADER_ID]: { ...leader, shards: leader.shards + d.leaderShards } } : s.heroes,
              ...grantExp(s, killExp(stage) * 12),
              ...bump(s, { boss: 1, earnGold: gold, earnBox: box }),
            };
            return { ...next, ...unlockAt(next, stage) };
          }),
        setAutoBoss: (autoBoss) => set({ autoBoss }),
        toggleSpeed: () => set((s) => ({ speed: s.speed === 1 ? 2 : 1 })),

        // ── 단조 ────────────────────────────────
        selectSlot: (slot) => set({ selectedSlot: clamp(slot, 0, 4) }),
        openBox: () => {
          const s = get();
          if (s.pending || s.box < 1) return null;
          const item = rollEquip(rollGrade(s.anvilLevel), s.stage);
          set({
            box: s.box - 1, pending: item, anvilExp: anvilExp(s, ANVIL_OPEN_EXP), boxesOpened: s.boxesOpened + 1, ...bump(s, { forge: 1 }),
          });
          return item;
        },
        equipPending: (slot) =>
          set((s) => {
            const item = s.pending;
            const gear = s.gear[slot];
            if (!item || !gear) return s;
            const old = gear.items[item.part];
            const value = old ? dismantleValue(old) : { gold: 0, exp: 0 };
            return {
              pending: null,
              gear: s.gear.map((g, i) => (i === slot ? { ...g, items: { ...g.items, [item.part]: item } } : g)),
              gold: safe(s.gold + value.gold),
              anvilExp: anvilExp(s, value.exp),
            };
          }),
        dismantlePending: () =>
          set((s) => {
            if (!s.pending) return s;
            const value = dismantleValue(s.pending);
            return { pending: null, gold: safe(s.gold + value.gold), anvilExp: anvilExp(s, value.exp) };
          }),
        autoForgeStep: () => {
          const s = get();
          if (s.pending) return 'held';
          const item = s.openBox();
          if (!item) return 'empty';
          const now = get();
          const { gradeOn, grade, cpOn, scope } = now.autoForge;
          if (cpOn) {
            const best = scope === 'all' ? bestSlotFor(now, item) : { slot: now.selectedSlot, delta: equipDelta(now, now.selectedSlot, item) };
            if (best.delta > 0) {
              if (best.slot !== now.selectedSlot) set({ selectedSlot: best.slot });
              return 'stopped';
            }
          }
          if (gradeOn && item.grade >= grade) return 'stopped';
          now.dismantlePending();
          return 'dismantled';
        },
        setAutoForge: (patch) => set((s) => ({ autoForge: { ...s.autoForge, ...patch } })),
        enhance: (slot, part, count) => {
          const s = get();
          const gear = s.gear[slot];
          if (!gear) return false;
          const level = gear.enhance[part];
          const n = Math.min(count, ENHANCE_CAP - level);
          const cost = enhanceCost(level, n);
          if (n <= 0 || s.stone < cost.stone || s.gold < cost.gold) return false;
          set({
            stone: s.stone - cost.stone,
            gold: s.gold - cost.gold,
            gear: s.gear.map((g, i) => (i === slot ? { ...g, enhance: { ...g.enhance, [part]: level + n } } : g)),
            ...bump(s, { enhance: n, spend: cost.gold }),
          });
          return true;
        },
        startAnvil: () => {
          const s = get();
          const a = anvilState(s);
          if (!a.full || s.gold < a.gold) return false;
          set({
            gold: s.gold - a.gold, anvilExp: 0, anvilEnd: Date.now() + (ANVIL_TIME[s.anvilLevel - 1] ?? 60) * 1000, ...bump(s, { spend: a.gold }),
          });
          return true;
        },
        hasteAnvil: (pay) => {
          const s = get();
          const left = Math.ceil((s.anvilEnd - Date.now()) / 1000);
          if (s.anvilEnd <= 0 || left <= 0) return false;
          if (pay === 'dia') {
            const dia = hasteDia(left);
            if (s.dia < dia) return false;
            set({ dia: s.dia - dia, anvilEnd: Date.now() });
            return true;
          }
          const n = Math.min(s.haste, Math.ceil(left / HASTE_SECONDS));
          if (n < 1) return false;
          set({ haste: s.haste - n, anvilEnd: s.anvilEnd - n * HASTE_SECONDS * 1000 });
          return true;
        },
        finishAnvil: () => {
          const s = get();
          if (s.anvilEnd <= 0 || Date.now() < s.anvilEnd) return null;
          set({ anvilLevel: s.anvilLevel + 1, anvilEnd: 0 });
          return s.anvilLevel + 1;
        },

        // ── 성장 ────────────────────────────────
        buyGrowth: (id, multi) => {
          const s = get();
          const plan = growthPlan(s.gold, id, s.growth[id], multi);
          if (plan.count <= 0 || plan.cost > s.gold) return false;
          set({
            gold: s.gold - plan.cost, growth: { ...s.growth, [id]: s.growth[id] + plan.count }, ...bump(s, { growth: plan.count, spend: plan.cost }),
          });
          return true;
        },
        buyTactic: (id, multi) => {
          const s = get();
          const def = TACTIC_MAP.get(id);
          if (!def || !isTacticUnlocked(def, s.tactics)) return false;
          const level = s.tactics[id] ?? 0;
          const plan = tacticPlan(s.scroll, id, level, multi);
          if (plan.count <= 0 || plan.cost > s.scroll) return false;
          set({ scroll: s.scroll - plan.cost, tactics: { ...s.tactics, [id]: level + plan.count }, ...bump(s, { tactic: plan.count }) });
          return true;
        },

        // ── 소환 ────────────────────────────────
        summon: (count) => {
          const s = get();
          // 소환권을 먼저 쓰고 모자란 만큼만 다이아로 낸다.
          const tickets = Math.min(s.ticket, count);
          const dia = (count - tickets) * SUMMON_COST_DIA;
          if (s.dia < dia) return null;
          const heroes = { ...s.heroes };
          const results = Array.from({ length: count }, (_, i) => {
            const n = s.summonCount + i;
            return gainHero(heroes, rollHero(n < 10 ? FIRST_ROW : summonRow(summonLevel(n))));
          });
          set({
            ticket: s.ticket - tickets, dia: s.dia - dia, summonCount: s.summonCount + count, mileage: s.mileage + count, heroes,
            scroll: s.scroll + results.reduce((sum, r) => sum + r.scrolls, 0), ...bump(s, { summon: count }),
          });
          return results;
        },
        usePick: (rarity) => {
          const s = get();
          if (s.picks[rarity] < 1) return null;
          const heroes = { ...s.heroes };
          const result = gainHero(heroes, pick(SUMMON_POOL[rarity]));
          set({ picks: { ...s.picks, [rarity]: s.picks[rarity] - 1 }, heroes, scroll: s.scroll + result.scrolls });
          return [result];
        },
        useMileage: (rarity) => {
          const s = get();
          const cost = MILEAGE.find((m) => m.rarity === rarity)?.cost ?? Infinity;
          if (s.mileage < cost) return null;
          const heroes = { ...s.heroes };
          const result = gainHero(heroes, pick(SUMMON_POOL[rarity]));
          set({ mileage: s.mileage - cost, heroes, scroll: s.scroll + result.scrolls });
          return [result];
        },
        claimSummonLevel: () => {
          const s = get();
          const upto = Math.min(SUMMON_LEVEL_REWARDS.length, summonLevel(s.summonCount) - 1);
          if (s.summonClaimed >= upto) return null;
          const reward = mergeRewards(SUMMON_LEVEL_REWARDS.slice(s.summonClaimed, upto));
          set({ ...grant(s, reward), summonClaimed: upto });
          return reward;
        },
        promote: (heroId) => {
          const s = get();
          const hero = s.heroes[heroId];
          if (!hero || hero.star >= MAX_STAR) return false;
          const cost = STAR_COST[hero.star - 1] ?? Infinity;
          if (hero.shards < cost) return false;
          const star = hero.star + 1;
          let shards = hero.shards - cost;
          let scroll = s.scroll;
          if (star >= MAX_STAR && shards > 0) {
            scroll += Math.floor(shards / SHARDS_PER_DUPLICATE) * MAXED_DUPLICATE_SCROLLS[getHero(heroId).rarity];
            shards = 0;
          }
          set({ heroes: { ...s.heroes, [heroId]: { star, shards } }, scroll, ...bump(s, { star: 1 }) });
          return true;
        },

        // ── 편성 ────────────────────────────────
        placeHero: (id, heroId, cell) => applyPreset(id, placeHero(get().presets[id], heroId, cell, openSlots(get().unlocked))),
        moveSlot: (id, slot, cell) => void applyPreset(id, moveSlotToCell(get().presets[id], slot, cell)),
        swapSlots: (id, a, b) => {
          if (Math.max(a, b) < openSlots(get().unlocked)) applyPreset(id, swapSlots(get().presets[id], a, b));
        },
        removeSlot: (id, slot) => applyPreset(id, removeSlot(get().presets[id], slot)),
        autoArrange: (id) => set((s) => ({ presets: { ...s.presets, [id]: autoArrange(s.presets[id], s.heroes, openSlots(s.unlocked)) } })),
        copyPreset: (from, to) => set((s) => ({ presets: { ...s.presets, [to]: structuredClone(s.presets[from]) } })),
        equipRelic: (id, index, relic) =>
          set((s) => {
            if (relic && (!s.relics[relic] || RELIC_MAP.get(relic)?.family !== RELIC_SLOTS[index])) return s;
            const preset = s.presets[id];
            const relics = preset.relics.map((r, i) => (i === index ? relic : r === relic ? null : r));
            return { presets: { ...s.presets, [id]: { ...preset, relics } } };
          }),
        upgradeRelic: (id) => {
          const s = get();
          const level = s.relics[id] ?? 0;
          const cost = relicCost(level);
          if (level <= 0 || level >= RELIC_MAX || s.memory < cost) return false;
          set({ memory: s.memory - cost, relics: { ...s.relics, [id]: level + 1 } });
          return true;
        },

        // ── 모험 ────────────────────────────────
        startAdventure: (chapter) =>
          set((s) => {
            if (s.adventure.run || chapter > s.adventure.chapter) return s;
            const run = newRun(Math.max(1, chapter));
            settle(run, Math.random); // 출발 선물 기술을 첫날 전에 고르게 한다
            return { adventure: { ...s.adventure, run } };
          }),
        adventureNext: () =>
          set((s) => {
            if (!s.adventure.run) return s;
            const run = advanceDay(s.adventure.run, adventureContext(s));
            return { adventure: { ...s.adventure, run }, ...bump(s, { adventure: Math.max(0, run.day - s.adventure.run.day) }) };
          }),
        adventureChoose: (index) =>
          set((s) => (s.adventure.run ? { adventure: { ...s.adventure, run: choose(s.adventure.run, index, adventureContext(s)) } } : s)),
        adventurePick: (id) =>
          set((s) => (s.adventure.run ? { adventure: { ...s.adventure, run: pickSkill(s.adventure.run, id, adventureContext(s)) } } : s)),
        adventureBattleEnd: (won, hp) =>
          set((s) => (s.adventure.run ? { adventure: { ...s.adventure, run: finishBattle(s.adventure.run, won, hp, adventureContext(s)) } } : s)),
        claimAdventure: () => {
          const s = get();
          const run = s.adventure.run;
          if (!run) return null;
          const rewards = runRewards(run);
          const got = grantRelics(s, rewards.relics);
          const reached = run.status === 'lose' ? run.day - 1 : run.day;
          const unlocked = run.status === 'win' && reached >= LAST_DAY && run.chapter === s.adventure.chapter;
          set({
            gold: safe(s.gold + rewards.gold),
            box: s.box + rewards.box,
            ticket: s.ticket + rewards.ticket,
            dia: s.dia + rewards.dia,
            memory: s.memory + rewards.memory + got.memory,
            relics: got.relics,
            adventure: {
              chapter: unlocked ? s.adventure.chapter + 1 : s.adventure.chapter,
              bestDay: unlocked ? 0 : run.chapter === s.adventure.chapter ? Math.max(s.adventure.bestDay, reached) : s.adventure.bestDay,
              run: null,
            },
          });
          return { rewards, relics: got.gained, unlocked };
        },

        // ── 던전 ────────────────────────────────
        dungeonCleared: (id, level) => {
          const s = get();
          const reward = DUNGEONS[id].reward(level);
          const d = s.dungeons[id];
          set({
            ...payDungeon(s, reward),
            dungeons: { ...s.dungeons, [id]: { best: Math.max(d.best, level), keys: Math.max(0, d.keys - 1) } },
            ...bump(s, { dungeon: 1 }),
          });
          return reward;
        },
        sweep: (id) => {
          const s = get();
          const d = s.dungeons[id];
          if (d.best < 1 || d.keys < 1) return null;
          const reward = DUNGEONS[id].reward(d.best);
          set({ ...payDungeon(s, reward), dungeons: { ...s.dungeons, [id]: { ...d, keys: d.keys - 1 } }, ...bump(s, { dungeon: 1 }) });
          return reward;
        },

        // ── 결투장 ───────────────────────────────
        arenaResult: (index, foeScore, won) => {
          const s = get();
          const a = s.arena;
          const delta = won ? winPoints(a.score, foeScore) : -losePoints(a.score, foeScore);
          const dia = won ? 30 : 10;
          const beaten = won ? [...a.beaten, index] : a.beaten;
          const cleared = beaten.length >= FOE_OFFSETS.length;
          const score = Math.max(0, a.score + delta);
          set({
            dia: s.dia + dia,
            ...bump(s, { arena: 1 }),
            arena: {
              ...a,
              score,
              tries: Math.max(0, a.tries - 1),
              wins: a.wins + (won ? 1 : 0),
              losses: a.losses + (won ? 0 : 1),
              beaten: cleared ? [] : beaten,
              seed: cleared ? a.seed + 1 : a.seed,
              listScore: cleared ? score : a.listScore,
            },
          });
          return { delta, dia };
        },
        refreshArena: () => set((s) => ({ arena: { ...s.arena, seed: s.arena.seed + 1, listScore: s.arena.score, beaten: [] } })),
        claimDaily: () => {
          const s = get();
          if (s.arena.dailyClaimed) return false;
          const r = TIERS[tierIndex(s.arena.score)]?.daily;
          if (!r) return false;
          set({ dia: s.dia + r.dia, ticket: s.ticket + r.ticket, arena: { ...s.arena, dailyClaimed: true } });
          return true;
        },
        claimTier: () => {
          const s = get();
          const next = s.arena.tierClaimed + 1;
          const r = TIERS[next]?.first;
          if (!r || tierIndex(s.arena.score) < next) return false;
          set({
            dia: s.dia + r.dia, ticket: s.ticket + r.ticket, memory: s.memory + r.memory,
            arena: { ...s.arena, tierClaimed: next },
          });
          return true;
        },

        // ── 숙제 ────────────────────────────────
        claimGuide: () => {
          const s = get();
          if (!guideDone(s)) return null;
          const reward = s.guide.reward;
          const paid: SaveState = { ...s, ...grant(s, reward) };
          set({ ...grant(s, reward), guide: makeGuide(s.guide.index + 1, guideContext(paid)) });
          return reward;
        },
        claimQuests: (board, id) => {
          const s = get();
          const ready = QUESTS[board].filter((q) => questReady(s[board], q) && (!id || q.id === id));
          if (ready.length === 0) return id ? null : s.claimChests(board);
          const before = activity(board, s[board]);
          const tally = { ...s[board], claimed: [...s[board].claimed, ...ready.map((q) => q.id)] };
          const reward = mergeRewards(ready.map((q) => q.reward));
          let next: SaveState = { ...s, ...grant(s, reward), [board]: tally };
          if (board === 'daily' && before < 100 && activity(board, tally) >= 100) next = { ...next, ...bump(next, { full: 1 }) };
          set(next);
          if (id) return reward;
          const chests = get().claimChests(board);
          return chests ? mergeRewards([reward, chests]) : reward;
        },
        claimChests: (board) => {
          const s = get();
          const tally = s[board];
          const n = chestsReady(board, tally);
          if (n === 0) return null;
          const reward = mergeRewards(CHESTS[board].slice(tally.chests, tally.chests + n));
          set({ ...grant(s, reward), [board]: { ...tally, chests: tally.chests + n } });
          return reward;
        },
        claimAchievements: (id) => {
          const s = get();
          const achievements = { ...s.achievements };
          const rewards: Reward[] = [];
          for (const def of ACHIEVEMENTS) {
            if (id && def.id !== id) continue;
            // 한꺼번에 여러 단계를 넘었으면 차례로 모두 받는다. 하나만 고르면 한 단계만 받는다.
            for (let guard = 0; guard < (id ? 1 : 200); guard++) {
              const st = achievementState({ ...s, achievements }, def);
              if (!st.ready || st.done) break;
              achievements[def.id] = st.tier + 1;
              rewards.push(def.reward);
            }
          }
          if (rewards.length === 0) return null;
          const reward = mergeRewards(rewards);
          set({ ...grant(s, reward), achievements });
          return reward;
        },
        claimPass: () => {
          const s = get();
          const n = passReady(s);
          if (n === 0) return null;
          const reward = mergeRewards(Array.from({ length: n }, (_, i) => passStep(s.pass + i).reward));
          set({ ...grant(s, reward), pass: s.pass + n });
          return reward;
        },
        claimAttendance: () => {
          const s = get();
          if (!attendReady(s)) return null;
          const reward = ATTENDANCE[s.attendance.count % ATTENDANCE.length] ?? {};
          set({ ...grant(s, reward), attendance: { ...s.attendance, count: s.attendance.count + 1, last: localDayKey() } });
          return reward;
        },
        claimSupply: () => {
          const s = get();
          if (!supplyReady(s)) return null;
          set({ ...grant(s, SUPPLY), attendance: { ...s.attendance, supply: localDayKey() }, ...bump(s, { supply: 1 }) });
          return SUPPLY;
        },
        trialCleared: () => set((s) => (trialReady(s) ? { rank: Math.min(RANKS.length - 1, s.rank + 1) } : s)),
        closeCelebrate: () => set((s) => ({ celebrate: s.celebrate.slice(1) })),
        finishTutorial: (id) => set((s) => (s.tutorials.includes(id) ? s : { tutorials: [...s.tutorials, id] })),
        closeNotice: () => set({ notice: null }),

        // ── 시간·설정 ─────────────────────────────
        rollDay: () =>
          set((s) => {
            const day = localDayKey();
            const week = localWeekKey();
            const patch: Partial<SaveState> = {};
            if (s.daily.key !== day) patch.daily = { key: day, counts: {}, claimed: [], chests: 0 };
            if (s.weekly.key !== week) patch.weekly = { key: week, counts: {}, claimed: [], chests: 0 };
            if (day === s.day) return Object.keys(patch).length > 0 ? patch : s;
            return {
              ...patch,
              day,
              dungeons: Object.fromEntries(
                DUNGEON_IDS.map((id) => [id, { ...s.dungeons[id], keys: Math.max(DAILY_KEYS, s.dungeons[id].keys) }]),
              ) as SaveState['dungeons'],
              arena: { ...s.arena, tries: Math.max(ARENA_TRIES, s.arena.tries), dailyClaimed: false },
            };
          }),
        touch: () => set({ lastSeen: Date.now() }),
        collectOffline: (r) =>
          set((s) => ({
            gold: safe(s.gold + r.gold),
            box: s.box + r.box,
            ticket: s.ticket + r.ticket,
            scroll: s.scroll + r.scroll,
            stone: s.stone + r.stone,
            ...grantExp(s, r.exp),
          })),
        setSettings: (patch) => {
          if (patch.unit) setUnitMode(patch.unit);
          set((s) => ({ settings: { ...s.settings, ...patch } }));
        },
        cheat: (kind) =>
          set((s) => {
            switch (kind) {
              case 'dia':
                return { dia: s.dia + 100000 };
              case 'box':
                return { box: s.box + 500 };
              case 'gold':
                return { gold: safe(s.gold + Math.max(1e6, killGold(s.stage) * 20000)) };
              case 'keys':
                return {
                  dungeons: Object.fromEntries(
                    DUNGEON_IDS.map((id) => [id, { ...s.dungeons[id], keys: s.dungeons[id].keys + DAILY_KEYS }]),
                  ) as SaveState['dungeons'],
                  arena: { ...s.arena, tries: s.arena.tries + ARENA_TRIES, dailyClaimed: false },
                };
              case 'misc':
                return { stone: s.stone + 5000, scroll: s.scroll + 1000, memory: s.memory + 500, ticket: s.ticket + 100, haste: s.haste + 50 };
              case 'unlock': {
                const gift = mergeRewards(FEATURES.flatMap((f) => (f.grant && !s.unlocked.includes(f.id) ? [f.grant] : [])));
                return { ...grant(s, gift), unlocked: [...FEATURE_IDS], celebrate: [], tutorials: [...TUTORIAL_IDS] };
              }
              case 'restart':
                return { ...initialState(), settings: s.settings };
            }
          }),
      };
    },
    {
      name: SAVE_KEY,
      version: 2,
      storage: gameStorage,
      partialize: (s): SaveState => {
        const { userLevel, userExp, gold, dia, ticket, box, stone, scroll, memory, haste, picks, stage, waves, autoBoss, speed, heroes, presets, gear, selectedSlot, anvilLevel, anvilExp, anvilEnd, boxesOpened, pending, autoForge, growth, tactics, summonCount, mileage, summonClaimed, rank, relics, adventure, dungeons, arena, unlocked, celebrate, tutorials, guide, counters, daily, weekly, achievements, pass, attendance, notice, day, lastSeen, settings } = s;
        return { userLevel, userExp, gold, dia, ticket, box, stone, scroll, memory, haste, picks, stage, waves, autoBoss, speed, heroes, presets, gear, selectedSlot, anvilLevel, anvilExp, anvilEnd, boxesOpened, pending, autoForge, growth, tactics, summonCount, mileage, summonClaimed, rank, relics, adventure, dungeons, arena, unlocked, celebrate, tutorials, guide, counters, daily, weekly, achievements, pass, attendance, notice, day, lastSeen, settings };
      },
      // 형태는 restoreSave가 필드 단위로 복구한다. v1은 난이도 곡선이 달라 표시만 해 두고 아래에서 스테이지를 맞춘다.
      migrate: (saved, version) => (version < 2 && saved && typeof saved === 'object' ? { ...saved, legacy: true } : saved) as SaveState,
      merge: (saved, current) => {
        if (!saved) return current;
        const state = restoreSave(saved);
        return { ...current, ...('legacy' in (saved as object) ? rescaleLegacy(state) : state) };
      },
    },
  ),
);

setUnitMode(useGame.getState().settings.unit);

