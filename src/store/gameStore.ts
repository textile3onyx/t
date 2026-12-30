import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { announce } from '../core/news';
import { ARENA_TRIES, FOE_OFFSETS, losePoints, tierIndex, TIERS, winPoints } from '../data/arena';
import { DAILY_KEYS, DUNGEON_IDS, DUNGEONS, type DungeonReward } from '../data/dungeons';
import {
  ANVIL_OPEN_EXP, ANVIL_TIME, dismantleValue, ENHANCE_CAP, enhanceCost, gainAnvilExp, HASTE_SECONDS, hasteDia, rollEquip, rollGrade, type Equip,
  type PartId,
} from '../data/equipment';
import { fameReward } from '../data/fame';
import { FEATURE_IDS, FEATURES, openSlots } from '../data/features';
import { GROWTH, type GrowthId } from '../data/growth';
import {
  COMPANIONS, HERO_MAP, LEADER_ID, MAX_STAR, SHARDS_PER_DUPLICATE, STAR_COST, SUMMON_POOL, SURPLUS_ESSENCE, type HeroDef,
} from '../data/heroes';
import {
  ATTEND_REWARD, COOP_CHESTS, DONATE, GUILD_FOUND_DIA, GUILD_SHOP, GUILD_SKILL_MAX, guildSkill, guildSkillCost, GUILDS, raidReward, RAID,
  type CrestId, type GuildSkillId,
} from '../data/guild';
import { AD_TICKETS, OFFER_LIFE, OFFER_MAX, offerView, STUCK_LOSSES } from '../data/offers';
import { FRAME_MAP, nameError, RENAME_DIA, TITLE_MAP } from '../data/profile';
import { ACHIEVEMENTS, ATTENDANCE, makeGuide, passStep, SUPPLY } from '../data/quests';
import { RANKS } from '../data/ranks';
import { mergeRewards, type Reward } from '../data/rewards';
import { RELICS, RELIC_COST_DIA, RELIC_GRADES, RELIC_MAX, RELIC_OVERFLOW, RELIC_SLOTS, relicCost, rollRelic, type RelicDef } from '../data/relics';
import {
  ARENA_COIN, BUFF_STACK_MS, BUFFS, dealOffers, EXCHANGE, FREE_SUPPLY, MONTHLY, PACKAGES, REFRESH_DIA, REFRESH_MAX, type BuffId,
} from '../data/shop';
import {
  bossTier, DROP, expToNext, killExp, killGold, OFFLINE, stageLabel, wavesFor,
} from '../data/stages';
import {
  BANNER_MAP, bannerHero, FIRST_ROW, MILEAGE, PICKUP_COST_DIA, rollHero, rollPickup, SUMMON_COST_DIA, SUMMON_LEVEL_REWARDS, summonLevel, summonRow, type BannerId,
} from '../data/summon';
import { BRAG_DIA } from '../data/social';
import { isSkin, skinOf, type SkinPart } from '../data/skins';
import { isTacticUnlocked, TACTIC_MAP, tacticCost } from '../data/tactics';
import { TUTORIAL_IDS } from '../data/tutorials';
import {
  advanceDay, choose, finishBattle, LAST_DAY, newRun, pickSkill, runRewards, settle, type AdvContext, type AdvRewards,
} from '../engine/adventure';
import {
  achievementState, activity, anvilState, attendReady, bump, chestsReady, CHESTS, freshFeatures, grant, guideContext, guideDone, isOpen, monthlyReady, passReady, questReady,
  QUESTS, supplyReady, trialReady, type Board,
} from '../engine/progress';
import { guildPoints, measureBasis, raidPlace } from '../engine/guild';
import { settleLegacy } from '../engine/legacy';
import { freshHonors, hasFrame, hasTitle } from '../engine/profile';
import { placeHero, moveSlotToCell, removeSlot, swapSlots, autoArrange, type PresetResult } from '../engine/presetOps';
import { computeParty, partyOf } from '../engine/stats';
import { setUnitMode } from '../lib/format';
import { bulkCost, clamp, maxAffordable, pick, safe } from '../lib/math';
import { localDayKey, localWeekKey } from '../lib/time';
import { emptyGuild, emptyGuildDay, initialState, restoreSave, SAVE_VERSION } from './initial';
import { gameStorage, SAVE_KEY } from './storage';
import type { AutoForge, DungeonId, FameRecord, PickRarity, PresetId, SaveState, Settings } from './types';
import type { OfflineReward } from './uiStore';

export type Multiplier = 1 | 10 | 100 | 'max';

export interface SummonResult {
  heroId: string;
  isNew: boolean;
  shards: number;
  /** 픽업 천장으로 확정된 영웅 */
  sure?: boolean;
}

export interface RelicResult {
  id: string;
  isNew: boolean;
  /** 얻은 뒤의 레벨. 최대 레벨이었다면 memory만 늘어난다. */
  level: number;
  memory: number;
}

export type ForgeStep = 'empty' | 'held' | 'dismantled' | 'stopped';

/** 처치 한 번에 떨어진 것. 화면이 바닥에 뿌리고 빨아들인다. */
export interface KillDrops {
  gold: number;
  box: number;
  ticket: number;
  scroll: number;
  stone: number;
}

export interface GameActions {
  rewardKill: (stage: number) => KillDrops;
  waveCleared: () => void;
  stageCleared: (stage: number) => void;
  bossChallenged: () => void;
  /** 보스에게 졌다. 연달아 지면 지원 보급이 뜬다 */
  bossFailed: () => void;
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
  /** 가속권을 count장까지(없으면 필요한 만큼) 쓰거나, 다이아로 남은 시간을 모두 건너뛴다 */
  hasteAnvil: (pay: 'haste' | 'dia', count?: number) => boolean;
  /** 시간이 다 된 승급을 마무리한다. 레벨이 올랐으면 새 레벨을 돌려준다. */
  finishAnvil: () => number | null;

  buyGrowth: (id: GrowthId, multi: Multiplier) => boolean;
  buyTactic: (id: string, multi: Multiplier) => boolean;

  summon: (count: number) => SummonResult[] | null;
  summonPickup: (banner: BannerId, count: number) => SummonResult[] | null;
  summonRelic: (count: number) => RelicResult[] | null;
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

  arenaResult: (index: number, foeScore: number, won: boolean) => { delta: number; dia: number; coin: number };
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

  /** 닉네임을 정하거나 바꾼다. 성공하면 null, 아니면 이유를 돌려준다. */
  setName: (name: string) => string | null;
  wearTitle: (id: string) => void;
  wearFrame: (id: string) => void;
  /** 조건을 새로 채운 칭호·테두리를 영구 보유로 적고, 새로 얻은 id를 돌려준다 */
  checkHonors: () => string[];

  /** 형상변환. null이면 실제 장비의 모습으로 돌아간다 */
  wearSkin: (part: SkinPart, id: string | null) => void;
  setCpTier: (tier: number) => void;
  claimFame: () => Reward | null;
  seeOffer: (id: string) => void;
  dropOffers: () => void;
  /** 특가를 다이아나 광고 티켓으로 산다 */
  buyOffer: (id: string, pay: 'dia' | 'ad') => Reward | null;
  /** 오늘 첫 자랑이면 다이아를 받고 true */
  brag: () => boolean;

  joinGuild: (id: string) => boolean;
  foundGuild: (name: string, crest: CrestId, color: string) => boolean;
  leaveGuild: () => void;
  guildAttend: () => Reward | null;
  guildDonate: (pay: 'gold' | 'dia') => boolean;
  claimCoop: () => Reward | null;
  /** 토벌 한 번의 피해를 기록하고 순위와 보상을 돌려준다 */
  raidDone: (damage: number) => { place: number; before: number; reward: Reward };
  learnGuildSkill: (id: GuildSkillId) => boolean;
  buyGuildGood: (id: string) => { reward: Reward } | { heroId: string } | { title: string } | null;

  claimFree: () => Reward | null;
  refreshShop: () => boolean;
  buyDeal: (id: string) => Reward | null;
  exchange: (id: string) => { reward: Reward } | { heroId: string } | { title: string } | null;
  sellSurplus: () => number;
  buyBuff: (id: BuffId) => boolean;
  buyMonthly: () => boolean;
  claimMonthly: () => Reward | null;
  buyPackage: (id: string) => Reward | null;
  closeCelebrate: () => void;
  finishTutorial: (id: string) => void;
  closeNotice: () => void;

  rollDay: () => void;
  touch: () => void;
  collectOffline: (reward: OfflineReward) => void;
  setSettings: (patch: Partial<Settings>) => void;
  cheat: (kind: 'dia' | 'box' | 'gold' | 'keys' | 'misc' | 'haste' | 'unlock' | 'restart') => void;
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
    haste: safe(s.haste + (reward.haste ?? 0)),
  };
}

/** 경험치를 모루에 넣는다. 승급 중이면 다음 레벨 몫으로 쌓인다. */
function anvilExp(s: SaveState, gain: number): number {
  return gainAnvilExp(s.anvilLevel + (s.anvilEnd > 0 ? 1 : 0), s.anvilExp, gain);
}

/** 영웅 하나를 얻는다. 중복이면 조각이 되고, ★5의 조각은 교환소에서 정수로 바꾼다. heroes를 직접 고친다. */
function gainHero(heroes: SaveState['heroes'], hero: HeroDef): SummonResult {
  const owned = heroes[hero.id];
  if (!owned) {
    heroes[hero.id] = { star: 1, shards: 0 };
    return { heroId: hero.id, isNew: true, shards: 0 };
  }
  heroes[hero.id] = { ...owned, shards: owned.shards + SHARDS_PER_DUPLICATE };
  return { heroId: hero.id, isNew: false, shards: SHARDS_PER_DUPLICATE };
}

/** 기간 한정 특가를 띄운다. 같은 기록(log)으로는 다시 뜨지 않는다. */
function openOffer(s: SaveState, id: string, log = id): Partial<SaveState> {
  if (!isOpen(s, 'summon') || s.offerLog.includes(log) || !offerView(id)) return {};
  const now = Date.now();
  const offers = [...s.offers.filter((o) => o.until > now && o.id !== id), { id, until: now + OFFER_LIFE, seen: false }].slice(-OFFER_MAX);
  // 날마다 뜨는 지원 보급은 지난 날짜 기록을 치워 목록이 자라지 않게 한다.
  return { offers, offerLog: [...s.offerLog.filter((x) => !x.startsWith('stuck@') || !log.startsWith('stuck@')), log] };
}

/** 소환 결과에서 자랑할 만한 동료를 서버에 알리고, 그 등급을 처음 얻었다면 특가를 연다. */
function heroNews(s: SaveState, results: readonly SummonResult[]): Partial<SaveState> {
  const got = results.map((r) => HERO_MAP.get(r.heroId)).filter((h): h is HeroDef => h !== undefined);
  for (const h of got.filter((x) => x.rarity === 'UR' || x.rarity === 'SSR').slice(0, 2)) announce({ kind: h.rarity as 'UR' | 'SSR', what: h.name });
  let next = s;
  for (const rarity of ['SR', 'SSR', 'UR'] as const) {
    const had = Object.keys(s.heroes).some((id) => HERO_MAP.get(id)?.rarity === rarity);
    if (!had && got.some((h) => h.rarity === rarity)) next = { ...next, ...openOffer(next, `first${rarity}`) };
  }
  return next === s ? {} : { offers: next.offers, offerLog: next.offerLog };
}

/** 새로 열리는 기능과 해금 선물 */
function unlockAt(s: SaveState): Partial<SaveState> {
  const fresh = freshFeatures(s);
  if (fresh.length === 0) return {};
  const gift = mergeRewards(FEATURES.flatMap((f) => (f.grant && fresh.includes(f.id) ? [f.grant] : [])));
  return { ...grant(s, gift), unlocked: [...s.unlocked, ...fresh], celebrate: [...s.celebrate, ...fresh] };
}

/** 유물 하나를 얻는다. 이미 가진 유물은 레벨이 1 오르고, 최대 레벨이면 고대의 기억으로 바뀐다. relics를 직접 고친다. */
function gainRelic(relics: SaveState['relics'], def: RelicDef): RelicResult {
  const level = relics[def.id] ?? 0;
  if (level >= RELIC_MAX) return { id: def.id, isNew: false, level, memory: RELIC_OVERFLOW[def.grade] };
  relics[def.id] = level + 1;
  return { id: def.id, isNew: level === 0, level: level + 1, memory: 0 };
}

/** 모험 보상 유물. 장착 칸이 찰 때까지는 없는 유물을 먼저 준다. */
function grantRelics(s: SaveState, count: number): { relics: SaveState['relics']; gained: string[]; memory: number } {
  const relics = { ...s.relics };
  const results = Array.from({ length: count }, () => {
    const missing = RELICS.filter((r) => r.grade === RELIC_GRADES[0] && !relics[r.id]);
    return gainRelic(relics, Object.keys(relics).length < RELIC_SLOTS && missing.length > 0 ? pick(missing) : rollRelic());
  });
  return { relics, gained: results.map((r) => r.id), memory: results.reduce((sum, r) => sum + r.memory, 0) };
}

/** ★5 영웅에게 남은 조각을 모두 바꾸면 받는 정수 */
export function surplusEssence(heroes: SaveState['heroes']): number {
  let sum = 0;
  for (const [id, h] of Object.entries(heroes)) {
    const def = HERO_MAP.get(id);
    if (def && !def.leader && h.star >= MAX_STAR) sum += Math.floor(h.shards / SHARDS_PER_DUPLICATE) * SURPLUS_ESSENCE[def.rarity];
  }
  return sum;
}

/** 조각 상자가 고를 수 있는 영웅: 가지고 있고 아직 ★5가 아닌 해당 등급 */
export function shardTargets(heroes: SaveState['heroes'], rarity: 'SSR' | 'UR'): HeroDef[] {
  return COMPANIONS.filter((h) => h.rarity === rarity && (heroes[h.id]?.star ?? MAX_STAR) < MAX_STAR);
}

/** 지금 레벨에서 다음 레벨까지 걸리는 승급 시간(초). 기사단 기술이 줄여 준다. */
export function anvilSeconds(s: Pick<SaveState, 'anvilLevel' | 'guild'>): number {
  return Math.max(30, Math.round((ANVIL_TIME[s.anvilLevel - 1] ?? 60) * (1 - guildSkill(s.guild.skills, 'forge'))));
}

export const buffOn = (s: Pick<SaveState, 'buffs'>, id: BuffId, now = Date.now()): boolean => s.buffs[id] > now;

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
    gold: safe(Math.floor(kills * killGold(s.stage) * (1 + guildSkill(s.guild.skills, 'gold')))),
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

const SAVE_FIELDS = Object.keys(initialState()) as (keyof SaveState)[];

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
        rewardKill: (stage) => {
          const s = get();
          const roll = (open: boolean, p: number) => (open && Math.random() < p ? 1 : 0);
          const forge = isOpen(s, 'forge');
          const drops: KillDrops = {
            gold: Math.ceil(killGold(stage) * (0.85 + Math.random() * 0.3) * (1 + guildSkill(s.guild.skills, 'gold'))),
            box: roll(forge, DROP.box),
            ticket: roll(isOpen(s, 'summon'), DROP.ticket),
            scroll: roll(isOpen(s, 'tactic'), DROP.scroll),
            stone: roll(forge, DROP.stone),
          };
          set({
            gold: safe(s.gold + drops.gold),
            box: s.box + drops.box,
            ticket: s.ticket + drops.ticket,
            scroll: s.scroll + drops.scroll,
            stone: s.stone + drops.stone,
            ...grantExp(s, killExp(stage)),
            ...bump(s, { kill: 1, earnGold: drops.gold, earnBox: drops.box }),
          });
          return drops;
        },
        waveCleared: () => set((s) => ({ waves: Math.min(wavesFor(s.stage), s.waves + 1) })),
        bossChallenged: () => set((s) => bump(s, { challenge: 1 })),
        bossFailed: () =>
          set((s) => {
            const losses = s.losses + 1;
            return losses < STUCK_LOSSES ? { losses } : { losses: 0, ...openOffer(s, 'stuck:1', `stuck@${localDayKey()}`) };
          }),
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
              losses: 0,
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
            const opened: SaveState = { ...next, ...unlockAt(next) };
            const chapter = stage / 10;
            if (!Number.isInteger(chapter) || chapter <= s.fame.chapter) return opened;
            // 챕터 보스 최초 토벌: 명예의 전당에 새기고 전리품 특가를 연다.
            announce({ kind: 'boss', what: stageLabel(stage) });
            const record: FameRecord = { kind: 'chapter', level: chapter };
            return { ...opened, ...openOffer(opened, `chapter:${chapter}`), fame: { ...s.fame, chapter, pending: [...s.fame.pending, record] } };
          }),
        setAutoBoss: (autoBoss) => set({ autoBoss }),
        toggleSpeed: () => set((s) => ({ speed: s.speed === 1 ? 2 : s.speed === 2 && buffOn(s, 'speed3') ? 3 : 1 })),

        // ── 단조 ────────────────────────────────
        selectSlot: (slot) => set((s) => ({ selectedSlot: clamp(slot, 0, openSlots(s.unlocked) - 1) })),
        openBox: () => {
          const s = get();
          if (s.pending || s.box < 1) return null;
          const item = rollEquip(rollGrade(s.anvilLevel), s.stage);
          const skin = skinOf(item);
          if (item.grade >= 4) announce({ kind: 'forge', what: item.name });
          set({
            // 한 번이라도 두드려 낸 외형은 도감에 남는다.
            ...(skin && !s.skins.includes(skin) ? { skins: [...s.skins, skin] } : {}),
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
            gold: s.gold - a.gold, anvilExp: 0, anvilEnd: Date.now() + anvilSeconds(s) * 1000, ...bump(s, { spend: a.gold }),
          });
          return true;
        },
        hasteAnvil: (pay, count = Infinity) => {
          const s = get();
          const left = Math.ceil((s.anvilEnd - Date.now()) / 1000);
          if (s.anvilEnd <= 0 || left <= 0) return false;
          if (pay === 'dia') {
            const dia = hasteDia(left);
            if (s.dia < dia) return false;
            set({ dia: s.dia - dia, anvilEnd: Date.now() });
            return true;
          }
          const n = Math.min(s.haste, Math.ceil(left / HASTE_SECONDS), count);
          if (n < 1) return false;
          set({ haste: s.haste - n, anvilEnd: s.anvilEnd - n * HASTE_SECONDS * 1000 });
          return true;
        },
        finishAnvil: () => {
          const s = get();
          if (s.anvilEnd <= 0 || Date.now() < s.anvilEnd) return null;
          const level = s.anvilLevel + 1;
          set({ anvilLevel: level, anvilEnd: 0, ...openOffer(s, `anvil${level}`) });
          return level;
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
            ...bump(s, { summon: count }), ...heroNews(s, results),
          });
          return results;
        },
        summonPickup: (id, count) => {
          const s = get();
          const tickets = Math.min(s.pickup, count);
          const dia = (count - tickets) * PICKUP_COST_DIA;
          if (s.dia < dia) return null;
          const banner = BANNER_MAP[id];
          const featured = bannerHero(id);
          const heroes = { ...s.heroes };
          let gauge = s.pity[id];
          const results = Array.from({ length: count }, () => {
            gauge += 1;
            const sure = gauge >= banner.pity;
            if (sure) gauge = 0;
            const result = gainHero(heroes, rollPickup(banner, featured, sure));
            return sure ? { ...result, sure } : result;
          });
          set({ pickup: s.pickup - tickets, dia: s.dia - dia, heroes, pity: { ...s.pity, [id]: gauge }, ...bump(s, { summon: count }), ...heroNews(s, results) });
          return results;
        },
        summonRelic: (count) => {
          const s = get();
          const tickets = Math.min(s.relicTicket, count);
          const dia = (count - tickets) * RELIC_COST_DIA;
          if (s.dia < dia) return null;
          const defs = Array.from({ length: count }, () => rollRelic());
          if (count >= 10 && defs.every((d) => d.grade === 'R')) defs[count - 1] = rollRelic(Math.random, true);
          const relics = { ...s.relics };
          const results = defs.map((d) => gainRelic(relics, d));
          set({
            relicTicket: s.relicTicket - tickets, dia: s.dia - dia, relics, memory: s.memory + results.reduce((sum, r) => sum + r.memory, 0),
            ...bump(s, { relic: count }),
          });
          return results;
        },
        usePick: (rarity) => {
          const s = get();
          if (s.picks[rarity] < 1) return null;
          const heroes = { ...s.heroes };
          const result = gainHero(heroes, pick(SUMMON_POOL[rarity]));
          set({ picks: { ...s.picks, [rarity]: s.picks[rarity] - 1 }, heroes, ...heroNews(s, [result]) });
          return [result];
        },
        useMileage: (rarity) => {
          const s = get();
          const cost = MILEAGE.find((m) => m.rarity === rarity)?.cost ?? Infinity;
          if (s.mileage < cost) return null;
          const heroes = { ...s.heroes };
          const result = gainHero(heroes, pick(SUMMON_POOL[rarity]));
          set({ mileage: s.mileage - cost, heroes, ...heroNews(s, [result]) });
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
          set({ heroes: { ...s.heroes, [heroId]: { star: hero.star + 1, shards: hero.shards - cost } }, ...bump(s, { star: 1 }) });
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
            if (relic && !s.relics[relic]) return s;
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
          const coin = won ? ARENA_COIN.win : ARENA_COIN.lose;
          const beaten = won ? [...a.beaten, index] : a.beaten;
          const cleared = beaten.length >= FOE_OFFSETS.length;
          const score = Math.max(0, a.score + delta);
          set({
            dia: s.dia + dia,
            coin: s.coin + coin,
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
          return { delta, dia, coin };
        },
        refreshArena: () => set((s) => ({ arena: { ...s.arena, seed: s.arena.seed + 1, listScore: s.arena.score, beaten: [] } })),
        claimDaily: () => {
          const s = get();
          if (s.arena.dailyClaimed) return false;
          const r = TIERS[tierIndex(s.arena.score)]?.daily;
          if (!r) return false;
          const coin = ARENA_COIN.daily + tierIndex(s.arena.score) * ARENA_COIN.perTier;
          set({ dia: s.dia + r.dia, ticket: s.ticket + r.ticket, coin: s.coin + coin, arena: { ...s.arena, dailyClaimed: true } });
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
          const next: SaveState = { ...paid, guide: makeGuide(s.guide.index + 1, guideContext(paid)) };
          // 길잡이를 이어 가는 것만으로도 출격 슬롯이 열린다.
          set({ ...next, ...unlockAt(next) });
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
        // ── 내 캐릭터 ─────────────────────────────
        setName: (name) => {
          const s = get();
          const error = nameError(name);
          if (error) return error;
          if (!s.profile.name) {
            set({ profile: { ...s.profile, name } });
            return null;
          }
          if (name === s.profile.name) return '지금 쓰는 이름입니다.';
          const dia = s.profile.renames > 0 ? RENAME_DIA : 0;
          if (s.dia < dia) return '레드 다이아가 모자랍니다.';
          set({ dia: s.dia - dia, profile: { ...s.profile, name, renames: s.profile.renames + 1 } });
          return null;
        },
        wearTitle: (id) =>
          set((s) => {
            const def = TITLE_MAP.get(id);
            return def && hasTitle(s, def) ? { profile: { ...s.profile, title: id } } : s;
          }),
        wearFrame: (id) =>
          set((s) => {
            const def = FRAME_MAP.get(id);
            return def && hasFrame(s, def) ? { profile: { ...s.profile, frame: id } } : s;
          }),
        checkHonors: () => {
          const s = get();
          const fresh = freshHonors(s);
          if (fresh.length > 0) set({ profile: { ...s.profile, earned: [...s.profile.earned, ...fresh] } });
          return fresh;
        },

        // ── 상점 ────────────────────────────────
        // ── 외형·휘장·기념비·특가 ────────────────────
        wearSkin: (part, id) =>
          set((s) => (id !== null && (!isSkin(id) || !s.skins.includes(id)) ? s : { worn: { ...s.worn, [part]: id } })),
        setCpTier: (cpTier) => set({ cpTier }),
        claimFame: () => {
          const s = get();
          const record = s.fame.pending[0];
          if (!record) return null;
          const reward = fameReward(record.kind, record.level);
          set({ ...grant(s, reward), fame: { ...s.fame, pending: s.fame.pending.slice(1) } });
          return reward;
        },
        seeOffer: (id) => set((s) => ({ offers: s.offers.map((o) => (o.id === id ? { ...o, seen: true } : o)) })),
        dropOffers: () =>
          set((s) => {
            const live = s.offers.filter((o) => o.until > Date.now());
            return live.length === s.offers.length ? s : { offers: live };
          }),
        buyOffer: (id, pay) => {
          const s = get();
          const view = offerView(id);
          if (!view || !s.offers.some((o) => o.id === id && o.until > Date.now())) return null;
          if (pay === 'dia' ? s.dia < view.price : s.adsUsed >= AD_TICKETS) return null;
          const paid: SaveState = { ...s, ...(pay === 'dia' ? { dia: s.dia - view.price } : { adsUsed: s.adsUsed + 1 }) };
          set({ ...grant(paid, view.reward), adsUsed: paid.adsUsed, offers: s.offers.filter((o) => o.id !== id) });
          return view.reward;
        },
        brag: () => {
          const s = get();
          if (s.bragDay === localDayKey()) return false;
          set({ bragDay: localDayKey(), dia: s.dia + BRAG_DIA });
          return true;
        },

        // ── 기사단 ───────────────────────────────
        joinGuild: (id) => {
          const s = get();
          const def = GUILDS.find((g) => g.id === id);
          if (!def || s.guild.id || !isOpen(s, 'guild')) return false;
          set({ guild: { ...s.guild, id, name: def.name, crest: def.crest, color: def.color, joined: Date.now(), basis: measureBasis(s), best: 0, points: 0 }, ...openOffer(s, 'guild:1') });
          return true;
        },
        foundGuild: (name, crest, color) => {
          const s = get();
          if (s.guild.id || s.dia < GUILD_FOUND_DIA || nameError(name) !== null || !isOpen(s, 'guild')) return false;
          set({ dia: s.dia - GUILD_FOUND_DIA, guild: { ...s.guild, id: 'own', name, crest, color, joined: Date.now(), basis: measureBasis(s), best: 0, points: 0 }, ...openOffer(s, 'guild:1') });
          return true;
        },
        // 주화·기술·오늘의 횟수는 남긴다. 옮겨 다니며 출석과 토벌을 거듭하지 못하게 한다.
        leaveGuild: () => set((s) => ({ guild: { ...emptyGuild(s.guild.today.key), today: s.guild.today, coin: s.guild.coin, skills: s.guild.skills, shop: s.guild.shop } })),
        guildAttend: () => {
          const s = get();
          if (!s.guild.id || s.guild.today.attended) return null;
          const paid: SaveState = { ...s, guild: { ...s.guild, points: s.guild.points + 5, today: { ...s.guild.today, attended: true } } };
          set({ guild: paid.guild, ...grant(paid, ATTEND_REWARD) });
          return ATTEND_REWARD;
        },
        guildDonate: (pay) => {
          const s = get();
          const g = s.guild;
          const rule = DONATE[pay];
          const cost = pay === 'gold' ? Math.ceil(killGold(s.stage) * DONATE.gold.kills) : DONATE.dia.dia;
          if (!g.id || g.today[pay] >= rule.times || s[pay] < cost) return false;
          set({
            [pay]: s[pay] - cost,
            guild: { ...g, coin: g.coin + rule.coin, points: g.points + rule.points, today: { ...g.today, [pay]: g.today[pay] + 1 } },
            ...(pay === 'gold' ? bump(s, { spend: cost }) : {}),
          });
          return true;
        },
        claimCoop: () => {
          const s = get();
          const points = guildPoints(s.guild);
          const upto = COOP_CHESTS.filter((c) => points >= c.at).length;
          if (!s.guild.id || upto <= s.guild.today.chests) return null;
          const reward = mergeRewards(COOP_CHESTS.slice(s.guild.today.chests, upto).map((c) => c.reward));
          const paid: SaveState = { ...s, guild: { ...s.guild, today: { ...s.guild.today, chests: upto } } };
          set({ guild: paid.guild, ...grant(paid, reward) });
          return reward;
        },
        raidDone: (damage) => {
          const s = get();
          const g = s.guild;
          const before = raidPlace(g, g.today.best || g.best);
          const place = raidPlace(g, Math.max(damage, g.today.best));
          const reward = raidReward(place);
          const paid: SaveState = {
            ...s,
            guild: { ...g, best: Math.max(g.best, damage), points: g.points + 10, today: { ...g.today, tries: g.today.tries + 1, best: Math.max(g.today.best, damage) } },
          };
          if (place === 1 && before > 1) announce({ kind: 'raid', what: RAID.name });
          set({ guild: paid.guild, ...grant(paid, reward) });
          return { place, before, reward };
        },
        learnGuildSkill: (id) => {
          const s = get();
          const level = s.guild.skills[id];
          const cost = guildSkillCost(level);
          if (!s.guild.id || level >= GUILD_SKILL_MAX || s.guild.coin < cost) return false;
          set({ guild: { ...s.guild, coin: s.guild.coin - cost, skills: { ...s.guild.skills, [id]: level + 1 } } });
          return true;
        },
        buyGuildGood: (id) => {
          const s = get();
          const g = s.guild;
          const def = GUILD_SHOP.find((x) => x.id === id);
          const used = g.shop[id] ?? 0;
          if (!def || !g.id || g.coin < def.price || (def.limit !== undefined && used >= def.limit)) return null;
          const guild = { ...g, coin: g.coin - def.price, shop: { ...g.shop, [id]: used + 1 } };
          if (def.reward) {
            set({ guild, ...grant({ ...s, guild }, def.reward) });
            return { reward: def.reward };
          }
          if (def.title) {
            if (s.profile.earned.includes(def.title)) return null;
            set({ guild: { ...guild, shop: g.shop }, profile: { ...s.profile, earned: [...s.profile.earned, def.title] } });
            return { title: def.title };
          }
          const targets = def.shards ? shardTargets(s.heroes, def.shards) : [];
          if (targets.length === 0) return null;
          const hero = pick(targets);
          const heroes = { ...s.heroes };
          gainHero(heroes, hero);
          set({ guild, heroes });
          return { heroId: hero.id };
        },

        claimFree: () => {
          const s = get();
          if (s.shop.free) return null;
          set({ ...grant(s, FREE_SUPPLY), shop: { ...s.shop, free: true }, ...bump(s, { free: 1 }) });
          return FREE_SUPPLY;
        },
        refreshShop: () => {
          const s = get();
          const dia = s.shop.refreshed > 0 ? REFRESH_DIA : 0;
          if (s.shop.refreshed >= REFRESH_MAX || s.dia < dia) return false;
          // 시드를 크게 건너뛰어 내일 목록과 겹치지 않게 한다.
          set({ dia: s.dia - dia, shop: { ...s.shop, seed: s.shop.seed + 1009, refreshed: s.shop.refreshed + 1, deals: [] } });
          return true;
        },
        buyDeal: (id) => {
          const s = get();
          const offer = dealOffers(s.shop.seed, s.unlocked).find((o) => o.def.id === id);
          if (!offer || s.shop.deals.includes(id)) return null;
          const gold = offer.def.pay === 'gold' ? Math.ceil(offer.price * killGold(s.stage)) : 0;
          const dia = offer.def.pay === 'dia' ? offer.price : 0;
          if (s.gold < gold || s.dia < dia) return null;
          const paid: SaveState = { ...s, gold: s.gold - gold, dia: s.dia - dia };
          set({
            gold: paid.gold, dia: paid.dia, ...grant(paid, offer.def.reward), shop: { ...s.shop, deals: [...s.shop.deals, id] },
            ...bump(s, { spend: gold }),
          });
          return offer.def.reward;
        },
        exchange: (id) => {
          const s = get();
          const def = EXCHANGE.find((e) => e.id === id);
          const used = s.shop.weekly[id] ?? 0;
          if (!def || s[def.pay] < def.price || (def.limit !== undefined && used >= def.limit)) return null;
          const paid: SaveState = { ...s, [def.pay]: s[def.pay] - def.price, shop: { ...s.shop, weekly: { ...s.shop.weekly, [id]: used + 1 } } };
          if (def.reward) {
            set({ ...paid, ...grant(paid, def.reward) });
            return { reward: def.reward };
          }
          if (def.title) {
            if (s.profile.earned.includes(def.title)) return null;
            set({ ...paid, shop: s.shop, profile: { ...s.profile, earned: [...s.profile.earned, def.title] } });
            return { title: def.title };
          }
          const targets = def.shards ? shardTargets(s.heroes, def.shards) : [];
          if (targets.length === 0) return null;
          const hero = pick(targets);
          const heroes = { ...s.heroes };
          gainHero(heroes, hero);
          set({ ...paid, heroes });
          return { heroId: hero.id };
        },
        sellSurplus: () => {
          const s = get();
          const essence = surplusEssence(s.heroes);
          if (essence <= 0) return 0;
          const heroes = Object.fromEntries(Object.entries(s.heroes).map(([id, h]) =>
            [id, h.star >= MAX_STAR && !HERO_MAP.get(id)?.leader ? { ...h, shards: h.shards % SHARDS_PER_DUPLICATE } : h]));
          set({ heroes, essence: s.essence + essence });
          return essence;
        },
        buyBuff: (id) => {
          const s = get();
          const now = Date.now();
          const def = BUFFS[id];
          const until = Math.max(now, s.buffs[id]) + def.ms;
          if (s.dia < def.dia || until > now + BUFF_STACK_MS) return false;
          set({ dia: s.dia - def.dia, buffs: { ...s.buffs, [id]: until }, ...(id === 'speed3' ? { speed: 3 as const } : {}) });
          return true;
        },
        buyMonthly: () => {
          const s = get();
          const now = Date.now();
          if (s.dia < MONTHLY.dia || s.monthly.until > now) return false;
          set({ dia: s.dia - MONTHLY.dia, monthly: { until: now + MONTHLY.days * 86_400_000, last: '' } });
          return true;
        },
        claimMonthly: () => {
          const s = get();
          if (!monthlyReady(s)) return null;
          set({ ...grant(s, MONTHLY.reward), monthly: { ...s.monthly, last: localDayKey() } });
          return MONTHLY.reward;
        },
        buyPackage: (id) => {
          const s = get();
          const def = PACKAGES.find((p) => p.id === id);
          const used = s.shop.daily[id] ?? 0;
          if (!def || used >= def.limit || s.dia < def.dia) return null;
          const reward: Reward = def.hours ? { kills: def.hours * 3600 * OFFLINE.killsPerSecond } : (def.reward ?? {});
          const paid: SaveState = { ...s, dia: s.dia - def.dia };
          set({ dia: paid.dia, ...grant(paid, reward), shop: { ...s.shop, daily: { ...s.shop.daily, [id]: used + 1 } } });
          return reward;
        },

        trialCleared: () =>
          set((s) => {
            if (!trialReady(s)) return s;
            const rank = Math.min(RANKS.length - 1, s.rank + 1);
            if (rank <= s.fame.rank) return { rank };
            announce({ kind: 'rank', what: RANKS[rank]?.name ?? '' });
            const record: FameRecord = { kind: 'rank', level: rank };
            return { rank, ...openOffer(s, `rank:${rank}`), fame: { ...s.fame, rank, pending: [...s.fame.pending, record] } };
          }),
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
            const shop = s.weekly.key !== week ? { ...s.shop, weekly: {} } : s.shop;
            if (shop !== s.shop) patch.shop = shop;
            if (s.weekly.key !== week || s.guild.today.key !== day) {
              patch.guild = {
                ...s.guild,
                today: s.guild.today.key !== day ? emptyGuildDay(day) : s.guild.today,
                shop: s.weekly.key !== week ? {} : s.guild.shop,
              };
            }
            if (day === s.day) return Object.keys(patch).length > 0 ? patch : s;
            return {
              ...patch,
              day,
              adsUsed: 0,
              shop: { ...shop, seed: s.shop.seed + 1, refreshed: 0, free: false, deals: [], daily: {} },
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
                return { stone: s.stone + 5000, scroll: s.scroll + 1000, memory: s.memory + 500, ticket: s.ticket + 100, haste: s.haste + 50,
                  pickup: s.pickup + 50, relicTicket: s.relicTicket + 30, coin: s.coin + 1000, essence: s.essence + 500,
                  guild: { ...s.guild, coin: s.guild.coin + 2000 } };
              case 'haste':
                return { haste: s.haste + 100 };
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
      version: SAVE_VERSION,
      storage: gameStorage,
      // 저장할 필드는 initialState가 정한다. 액션은 빠진다.
      partialize: (s): SaveState => Object.fromEntries(SAVE_FIELDS.map((k) => [k, s[k]])) as unknown as SaveState,
      // 형태는 restoreSave가 필드 단위로 복구한다. 옛 버전은 원래 버전만 적어 두고 아래에서 규칙을 맞춘다.
      // v3에서 주인공 id가 igna에서 me로 바뀌었다. 영웅 목록·편성에만 나오는 고유한 문자열이라 통째로 바꿔도 안전하다.
      migrate: (saved, version) =>
        (saved && typeof saved === 'object'
          ? { ...(JSON.parse(JSON.stringify(saved).replaceAll('"igna"', JSON.stringify(LEADER_ID))) as object), from: version }
          : saved) as SaveState,
      merge: (saved, current) => {
        if (!saved) return current;
        const from = (saved as { from?: number }).from;
        const version = typeof from === 'number' ? from : SAVE_VERSION;
        const state = restoreSave(saved, undefined, version);
        return { ...current, ...(version < 3 ? settleLegacy(state, version) : state) };
      },
    },
  ),
);

setUnitMode(useGame.getState().settings.unit);

