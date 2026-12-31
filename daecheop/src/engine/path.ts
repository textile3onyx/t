import { CLASSES } from '../data/classes';
import { BLOCK, TERRAIN, type TerrainId } from '../data/terrain';
import type { Battle, Unit } from './types';

export const DIRS: readonly [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];

export const idx = (b: Battle, x: number, y: number): number => y * b.w + x;
export const xOf = (b: Battle, i: number): number => i % b.w;
export const yOf = (b: Battle, i: number): number => Math.floor(i / b.w);
export const inside = (b: Battle, x: number, y: number): boolean => x >= 0 && y >= 0 && x < b.w && y < b.h;
export const dist = (ax: number, ay: number, bx: number, by: number): number => Math.abs(ax - bx) + Math.abs(ay - by);

export function terrainAt(b: Battle, i: number): TerrainId {
  return b.tiles[i] ?? 'mountain';
}

export function unitAt(b: Battle, x: number, y: number): Unit | null {
  for (const u of b.units) if (u.alive && u.x === x && u.y === y) return u;
  return null;
}

/** 물이 불어 있는 동안 여울은 끊기고 강기슭은 진창이 된다. */
export function stepCost(b: Battle, u: Unit, i: number): number {
  const t = terrainAt(b, i);
  if (b.flood > 0) {
    if (t === 'ford') return BLOCK;
    if (t === 'low') return Math.max(2, TERRAIN.low.cost[CLASSES[u.cls].gait]);
  }
  return TERRAIN[t].cost[CLASSES[u.cls].gait];
}

export interface Reach {
  /** 칸마다 드는 이동력. 닿지 못하면 Infinity. */
  cost: number[];
  prev: number[];
}

/**
 * 한 부대가 갈 수 있는 칸. 같은 편은 지나가고 상대는 막는다.
 * `budget`을 넘는 칸은 닿지 못한 것으로 둔다. `through`를 주면 상대가 선 칸도 그만큼 비싸게 지나간다(길 찾기용).
 */
export function reach(b: Battle, u: Unit, budget: number, through = 0): Reach {
  const n = b.w * b.h;
  const cost = new Array<number>(n).fill(Infinity);
  const prev = new Array<number>(n).fill(-1);
  const blocked = new Array<number>(n).fill(0);
  for (const o of b.units) if (o.alive && o.side !== u.side) blocked[idx(b, o.x, o.y)] = 1;
  const start = idx(b, u.x, u.y);
  cost[start] = 0;
  // 칸이 백 개 남짓이라 정렬 없는 큐로도 충분하다.
  const open = [start];
  while (open.length) {
    let best = 0;
    for (let k = 1; k < open.length; k++) if ((cost[open[k]!] ?? Infinity) < (cost[open[best]!] ?? Infinity)) best = k;
    const cur = open.splice(best, 1)[0]!;
    const cx = xOf(b, cur);
    const cy = yOf(b, cur);
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inside(b, nx, ny)) continue;
      const ni = idx(b, nx, ny);
      let step = stepCost(b, u, ni);
      if (step >= BLOCK) continue;
      if (blocked[ni]) {
        if (!through) continue;
        step += through;
      }
      const total = (cost[cur] ?? Infinity) + step;
      if (total > budget || total >= (cost[ni] ?? Infinity)) continue;
      if (cost[ni] === Infinity) open.push(ni);
      cost[ni] = total;
      prev[ni] = cur;
    }
  }
  return { cost, prev };
}

/** 출발 칸부터 `to`까지의 칸 목록 */
export function pathTo(r: Reach, to: number): number[] {
  const path: number[] = [];
  for (let cur = to; cur >= 0; cur = r.prev[cur] ?? -1) path.push(cur);
  return path.reverse();
}

/** 이번 차례에 멈출 수 있는 칸: 닿을 수 있고 비어 있거나 제자리 */
export function stops(b: Battle, u: Unit, r: Reach): number[] {
  const out: number[] = [];
  const taken = new Set<number>();
  for (const o of b.units) if (o.alive && o !== u) taken.add(idx(b, o.x, o.y));
  for (let i = 0; i < r.cost.length; i++) if (r.cost[i] !== Infinity && !taken.has(i)) out.push(i);
  return out;
}
