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
  /** 남길 조건에 걸렸는지. 아니면 그 자리에서 분해했다 */
  kept: boolean;
  /** 전투력 조건에 걸렸을 때 가장 어울리는 슬롯. 아니면 선택한 슬롯 */
  slot: number;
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

/**
 * 남길 조건을 보는 눈. 전투력은 끼고 있는 것뿐 아니라 이미 보관한 장비까지 모두 챙겨 입었다고 치고 견준다.
 * 그러지 않으면 갈아입기 전까지 나오는 장비가 모두 '오르는 장비'가 되어 보관함이 금세 찬다.
 */
function watcher(s: SaveState): (item: Equip) => Forged {
  const { cpOn, scope, gradeOn, grade } = s.autoForge;
  const slots = scope === 'all' ? filled(s) : [s.selectedSlot];
  const fit = fitter(s);
  let gear = cpOn ? dress(s, slots).gear : s.gear;
  return (item) => {
    let best = { slot: s.selectedSlot, gain: 0 };
    if (cpOn) {
      for (const slot of slots) {
        const gain = fit(slot, wear(gear, slot, item)) - fit(slot, gear);
        if (gain > best.gain) best = { slot, gain };
      }
    }
    if (best.gain > 0) gear = wear(gear, best.slot, item);
    return { item, kept: best.gain > 0 || (gradeOn && item.grade >= grade), slot: best.slot };
  };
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
  const judge = mode === 'hand' ? null : watcher(s);
  const scrap = (item: Equip) => {
    const value = dismantleValue(item);
    run.gold = safe(run.gold + value.gold);
    exp += value.exp;
  };
  while (run.opened.length < want && !run.held) {
    if (mode === 'store' && stash.length >= STASH_MAX) {
      const spare = s.autoForge.tidy ? spareItems({ ...s, stash }) : [];
      if (spare.length === 0) {
        run.full = true;
        break;
      }
      for (const item of spare) scrap(item);
      stash = stash.filter((x) => !spare.includes(x));
    }
    const item = rollEquip(rollGrade(s.anvilLevel), s.stage);
    // 한 번이라도 두드려 낸 외형은 도감에 남는다.
    const skin = skinOf(item);
    if (skin) skins.add(skin);
    const made = judge ? judge(item) : { item, kept: true, slot: s.selectedSlot };
    run.opened.push(made);
    exp += ANVIL_OPEN_EXP;
    if (!made.kept) scrap(item);
    else if (mode === 'store') {
      stash.push(item);
      stored += 1;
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
      // 다른 슬롯에 어울리는 장비로 멈췄으면 그 슬롯을 펼쳐 보여 준다.
      selectedSlot: run.opened[n - 1]?.item === run.held ? run.opened[n - 1]?.slot ?? s.selectedSlot : s.selectedSlot,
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

/** 보관함에서 쓸 일이 없는 장비: 가장 좋게 나눠 입혀도 남고, 전설보다 낮은 것 */
export function spareItems(s: SaveState, below: number = KEEP_GRADE): Equip[] {
  const worn = new Set(dress(s, filled(s)).gear.flatMap((g) => Object.values(g.items)));
  return s.stash.filter((x) => x.grade < below && !worn.has(x));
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
