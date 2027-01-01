import { ARENA_START, ARENA_TRIES } from '../data/arena';
import { DAILY_KEYS } from '../data/dungeons';
import { ANVIL_MAX, batchOf, GRADES, PART_IDS, PARTS, STASH_MAX, titleOf, type Equip, type PartId } from '../data/equipment';
import { FEATURE_IDS, featuresAt, openSlots } from '../data/features';
import { COOP_CHESTS, CREST_COLORS, CRESTS, GUILD_SKILL_MAX } from '../data/guild';
import { HERO_MAP, LEADER_ID } from '../data/heroes';
import { marketAt } from '../data/market';
import { MOD_KEYS } from '../data/mods';
import { MAX_STAR } from '../data/stars';
import { offerView } from '../data/offers';
import { BANNER_MAP, summonLevel } from '../data/summon';
import { FRAME_MAP, nameError, TITLE_MAP } from '../data/profile';
import { ACHIEVEMENTS, COUNTER_IDS, makeGuide, type CounterId, type Counts, type GuideQuest } from '../data/quests';
import { RANKS } from '../data/ranks';
import { RELIC_MAP, RELIC_MAX, RELIC_SLOTS } from '../data/relics';
import type { Reward } from '../data/rewards';
import { isSkin, NO_WORN, skinOf, type Worn } from '../data/skins';
import { STAGES_PER_CHAPTER } from '../data/stages';
import { clamp } from '../lib/math';
import { localDayKey, localWeekKey } from '../lib/time';
import { TUTORIAL_IDS } from '../data/tutorials';
import { enforceSlots } from '../engine/presetOps';
import { PRESET_IDS, SLOT_COUNT, type HeroState, type Preset, type SaveState, type SlotGear, type Tally } from './types';

function emptyEnhance(): Record<PartId, number> {
  return Object.fromEntries(PART_IDS.map((p) => [p, 0])) as Record<PartId, number>;
}

function emptyGear(): SlotGear {
  return { items: {}, enhance: emptyEnhance() };
}

/** 주인공 혼자 중앙 전열에 선다. 나머지 슬롯은 스테이지를 돌파해야 열린다. */
function starterPreset(): Preset {
  return { heroes: [LEADER_ID, null, null, null, null], cells: [5, 4, 3, 8, 0], relics: [null, null, null] };
}

const emptyTally = (key: string): Tally => ({ key, counts: {}, claimed: [], chests: 0 });

/** 신규 시작은 무일푼이다. 재화·동료·장비가 하나도 없다. */
export function initialState(now = Date.now()): SaveState {
  const today = new Date(now);
  return {
    userLevel: 1, userExp: 0,
    gold: 0, dia: 0, ticket: 0, box: 0, stone: 0, scroll: 0, memory: 0, haste: 0, pickup: 0, coin: 0, essence: 0, picks: { SR: 0, SSR: 0, UR: 0 },
    stage: 1, waves: 0, autoBoss: true, speed: 1,
    heroes: { [LEADER_ID]: { star: 1, shards: 0 } },
    presets: { stage: starterPreset(), arena: starterPreset() },
    gear: Array.from({ length: SLOT_COUNT }, emptyGear),
    selectedSlot: 0,
    anvilLevel: 1, anvilExp: 0, anvilEnd: 0, boxesOpened: 0, pending: null,
    autoForge: { on: false, gradeOn: true, grade: 2, cpOn: true, scope: 'all', hold: 'store', tidy: true },
    forgeCount: 1, stash: [], stashNew: 0,
    growth: { atk: 0, hp: 0, def: 0, critRate: 0, critDmg: 0 },
    tactics: {},
    summonCount: 0, pity: { ur: 0 }, mileage: 0, summonClaimed: 0, rank: 0,
    relics: {},
    dungeons: { golem: { best: 0, keys: DAILY_KEYS }, brazier: { best: 0, keys: DAILY_KEYS }, ruins: { best: 0, keys: DAILY_KEYS } },
    arena: {
      score: ARENA_START, tries: ARENA_TRIES, wins: 0, losses: 0, seed: (now % 100000) + 1, listScore: ARENA_START, beaten: [], dailyClaimed: false, tierClaimed: 0,
    },
    tower: { best: 0, cp: 0 },
    unlocked: [], celebrate: [], tutorials: [],
    guide: makeGuide(0, { stage: 1, counters: {}, unlocked: [], keys: 0, tries: 0, raids: 0 }),
    counters: {}, daily: emptyTally(localDayKey(today)), weekly: emptyTally(localWeekKey(today)),
    achievements: {}, pass: 0, attendance: { count: 0, last: '', supply: '' },
    notice: null,
    profile: { name: '', renames: 0, title: 'spark', frame: 'iron', earned: [] },
    skins: [], worn: { ...NO_WORN }, cpTier: 0, firsts: { chapter: 0, rank: 0 },
    bossLosses: 0, offers: [], offerLog: [], adsUsed: 0, bragDay: '',
    guild: emptyGuild(localDayKey(today)), born: now,
    shop: { seed: (now % 100000) + 1, refreshed: 0, free: false, deals: [], daily: {}, weekly: {} },
    buffs: { speed3: 0, forge2: 0 },
    monthly: { until: 0, last: '' },
    market: { key: marketAt(today).key, crates: 0, bought: {} },
    backupAt: 0,
    day: localDayKey(today),
    lastSeen: now,
    settings: { sound: true, volume: 0.5, music: true, musicVolume: 0.5, unit: 'alpha', effects: true, damageText: 'all', skipSummon: false, cutscene: true, autoFever: true },
  };
}

export function emptyGuildDay(key: string): SaveState['guild']['today'] {
  return { key, attended: false, gold: 0, dia: 0, chests: 0, tries: 0, best: 0 };
}

export function emptyGuild(day: string): SaveState['guild'] {
  return {
    id: null, name: '', crest: 'shield', color: CREST_COLORS[0] ?? '#8c2a1e', joined: 0, basis: 0, coin: 0,
    today: emptyGuildDay(day), best: 0, points: 0, skills: { boss: 0, gold: 0, forge: 0 }, shop: {}, help: null,
  };
}

type Loose = Record<string, unknown>;

const isRecord = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const record = (v: unknown): Loose => (isRecord(v) ? v : {});

/** NaN·Infinity는 JSON에서 null이 되므로 여기서 함께 걸러진다. */
const num = (v: unknown, fallback: number, min = 0, max = Number.MAX_VALUE) =>
  typeof v === 'number' && Number.isFinite(v) ? clamp(v, min, max) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
const str = (v: unknown, fallback: string) => (typeof v === 'string' ? v : fallback);

function numbers(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, n] of Object.entries(record(v))) if (typeof n === 'number' && Number.isFinite(n) && n > 0) out[k] = n;
  return out;
}

function restorePreset(base: Preset, v: unknown, heroes: SaveState['heroes'], relics: SaveState['relics'], open: number): Preset {
  const src = record(v);
  if (!Array.isArray(src.heroes)) return base;
  const seen = new Set<string>();
  const list = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const id: unknown = (src.heroes as unknown[])[i];
    if (typeof id !== 'string' || !heroes[id] || seen.has(id)) return null;
    seen.add(id);
    return id;
  });

  const rawCells: unknown[] = Array.isArray(src.cells) ? src.cells : base.cells;
  const used = new Set<number>();
  const cells = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const want = num(rawCells[i], base.cells[i] ?? i, 0, 8);
    let cell = Math.floor(want);
    while (used.has(cell)) cell = (cell + 1) % 9;
    used.add(cell);
    return cell;
  });
  const rawRelics: unknown[] = Array.isArray(src.relics) ? src.relics : [];
  const worn = new Set<string>();
  const restored: Preset = {
    heroes: list,
    cells,
    relics: Array.from({ length: RELIC_SLOTS }, (_, i) => {
      const id = rawRelics[i];
      if (typeof id !== 'string' || !relics[id] || !RELIC_MAP.has(id) || worn.has(id)) return null;
      worn.add(id);
      return id;
    }),
  };
  return enforceSlots(restored, open).preset;
}

const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** 이미 하던 기능의 안내를 다시 틀지 않는다. 새로 생긴 상점 안내만 남긴다. */
function restoreTutorials(v: unknown, version: number, unlocked: readonly string[]): string[] {
  if (version < 2) return TUTORIAL_IDS.filter((id) => id !== 'shop');
  const done = strings(v);
  return version < 3 && unlocked.includes('slot2') && !done.includes('slot2') ? [...done, 'slot2'] : done;
}

function restoreCounts(v: unknown): Counts {
  const src = record(v);
  const out: Counts = {};
  for (const id of COUNTER_IDS) if (typeof src[id] === 'number') out[id as CounterId] = num(src[id], 0);
  return out;
}

function restoreTally(v: unknown, base: Tally): Tally {
  const src = record(v);
  // 날짜가 지난 장부는 접속 직후 rollDay가 비운다.
  return typeof src.key === 'string'
    ? { key: src.key, counts: restoreCounts(src.counts), claimed: strings(src.claimed), chests: num(src.chests, 0, 0, 5) }
    : base;
}

/** 사라진 할 일(모험)을 받아 둔 세이브는 같은 번호의 새 할 일로 바꾼다. 번호는 그대로라 슬롯 해금이 뒤로 가지 않는다. */
function restoreGuide(v: unknown, make: (index: number) => GuideQuest): GuideQuest {
  const src = record(v);
  if (typeof src.index !== 'number' || typeof src.kind !== 'string' || typeof src.target !== 'number') return make(0);
  const known = (COUNTER_IDS as readonly string[]).includes(src.kind) || ['stage', 'atk', 'hp', 'party', 'anvil', 'rank', 'push'].includes(src.kind);
  if (!known) return make(Math.floor(num(src.index, 0)));
  return {
    index: Math.floor(num(src.index, 0)), kind: src.kind as GuideQuest['kind'], target: num(src.target, 1, 1), base: num(src.base, 0),
    reward: numbers(src.reward) as GuideQuest['reward'],
    ...(typeof src.stage === 'number' ? { stage: num(src.stage, 1, 1) } : {}),
  };
}

function restoreGuild(v: unknown, base: SaveState['guild']): SaveState['guild'] {
  const g = record(v);
  if (typeof g.id !== 'string' || typeof g.name !== 'string' || !g.name) return { ...base, coin: num(g.coin, 0) };
  const today = record(g.today);
  const skills = record(g.skills);
  return {
    id: g.id, name: g.name,
    crest: CRESTS.find((c) => c === g.crest) ?? base.crest,
    color: CREST_COLORS.find((c) => c === g.color) ?? base.color,
    joined: num(g.joined, Date.now()), basis: num(g.basis, 0), coin: num(g.coin, 0),
    today: typeof today.key === 'string' ? {
      key: today.key, attended: bool(today.attended, false), gold: num(today.gold, 0), dia: num(today.dia, 0),
      chests: num(today.chests, 0, 0, COOP_CHESTS.length), tries: num(today.tries, 0), best: num(today.best, 0),
    } : base.today,
    best: num(g.best, 0), points: num(g.points, 0),
    skills: { boss: num(skills.boss, 0, 0, GUILD_SKILL_MAX), gold: num(skills.gold, 0, 0, GUILD_SKILL_MAX), forge: num(skills.forge, 0, 0, GUILD_SKILL_MAX) },
    shop: numbers(g.shop),
    help: isRecord(g.help) ? { anvil: num(g.help.anvil, 0), at: num(g.help.at, 0), done: num(g.help.done, 0) } : null,
  };
}

function restoreOffers(v: unknown): SaveState['offers'] {
  return (Array.isArray(v) ? v : []).flatMap((o: unknown) => {
    const { id, until, seen } = record(o);
    return typeof id === 'string' && offerView(id) && num(until, 0) > Date.now() ? [{ id, until: num(until, 0), seen: bool(seen, true) }] : [];
  });
}

/** 얻은 외형. v3 이하는 기록이 없으므로 지금 입고 있는 장비부터 등록한다. */
function restoreSkins(v: unknown, gear: readonly SlotGear[], pending: SaveState['pending']): string[] {
  const own = new Set(strings(v).filter(isSkin));
  for (const g of gear) for (const item of Object.values(g.items)) {
    const id = skinOf(item);
    if (id) own.add(id);
  }
  const held = skinOf(pending);
  if (held) own.add(held);
  return [...own];
}

const isEquip = (v: unknown): v is Equip => isRecord(v) && typeof v.name === 'string' && typeof v.part === 'string' && v.part in PARTS && Number.isFinite(v.grade);

/** 저장된 장비를 읽는다. 옛 이름에는 지금 세계관의 이름을 붙이고, 숫자가 아닌 값만 걸러 낸다. */
function restoreEquip(item: Equip, id: string): Equip {
  const fixed = { ...item, id: str(item.id, id), grade: Math.floor(num(item.grade, 0, 0, GRADES.length - 1)) };
  return {
    ...fixed,
    name: titleOf(fixed),
    level: Math.max(1, num(item.level, 1)), atk: num(item.atk, 0), hp: num(item.hp, 0), def: num(item.def, 0),
    subs: (Array.isArray(item.subs) ? item.subs : []).filter((x) => isRecord(x) && MOD_KEYS.includes(x.key) && Number.isFinite(x.value)),
  };
}

/** 보관함의 장비는 id로 가리키므로 같은 id가 둘이면 하나만 남긴다. */
function restoreStash(v: unknown): Equip[] {
  const out = new Map<string, Equip>();
  (Array.isArray(v) ? v : []).forEach((x, i) => {
    if (!isEquip(x)) return;
    const item = restoreEquip(x, `stash-${i}`);
    out.set(item.id, item);
  });
  return [...out.values()].slice(0, STASH_MAX);
}

export const SAVE_VERSION = 5;

/**
 * 저장본을 현재 스키마에 맞춘다. 없는 필드는 초깃값으로 채우고 깨진 값은 버린다.
 * version은 저장본이 쓰인 버전이다. 옛 버전은 편성을 그대로 읽어 두고, 슬롯 잠금과 사라진 콘텐츠의 환급은 engine/legacy.ts가 맡는다.
 */
export function restoreSave(saved: unknown, base: SaveState = initialState(), version = SAVE_VERSION): SaveState {
  const s = record(saved);
  const heroes: Record<string, HeroState> = { ...base.heroes };
  for (const [id, v] of Object.entries(record(s.heroes))) {
    if (HERO_MAP.has(id)) heroes[id] = { star: Math.floor(num(record(v).star, 1, 1, MAX_STAR)), shards: num(record(v).shards, 0) };
  }
  const relics = Object.fromEntries(Object.entries(numbers(s.relics)).filter(([id]) => RELIC_MAP.has(id)).map(([id, lv]) => [id, clamp(Math.floor(lv), 1, RELIC_MAX)]));
  const legacy = version < 2;
  const stage = Math.max(1, Math.floor(num(s.stage, base.stage)));
  // v1은 모든 콘텐츠가 열려 있었다. 쓰던 기능을 다시 잠그지 않는다.
  const guideIndex = legacy ? 0 : Math.floor(num(record(s.guide).index, 0));
  const earned = featuresAt(stage - 1, guideIndex, summonLevel(num(s.summonCount, 0)));
  // 픽업만은 나중에 생긴 소환 레벨 조건을 그대로 따른다.
  const unlocked = FEATURE_IDS.filter((id) => earned.includes(id) || (legacy ? id !== 'pickup' : strings(s.unlocked).includes(id)));
  // 옛 편성은 다섯 자리를 모두 읽어 둔다. 조건에 못 미친 자리는 다음 단계(settleLegacy)에서 내리고 알려 준다.
  const open = version < 3 ? SLOT_COUNT : openSlots(unlocked);
  const counters = legacy ? { summon: num(s.summonCount, 0), forge: num(s.boxesOpened, 0) } : restoreCounts(s.counters);
  const picks = record(s.picks);
  const attendance = record(s.attendance);
  const notice = record(s.notice);
  const presets = record(s.presets);
  const gear: unknown[] = Array.isArray(s.gear) ? s.gear : [];
  const auto = record(s.autoForge);
  const growth = record(s.growth);
  const dungeons = record(s.dungeons);
  const arena = record(s.arena);
  const tower = record(s.tower);
  const settings = record(s.settings);
  const profile = record(s.profile);
  const shop = record(s.shop);
  const buffs = record(s.buffs);
  const monthly = record(s.monthly);
  const market = record(s.market);
  const pity = record(s.pity);
  const worn = record(s.worn);
  // v4의 기념비 기록이 v5에서 최초 보상 기록이 되었다.
  const firsts = record(s.firsts ?? s.fame);
  const dungeon = (id: keyof SaveState['dungeons']) => ({
    best: num(record(dungeons[id]).best, 0),
    keys: num(record(dungeons[id]).keys, DAILY_KEYS),
  });
  const rank = Math.floor(num(s.rank, 0, 0, RANKS.length - 1));
  const slots = base.gear.map((g, i): SlotGear => {
    const src = record(gear[i]);
    const enhance = record(src.enhance);
    return {
      items: Object.fromEntries(Object.entries(record(src.items)).flatMap(([part, item]) => (isEquip(item) ? [[part, restoreEquip(item, `gear-${i}-${part}`)]] : []))) as SlotGear['items'],
      enhance: Object.fromEntries(PART_IDS.map((p) => [p, num(enhance[p], g.enhance[p])])) as SlotGear['enhance'],
    };
  });
  const pending = isEquip(s.pending) ? restoreEquip(s.pending, 'pending') : null;
  const stash = restoreStash(s.stash);
  const anvilLevel = Math.floor(num(s.anvilLevel, base.anvilLevel, 1, ANVIL_MAX));
  const skins = restoreSkins(s.skins, slots, pending);
  const wear = (p: keyof Worn) => {
    const id = worn[p];
    return typeof id === 'string' && skins.includes(id) ? id : null;
  };
  return {
    userLevel: Math.max(1, num(s.userLevel, base.userLevel)),
    userExp: num(s.userExp, base.userExp),
    gold: num(s.gold, base.gold),
    dia: num(s.dia, base.dia),
    ticket: num(s.ticket, base.ticket),
    box: num(s.box, base.box),
    stone: num(s.stone, base.stone),
    scroll: num(s.scroll, base.scroll),
    memory: num(s.memory, base.memory),
    haste: num(s.haste, 0),
    pickup: num(s.pickup, 0),
    coin: num(s.coin, 0),
    essence: num(s.essence, 0),
    picks: { SR: num(picks.SR, 0), SSR: num(picks.SSR, 0), UR: num(picks.UR, 0) },
    stage,
    waves: num(s.waves, 0),
    autoBoss: bool(s.autoBoss, base.autoBoss),
    speed: s.speed === 3 && num(buffs.speed3, 0) > Date.now() ? 3 : s.speed === 2 || s.speed === 3 ? 2 : 1,
    heroes,
    presets: Object.fromEntries(
      PRESET_IDS.map((id) => [id, restorePreset(base.presets[id], presets[id], heroes, relics, open)]),
    ) as SaveState['presets'],
    gear: slots,
    selectedSlot: Math.floor(num(s.selectedSlot, 0, 0, SLOT_COUNT - 1)),
    anvilLevel,
    anvilExp: num(s.anvilExp, 0),
    anvilEnd: num(s.anvilEnd, 0),
    boxesOpened: num(s.boxesOpened, 0),
    pending,
    autoForge: {
      // 접속하자마자 보따리를 쓰지 않도록 자동 단조는 항상 꺼진 채로 시작한다.
      on: false,
      gradeOn: bool(auto.gradeOn, base.autoForge.gradeOn),
      grade: Math.floor(num(auto.grade, base.autoForge.grade, 0, 6)),
      cpOn: bool(auto.cpOn, base.autoForge.cpOn),
      scope: auto.scope === 'all' ? 'all' : 'slot',
      hold: auto.hold === 'ask' ? 'ask' : 'store',
      tidy: bool(auto.tidy, true),
    },
    forgeCount: batchOf(anvilLevel, num(s.forgeCount, 1)),
    stash,
    stashNew: Math.floor(num(s.stashNew, 0, 0, stash.length)),
    growth: {
      atk: num(growth.atk, 0), hp: num(growth.hp, 0), def: num(growth.def, 0),
      critRate: num(growth.critRate, 0), critDmg: num(growth.critDmg, 0),
    },
    tactics: numbers(s.tactics),
    summonCount: num(s.summonCount, 0),
    // SSR 배너가 없어졌다. 그 게이지에 쌓은 횟수는 UR 게이지로 옮긴다.
    pity: { ur: Math.min(BANNER_MAP.ur.pity - 1, num(pity.ur, 0) + num(pity.ssr, 0, 0, 79)) },
    mileage: num(s.mileage, 0),
    summonClaimed: num(s.summonClaimed, 0),
    rank,
    relics,
    dungeons: { golem: dungeon('golem'), brazier: dungeon('brazier'), ruins: dungeon('ruins') },
    arena: {
      score: num(arena.score, base.arena.score),
      tries: num(arena.tries, base.arena.tries),
      wins: num(arena.wins, 0),
      losses: num(arena.losses, 0),
      seed: num(arena.seed, base.arena.seed),
      listScore: num(arena.listScore, num(arena.score, base.arena.score)),
      beaten: Array.isArray(arena.beaten) ? arena.beaten.filter((n): n is number => typeof n === 'number') : [],
      dailyClaimed: bool(arena.dailyClaimed, false),
      tierClaimed: num(arena.tierClaimed, 0),
    },
    tower: { best: Math.floor(num(tower.best, 0, 0, 1e6)), cp: num(tower.cp, 0) },
    unlocked,
    // 나중에 생긴 문파와 요괴 탑은 이미 조건을 넘긴 세이브에도 한 번 알려 준다.
    celebrate: FEATURE_IDS.filter((id) => (strings(s.celebrate).includes(id) || (version < 4 && id === 'guild') || (id === 'tower' && isRecord(saved) && Array.isArray(s.unlocked) && !s.unlocked.includes(id))) && unlocked.includes(id)),
    tutorials: restoreTutorials(s.tutorials, version, unlocked),
    guide: restoreGuide(s.guide, (index) => makeGuide(index, { stage, counters, unlocked, keys: DAILY_KEYS, tries: ARENA_TRIES, raids: 0 })),
    counters,
    daily: restoreTally(s.daily, base.daily),
    weekly: restoreTally(s.weekly, base.weekly),
    achievements: Object.fromEntries(Object.entries(numbers(s.achievements)).filter(([id]) => ACHIEVEMENTS.some((a) => a.id === id))),
    pass: Math.floor(num(s.pass, 0)),
    attendance: { count: num(attendance.count, 0), last: str(attendance.last, ''), supply: str(attendance.supply, '') },
    notice: typeof notice.from === 'number' && typeof notice.to === 'number' ? {
      from: notice.from, to: notice.to, benched: strings(notice.benched).filter((id) => HERO_MAP.has(id)),
      paid: isRecord(notice.paid) ? (numbers(notice.paid) as Reward) : null, trophies: strings(notice.trophies).filter((id) => RELIC_MAP.has(id)),
    } : null,
    profile: {
      name: typeof profile.name === 'string' && nameError(profile.name) === null ? profile.name : '',
      renames: num(profile.renames, 0),
      title: TITLE_MAP.has(str(profile.title, '')) ? str(profile.title, '') : base.profile.title,
      frame: FRAME_MAP.has(str(profile.frame, '')) ? str(profile.frame, '') : base.profile.frame,
      earned: strings(profile.earned),
    },
    skins,
    worn: { weapon: wear('weapon'), helmet: wear('helmet'), armor: wear('armor') },
    // 옛 세이브는 이미 이룬 것을 축하 없이 기록만 한다. 휘장은 첫 접속 때 조용히 맞춘다.
    cpTier: version < 4 ? -1 : Math.floor(num(s.cpTier, -1, -1)),
    firsts: {
      chapter: Math.floor(num(firsts.chapter, Math.floor((stage - 1) / STAGES_PER_CHAPTER))),
      rank: Math.floor(num(firsts.rank, rank)),
    },
    bossLosses: Math.floor(num(s.bossLosses, 0)),
    offers: restoreOffers(s.offers),
    offerLog: strings(s.offerLog).filter((id) => offerView(id)),
    adsUsed: num(s.adsUsed, 0),
    bragDay: str(s.bragDay, ''),
    guild: restoreGuild(s.guild, base.guild),
    born: num(s.born, base.born),
    shop: {
      seed: num(shop.seed, base.shop.seed), refreshed: num(shop.refreshed, 0), free: bool(shop.free, false), deals: strings(shop.deals),
      daily: numbers(shop.daily), weekly: numbers(shop.weekly),
    },
    buffs: { speed3: num(buffs.speed3, 0), forge2: num(buffs.forge2, 0) },
    monthly: { until: num(monthly.until, 0), last: str(monthly.last, '') },
    // 지난 장터의 나무 궤는 접속 직후 rollDay가 여의주로 바꿔 준다.
    market: typeof market.key === 'string' ? { key: market.key, crates: Math.floor(num(market.crates, 0)), bought: numbers(market.bought) } : base.market,
    backupAt: num(s.backupAt, 0),
    day: str(s.day, base.day),
    lastSeen: num(s.lastSeen, base.lastSeen),
    settings: {
      sound: bool(settings.sound, true),
      // 소리를 끄고 하던 사람에게 배경음악이 갑자기 나오지 않게 한다.
      music: bool(settings.music, bool(settings.sound, true)),
      musicVolume: num(settings.musicVolume, base.settings.musicVolume, 0, 1),
      volume: num(settings.volume, 0.5, 0, 1),
      unit: settings.unit === 'korean' ? 'korean' : 'alpha',
      effects: bool(settings.effects, true),
      damageText: settings.damageText === 'crit' || settings.damageText === 'off' ? settings.damageText : 'all',
      skipSummon: bool(settings.skipSummon, false),
      cutscene: bool(settings.cutscene, true),
      autoFever: bool(settings.autoFever, true),
    },
  };
}
