import { ANVIL_OPEN_EXP, dismantleValue, gainAnvilExp, KEEP_GRADE, PART_IDS, rollEquip, rollGrade, STASH_MAX, type Equip, type PartId } from '../data/equipment';
import { skinOf } from '../data/skins';
import { safe } from '../lib/math';
import type { SaveState, SlotGear } from '../store/types';
import { bump } from './progress';
import { memberBuilder } from './stats';

/** 단조와 장비 보관함의 규칙. 상태를 읽어 바뀔 부분만 돌려준다. */

const wear = (gear: readonly SlotGear[], slot: number, item: Equip): SlotGear[] =>
  gear.map((g, i) => (i === slot ? { ...g, items: { ...g.items, [item.part]: item } } : g));

/** 스테이지·보스덱에서 slot의 영웅이 이 장비를 찼을 때의 전투력. 빈 슬롯은 0 */
function fitter(s: SaveState): (slot: number, gear: readonly SlotGear[]) => number {
  const { build } = memberBuilder(s, 'stage');
  return (slot, gear) => build(slot, gear[slot])?.cp ?? 0;
}

/** 이 장비를 각 슬롯에 끼웠을 때의 전투력 변화 */
export function equipDeltas(s: SaveState, items: readonly Equip[]): number[][] {
  const fit = fitter(s);
  const now = s.gear.map((_, slot) => fit(slot, s.gear));
  return items.map((item) => s.gear.map((_, slot) => fit(slot, wear(s.gear, slot, item)) - (now[slot] ?? 0)));
}

/** 경험치를 화로에 넣는다. 승급 중이면 다음 레벨 몫으로 쌓인다. */
export function anvilExp(s: SaveState, gain: number): number {
  return gainAnvilExp(s.anvilLevel + (s.anvilEnd > 0 ? 1 : 0), s.anvilExp, gain);
}

export interface Forged {
  item: Equip;
  /** 남겼는지. 아니면 분해했다 */
  kept: boolean;
}

/**
 * hand: 한 개를 열어 바로 고른다.
 * ask: 남길 장비가 나올 때까지 열고, 나오면 멈춰서 고른다.
 * store: 남길 장비는 보관함에 넣으며 끝까지 연다.
 */
export type ForgeMode = 'hand' | 'ask' | 'store';

export interface ForgeRun {
  opened: Forged[];
  /** 분해해서 얻은 엽전 */
  gold: number;
  /** 보관함이 가득 차서 다 열지 못했다 */
  full: boolean;
  /** 고르기를 기다리는 장비 */
  held: Equip | null;
}

const filled = (s: SaveState): number[] => s.presets.stage.heroes.flatMap((id, i) => (id ? [i] : []));

/** 이 장비로 가장 강해지는 슬롯. 강해지는 곳이 없으면 선택한 슬롯 */
function bestSlot(s: SaveState, item: Equip): number {
  const deltas = equipDeltas(s, [item])[0] ?? [];
  return filled(s).reduce((best, slot) => ((deltas[slot] ?? 0) > Math.max(0, deltas[best] ?? 0) ? slot : best), s.selectedSlot);
}

/** 보따리를 count개까지 연다. 보따리가 없거나 아직 고르지 않은 장비가 있으면 null */
export function forgeRun(s: SaveState, count: number, mode: ForgeMode): { patch: Partial<SaveState>; run: ForgeRun } | null {
  if (s.pending || s.box < 1) return null;
  const run: ForgeRun = { opened: [], gold: 0, full: false, held: null };
  let stash = [...s.stash];
  let stored = 0;
  const skins = new Set(s.skins);
  let exp = 0;
  const want = Math.min(Math.floor(s.box), count);
  // 남길지는 등급만 보고 정한다. 능력치로 가르지 않는다.
  const keep = mode === 'hand' ? 0 : s.autoForge.grade;
  const scrap = (item: Equip) => {
    const value = dismantleValue(item);
    run.gold = safe(run.gold + value.gold);
    exp += value.exp;
  };
  while (run.opened.length < want && !run.held) {
    if (mode === 'store' && stash.length >= STASH_MAX && !(s.autoForge.tidy && stash.some((x) => x.grade < KEEP_GRADE))) {
      run.full = true;
      break;
    }
    const item = rollEquip(rollGrade(s.anvilLevel), s.stage);
    // 한 번이라도 두드려 낸 외형은 도감에 남는다.
    const skin = skinOf(item);
    if (skin) skins.add(skin);
    const made: Forged = { item, kept: item.grade >= keep };
    run.opened.push(made);
    exp += ANVIL_OPEN_EXP;
    if (!made.kept) scrap(item);
    else if (mode === 'store') {
      stash.push(item);
      stored += 1;
      if (stash.length > STASH_MAX) {
        // 가장 낮은 등급, 그중 먼저 넣은 것
        const out = stash.reduce((low, x) => (x.grade < low.grade ? x : low));
        const fresh = run.opened.find((x) => x.item === out);
        if (fresh) {
          fresh.kept = false;
          stored -= 1;
        }
        stash = stash.filter((x) => x !== out);
        scrap(out);
      }
    } else run.held = item;
  }
  const n = run.opened.length;
  if (n === 0) return { patch: {}, run };
  return {
    run,
    patch: {
      ...bump(s, { forge: n }),
      box: s.box - n,
      boxesOpened: s.boxesOpened + n,
      pending: run.held,
      stash,
      stashNew: Math.min(stash.length, s.stashNew + stored),
      gold: safe(s.gold + run.gold),
      anvilExp: anvilExp(s, exp),
      // 자동 단조가 멈췄으면 가장 어울리는 슬롯을 펼쳐 보여 준다.
      ...(mode === 'ask' && run.held ? { selectedSlot: bestSlot(s, run.held) } : {}),
      ...(skins.size > s.skins.length ? { skins: [...skins] } : {}),
    },
  };
}

/** 보관함의 장비를 끼우고, 끼고 있던 것은 보관함에 넣는다. */
export function wearStored(s: SaveState, id: string, slot: number): Partial<SaveState> | null {
  const item = s.stash.find((x) => x.id === id);
  const old = item && s.gear[slot]?.items[item.part];
  if (!item || !s.gear[slot]) return null;
  return { gear: wear(s.gear, slot, item), stash: s.stash.flatMap((x) => (x.id !== id ? [x] : old ? [old] : [])) };
}

/** 보관함에서 전투력이 오르는 장비를 모두 골라 끼운다. 오를 것이 없으면 null */
export function wearBest(s: SaveState): { patch: Partial<SaveState>; count: number; gain: number } | null {
  const slots = filled(s);
  const best = dress(s, slots);
  if (best.count === 0) return null;
  const fit = fitter(s);
  const gain = slots.reduce((sum, slot) => sum + fit(slot, best.gear) - fit(slot, s.gear), 0);
  return { patch: { gear: best.gear, stash: best.stash }, count: best.count, gain };
}

/**
 * slots에 보관함의 장비를 가장 좋게 나눠 입힌 모습. 한 영웅의 전투력은 자기 장비로만 정해지므로 부위마다 (슬롯, 장비) 표를
 * 한 번 만들고, 가장 많이 오르는 것부터 바꾼다. 내려온 장비도 다른 슬롯의 후보가 된다.
 */
function dress(s: SaveState, slots: readonly number[]): { gear: SlotGear[]; stash: Equip[]; count: number } {
  let gear = s.gear;
  let stash = s.stash;
  const fit = fitter(s);
  // 한 부위를 바꾸면 다른 부위의 값도 조금 달라진다. 바뀌는 것이 없을 때까지 부위를 다시 훑는다.
  for (let left = PART_IDS.length, turn = 0; left > 0 && turn < PART_IDS.length * 5; left -= 1, turn += 1) {
    const part = PART_IDS[turn % PART_IDS.length] as PartId;
    const pool = stash.filter((x) => x.part === part);
    if (pool.length === 0) continue;
    const from = gear;
    const worn = slots.map((slot) => from[slot]?.items[part]);
    const all = [...pool, ...worn.flatMap((x) => x ?? [])];
    // 비어 있던 부위는 지금 전투력이 곧 기준이다.
    const empty = slots.map((slot) => fit(slot, from));
    const score = slots.map((slot) => new Map(all.map((item) => [item, fit(slot, wear(from, slot, item))])));
    const on = [...worn];
    // 바꿀 때마다 전투력 합이 커지므로 반드시 끝난다. 횟수는 만일을 위한 상한이다.
    for (let guard = 0; guard < STASH_MAX; guard += 1) {
      let best: { at: number; item: Equip; gain: number } | null = null;
      for (const [at, cur] of on.entries()) {
        const now = (cur ? score[at]?.get(cur) : empty[at]) ?? 0;
        for (const item of pool) {
          const gain = (score[at]?.get(item) ?? 0) - now;
          if (gain > (best?.gain ?? 0)) best = { at, item, gain };
        }
      }
      if (!best) break;
      const old = on[best.at];
      pool.splice(pool.indexOf(best.item), 1, ...(old ? [old] : []));
      on[best.at] = best.item;
    }
    on.forEach((item, at) => {
      if (!item || item === worn[at]) return;
      gear = wear(gear, slots[at] ?? 0, item);
      left = PART_IDS.length;
    });
    stash = [...stash.filter((x) => x.part !== part), ...pool];
  }
  const count = gear.reduce((sum, g, i) => sum + PART_IDS.filter((p) => g.items[p] !== s.gear[i]?.items[p]).length, 0);
  return { gear, stash, count };
}
