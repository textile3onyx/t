import { CLASSES } from '../data/classes';
import { getHero, LEADER_ID, RARITY } from '../data/heroes';
import { STAR_POWER, starIndex } from '../data/stars';
import type { Preset, SaveState } from '../store/types';

export type PresetError = 'leader' | 'full';
export type PresetResult = { ok: true; preset: Preset } | { ok: false; error: PresetError };

const ok = (preset: Preset): PresetResult => ({ ok: true, preset });
const fail = (error: PresetError): PresetResult => ({ ok: false, error });

function clone(p: Preset): Preset {
  return { heroes: [...p.heroes], cells: [...p.cells], relics: [...p.relics] };
}

/** 영웅이 서 있는 칸이면 그 슬롯 번호, 아니면 -1 */
export function slotAtCell(p: Preset, cell: number): number {
  return p.heroes.findIndex((id, i) => id !== null && p.cells[i] === cell);
}

function setCell(p: Preset, slot: number, cell: number): void {
  // 빈 슬롯도 칸 번호를 갖고 있으므로 겹치지 않게 서로 맞바꾼다.
  const other = p.cells.findIndex((c, i) => c === cell && i !== slot);
  const old = p.cells[slot] ?? slot;
  if (other >= 0) p.cells[other] = old;
  p.cells[slot] = cell;
}

/** 슬롯의 영웅을 다른 칸으로 옮긴다. 이미 누가 있으면 자리를 바꾼다. */
export function moveSlotToCell(preset: Preset, slot: number, cell: number): PresetResult {
  const p = clone(preset);
  setCell(p, slot, cell);
  return ok(p);
}

/** 명단의 영웅을 칸에 세운다. open은 열려 있는 출격 슬롯 수다. */
export function placeHero(preset: Preset, heroId: string, cell: number, open: number): PresetResult {
  const current = preset.heroes.indexOf(heroId);
  if (current >= 0) return moveSlotToCell(preset, current, cell);
  const p = clone(preset);
  const occupied = slotAtCell(p, cell);
  const empty = p.heroes.findIndex((h, i) => h === null && i < open);
  if (occupied >= 0) {
    if (p.heroes[occupied] === LEADER_ID) {
      // 주인공은 1번 슬롯을 떠나지 않는다. 빈 슬롯이 있으면 새 동료가 그 슬롯에 들어가고 서 있는 칸만 서로 바꾼다.
      if (empty < 0) return fail('leader');
      p.heroes[empty] = heroId;
      setCell(p, empty, cell);
      return ok(p);
    }
    p.heroes[occupied] = heroId;
    return ok(p);
  }
  if (empty < 0) return fail('full');
  p.heroes[empty] = heroId;
  setCell(p, empty, cell);
  return ok(p);
}

/** 장비가 귀속된 슬롯 번호만 맞바꾼다. 서 있는 칸은 영웅을 따라간다. 1번은 내 캐릭터 고정이라 바꿀 수 없다. */
export function swapSlots(preset: Preset, a: number, b: number): PresetResult {
  if (a === 0 || b === 0) return fail('leader');
  const p = clone(preset);
  [p.heroes[a], p.heroes[b]] = [p.heroes[b] ?? null, p.heroes[a] ?? null];
  const ca = p.cells[a] ?? a;
  p.cells[a] = p.cells[b] ?? b;
  p.cells[b] = ca;
  return ok(p);
}

export function removeSlot(preset: Preset, slot: number): PresetResult {
  if (preset.heroes[slot] === LEADER_ID) return fail('leader');
  const p = clone(preset);
  p.heroes[slot] = null;
  return ok(p);
}

/** 장비를 뺀 영웅 자신의 힘. 누구를 세울지 줄 세우는 데만 쓴다. */
export function heroStrength(id: string, star: number): number {
  const h = getHero(id);
  return RARITY[h.rarity].power * (STAR_POWER[starIndex(star)] ?? 1) * (h.atk + h.hp + h.def);
}

/** 가장 강한 동료로 열린 슬롯을 채우고 직업에 어울리는 열에 세운다. */
export function autoArrange(preset: Preset, owned: SaveState['heroes'], open: number): Preset {
  const ranked = Object.keys(owned).filter((id) => id !== LEADER_ID)
    .sort((a, b) => heroStrength(b, owned[b]?.star ?? 1) - heroStrength(a, owned[a]?.star ?? 1));
  return arrange(preset, ranked.slice(0, open - 1), open);
}

/** 고른 동료를 열린 슬롯에 넣고 직업에 어울리는 열에 세운다. 이미 나가 있는 동료는 쓰던 슬롯(장비)을 그대로 쓴다. */
export function arrange(preset: Preset, picks: readonly string[], open: number): Preset {
  const p = clone(preset);
  const chosen = new Set([LEADER_ID, ...picks]);
  p.heroes = p.heroes.map((id, i) => (i < open && id && chosen.has(id) ? id : null));
  for (const id of chosen) {
    if (p.heroes.includes(id)) continue;
    const slot = p.heroes.findIndex((h, i) => h === null && i < open);
    if (slot >= 0) p.heroes[slot] = id;
  }
  const free = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const rows = [1, 0, 2];
  p.heroes.forEach((id, slot) => {
    if (!id) return;
    const col = CLASSES[getHero(id).cls].preferCol;
    const cell = [col, 1, 0, 2].flatMap((c) => rows.map((r) => r * 3 + c)).find((c) => free.has(c)) ?? 0;
    free.delete(cell);
    p.cells[slot] = cell;
  });
  p.heroes.forEach((id, slot) => {
    if (id) return;
    const cell = [...free][0] ?? 0;
    free.delete(cell);
    p.cells[slot] = cell;
  });
  return p;
}

/** 주인공을 1번 슬롯으로 되돌리고, 잠긴 슬롯에 서 있던 동료를 내린다. 바뀐 것이 없으면 같은 객체를 돌려준다. */
export function enforceSlots(preset: Preset, open: number): { preset: Preset; benched: string[] } {
  const benched = preset.heroes.flatMap((id, i) => (i >= open && id && id !== LEADER_ID ? [id] : []));
  const at = preset.heroes.indexOf(LEADER_ID);
  if (at === 0 && benched.length === 0) return { preset, benched };
  const p = clone(preset);
  if (at !== 0) {
    const displaced = p.heroes[0] ?? null;
    if (at > 0) {
      p.heroes[at] = displaced;
      [p.cells[0], p.cells[at]] = [p.cells[at] ?? at, p.cells[0] ?? 0];
      if (at >= open && displaced) benched.push(displaced);
    } else if (displaced) benched.push(displaced);
    p.heroes[0] = LEADER_ID;
  }
  p.heroes = p.heroes.map((id, i) => (i < open ? id : null));
  return { preset: p, benched };
}
