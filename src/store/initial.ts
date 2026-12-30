import { ARENA_START, ARENA_TRIES } from '../data/arena';
import { DAILY_KEYS } from '../data/dungeons';
import { ANVIL_MAX, PART_IDS, type PartId } from '../data/equipment';
import { HERO_MAP, LEADER_ID, MAX_STAR } from '../data/heroes';
import { RELIC_MAP, RELIC_SLOTS } from '../data/relics';
import { clamp } from '../lib/math';
import { localDayKey } from '../lib/time';
import { PRESET_IDS, SLOT_COUNT, type HeroState, type Preset, type SaveState, type SlotGear } from './types';

function emptyEnhance(): Record<PartId, number> {
  return Object.fromEntries(PART_IDS.map((p) => [p, 0])) as Record<PartId, number>;
}

function emptyGear(): SlotGear {
  return { items: {}, enhance: emptyEnhance() };
}

function starterPreset(): Preset {
  return {
    heroes: [LEADER_ID, 'os', 'pina', null, null],
    cells: [4, 5, 0, 2, 8],
    relics: [null, null, null],
  };
}

export function initialState(now = Date.now()): SaveState {
  return {
    userLevel: 1, userExp: 0,
    gold: 500, dia: 3000, ticket: 10, box: 40, stone: 20, scroll: 5, memory: 0,
    stage: 1, waves: 0, autoBoss: true, speed: 1,
    heroes: { [LEADER_ID]: { star: 1, shards: 0 }, os: { star: 1, shards: 0 }, pina: { star: 1, shards: 0 } },
    presets: { stage: starterPreset(), boss: starterPreset(), arena: starterPreset() },
    gear: Array.from({ length: SLOT_COUNT }, emptyGear),
    selectedSlot: 0,
    anvilLevel: 1, anvilExp: 0, boxesOpened: 0, pending: null,
    autoForge: { on: false, gradeOn: true, grade: 3, cpOn: true, scope: 'slot' },
    growth: { atk: 0, hp: 0, def: 0, critRate: 0, critDmg: 0 },
    tactics: {},
    summonCount: 0,
    relics: {},
    adventure: { chapter: 1, bestDay: 0, run: null },
    dungeons: { golem: { best: 0, keys: DAILY_KEYS }, brazier: { best: 0, keys: DAILY_KEYS }, ruins: { best: 0, keys: DAILY_KEYS } },
    arena: {
      score: ARENA_START, tries: ARENA_TRIES, wins: 0, losses: 0, seed: (now % 100000) + 1, listScore: ARENA_START, beaten: [], dailyClaimed: false, tierClaimed: 0,
    },
    day: localDayKey(new Date(now)),
    lastSeen: now,
    settings: { sound: true, volume: 0.5, unit: 'alpha' },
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

function restorePreset(base: Preset, v: unknown, heroes: SaveState['heroes'], relics: SaveState['relics']): Preset {
  const src = record(v);
  if (!Array.isArray(src.heroes)) return base;
  const seen = new Set<string>();
  const list = Array.from({ length: SLOT_COUNT }, (_, i) => {
    const id: unknown = (src.heroes as unknown[])[i];
    if (typeof id !== 'string' || !heroes[id] || seen.has(id)) return null;
    seen.add(id);
    return id;
  });
  if (!seen.has(LEADER_ID)) list[Math.max(0, list.indexOf(null))] = LEADER_ID;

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
  return {
    heroes: list,
    cells,
    relics: RELIC_SLOTS.map((family, i) => {
      const id = rawRelics[i];
      return typeof id === 'string' && (relics[id] ?? 0) > 0 && RELIC_MAP.get(id)?.family === family ? id : null;
    }),
  };
}

/** 저장본을 현재 스키마에 맞춘다. 없는 필드는 초깃값으로 채우고 깨진 값은 버린다. */
export function restoreSave(saved: unknown, base: SaveState = initialState()): SaveState {
  const s = record(saved);
  const heroes: Record<string, HeroState> = { ...base.heroes };
  for (const [id, v] of Object.entries(record(s.heroes))) {
    if (HERO_MAP.has(id)) heroes[id] = { star: Math.floor(num(record(v).star, 1, 1, MAX_STAR)), shards: num(record(v).shards, 0) };
  }
  const relics = numbers(s.relics);
  const presets = record(s.presets);
  const gear: unknown[] = Array.isArray(s.gear) ? s.gear : [];
  const auto = record(s.autoForge);
  const growth = record(s.growth);
  const adventure = record(s.adventure);
  const dungeons = record(s.dungeons);
  const arena = record(s.arena);
  const settings = record(s.settings);
  const dungeon = (id: keyof SaveState['dungeons']) => ({
    best: num(record(dungeons[id]).best, 0),
    keys: num(record(dungeons[id]).keys, DAILY_KEYS),
  });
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
    stage: Math.max(1, Math.floor(num(s.stage, base.stage))),
    waves: num(s.waves, 0),
    autoBoss: bool(s.autoBoss, base.autoBoss),
    speed: s.speed === 2 ? 2 : 1,
    heroes,
    presets: Object.fromEntries(
      PRESET_IDS.map((id) => [id, restorePreset(base.presets[id], presets[id], heroes, relics)]),
    ) as SaveState['presets'],
    gear: base.gear.map((g, i): SlotGear => {
      const src = record(gear[i]);
      const enhance = record(src.enhance);
      return {
        items: record(src.items) as SlotGear['items'],
        enhance: Object.fromEntries(PART_IDS.map((p) => [p, num(enhance[p], g.enhance[p])])) as SlotGear['enhance'],
      };
    }),
    selectedSlot: Math.floor(num(s.selectedSlot, 0, 0, SLOT_COUNT - 1)),
    anvilLevel: Math.floor(num(s.anvilLevel, 1, 1, ANVIL_MAX)),
    anvilExp: num(s.anvilExp, 0),
    boxesOpened: num(s.boxesOpened, 0),
    pending: isRecord(s.pending) ? (s.pending as unknown as SaveState['pending']) : null,
    autoForge: {
      // 접속하자마자 상자를 쓰지 않도록 자동 단조는 항상 꺼진 채로 시작한다.
      on: false,
      gradeOn: bool(auto.gradeOn, base.autoForge.gradeOn),
      grade: Math.floor(num(auto.grade, base.autoForge.grade, 0, 6)),
      cpOn: bool(auto.cpOn, base.autoForge.cpOn),
      scope: auto.scope === 'all' ? 'all' : 'slot',
    },
    growth: {
      atk: num(growth.atk, 0), hp: num(growth.hp, 0), def: num(growth.def, 0),
      critRate: num(growth.critRate, 0), critDmg: num(growth.critDmg, 0),
    },
    tactics: numbers(s.tactics),
    summonCount: num(s.summonCount, 0),
    relics,
    adventure: {
      chapter: Math.max(1, Math.floor(num(adventure.chapter, 1))),
      bestDay: num(adventure.bestDay, 0),
      run: isRecord(adventure.run) && Array.isArray(adventure.run.log) ? (adventure.run as unknown as SaveState['adventure']['run']) : null,
    },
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
    day: str(s.day, base.day),
    lastSeen: num(s.lastSeen, base.lastSeen),
    settings: {
      sound: bool(settings.sound, true),
      volume: num(settings.volume, 0.5, 0, 1),
      unit: settings.unit === 'korean' ? 'korean' : 'alpha',
    },
  };
}
