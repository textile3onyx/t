import { CLASSES } from '../data/classes';
import { BLOCK, TERRAIN } from '../data/terrain';
import type { Side } from '../data/types';
import {
  attack, canAttack, forecast, internals, living, move, moveRange, relocate, skillTargets, stratagemReady, targetsFrom,
  threatTiles, unitOf, useSkill, useStratagem, wait, endAllyPhase, endEnemyPhase, type Forecast,
} from './battle';
import { DIRS, dist, idx, inside, reach, stepCost, stops, terrainAt, xOf, yOf, type Reach } from './path';
import type { Battle, Ev, Unit } from './types';

/*
 * 적의 차례와, 균형을 재는 자동 플레이가 함께 쓰는 판단.
 * 한 부대씩 '갈 수 있는 칸 × 칠 수 있는 상대'를 모두 따져 가장 이로운 수를 둔다. 난수는 쓰지 않는다.
 */

const other = (side: Side): Side => (side === 'ally' ? 'enemy' : 'ally');

interface Option {
  tile: number;
  target: Unit;
  /** 계책으로 치는 수 */
  skill: boolean;
  score: number;
}

function worth(a: Unit, d: Unit, f: Forecast): number {
  let s = f.dmg * 3;
  if (f.kill) s += 45 + (d.hero ? 40 : 0) + (d.vital ? 500 : 0);
  else if (d.hero) s += 6;
  s -= f.counter * 2;
  if (f.dies) s -= a.hero ? 200 : 40;
  return s;
}

/**
 * 상대의 다음 차례에 그 칸에서 맞게 될 피해의 합. 조심스럽게 두는 쪽만 쓴다.
 * 칸마다 상대가 닿는지와 그때의 피해를 따로 적어, 쓰러뜨릴 상대의 몫은 뺄 수 있게 한다.
 */
function dangerMap(b: Battle, u: Unit, spots: number[]): Map<number, Map<number, number>> {
  const out = new Map<number, Map<number, number>>();
  const ox = u.x;
  const oy = u.y;
  for (const foe of living(b, other(u.side))) {
    const threat = new Set(threatTiles(b, foe));
    for (const tile of spots) {
      if (!threat.has(tile)) continue;
      u.x = xOf(b, tile);
      u.y = yOf(b, tile);
      // 상대가 붙어서 친다고 보고 피해만 잰다. 반격은 따지지 않는다.
      const dmg = forecast(b, foe, foe.x, foe.y, u, { noCounter: true }).dmg;
      let row = out.get(tile);
      if (!row) out.set(tile, row = new Map());
      row.set(foe.uid, dmg);
    }
  }
  u.x = ox;
  u.y = oy;
  return out;
}

function exposure(u: Unit, danger: Map<number, Map<number, number>> | null, tile: number, slain: Unit | null): number {
  const row = danger?.get(tile);
  if (!row) return 0;
  let total = 0;
  for (const [uid, dmg] of row) if (uid !== slain?.uid) total += dmg;
  return total * 1.5 + (total >= u.hp ? (u.vital ? 400 : 50) : 0);
}

/** 이번 차례에 둘 수 있는 가장 좋은 공격. 없으면 null. */
function bestAttack(
  b: Battle, u: Unit, spots: number[], danger: Map<number, Map<number, number>> | null = null,
): Option | null {
  let best: Option | null = null;
  const consider = (o: Option, f: Forecast | null) => {
    o.score -= exposure(u, danger, o.tile, f?.kill ? o.target : null);
    if (!best || o.score > best.score) best = o;
  };
  const home = idx(b, u.x, u.y);
  for (const tile of spots) {
    if (u.cls === 'siege' && tile !== home) continue;
    const x = xOf(b, tile);
    const y = yOf(b, tile);
    const ground = TERRAIN[terrainAt(b, tile)].def * 2;
    for (const d of targetsFrom(b, u, x, y)) {
      const f = forecast(b, u, x, y, d);
      consider({ tile, target: d, skill: false, score: worth(u, d, f) + ground }, f);
    }
    const s = u.skill;
    if (!s || u.cd > 0) continue;
    if (s.kind === 'strike') {
      for (const d of living(b, other(u.side))) {
        const range = dist(x, y, d.x, d.y);
        if (range < s.rmin || range > s.rmax) continue;
        const f = forecast(b, u, x, y, d, { mult: s.mult, noCounter: true });
        consider({ tile, target: d, skill: true, score: worth(u, d, f) + ground + 2 }, f);
      }
    } else if (s.kind === 'whirl') {
      const near = living(b, other(u.side)).filter((d) => dist(x, y, d.x, d.y) === 1);
      if (near.length < 2) continue;
      let total = ground;
      for (const d of near) total += worth(u, d, forecast(b, u, x, y, d, { mult: s.mult, noCounter: true }));
      consider({ tile, target: near[0]!, skill: true, score: total }, null);
    }
  }
  return best;
}

/**
 * 목표 칸까지 이 부대가 걸어가는 데 드는 이동력을 칸마다 적는다.
 * 상대가 선 칸은 `through`만큼 비싸게 쳐서, 길이 막혀도 다가갈 방향은 남긴다.
 */
function field(b: Battle, u: Unit, sources: number[], through: number): number[] {
  const n = b.w * b.h;
  const cost = new Array<number>(n).fill(Infinity);
  const blocked = new Array<number>(n).fill(0);
  for (const o of b.units) if (o.alive && o.side !== u.side) blocked[idx(b, o.x, o.y)] = 1;
  const open: number[] = [];
  for (const s of sources) {
    cost[s] = 0;
    open.push(s);
  }
  while (open.length) {
    let best = 0;
    for (let k = 1; k < open.length; k++) if ((cost[open[k]!] ?? Infinity) < (cost[open[best]!] ?? Infinity)) best = k;
    const cur = open.splice(best, 1)[0]!;
    // 거꾸로 푼다: 이웃에서 지금 칸으로 들어오는 값은 지금 칸의 이동 비용이다.
    let enter = stepCost(b, u, cur);
    if (enter >= BLOCK) continue;
    if (blocked[cur]) {
      if (!through) continue;
      enter += through;
    }
    const cx = xOf(b, cur);
    const cy = yOf(b, cur);
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inside(b, nx, ny)) continue;
      const ni = idx(b, nx, ny);
      if (stepCost(b, u, ni) >= BLOCK) continue;
      const total = (cost[cur] ?? Infinity) + enter;
      if (total >= (cost[ni] ?? Infinity)) continue;
      if (cost[ni] === Infinity) open.push(ni);
      cost[ni] = total;
    }
  }
  return cost;
}

/** 갈 수 있는 칸 가운데 목표에 가장 가까운 칸. 같으면 지키기 좋은 땅을 고른다. `risk`를 주면 위험한 칸을 그만큼 멀게 친다. */
function nearest(b: Battle, spots: number[], f: number[], from: number, risk?: (tile: number) => number): number {
  let best = from;
  let bestCost = (f[from] ?? Infinity) + (risk?.(from) ?? 0);
  let bestGround = TERRAIN[terrainAt(b, from)].def;
  for (const s of spots) {
    const c = (f[s] ?? Infinity) + (risk?.(s) ?? 0);
    const ground = TERRAIN[terrainAt(b, s)].def;
    if (c < bestCost || (c === bestCost && ground > bestGround)) {
      best = s;
      bestCost = c;
      bestGround = ground;
    }
  }
  return best;
}

/** 상대를 칠 수 있는 자리들 */
function strikeSpots(b: Battle, u: Unit, foes: Unit[]): number[] {
  const out = new Set<number>();
  for (const d of foes) {
    for (let dy = -u.rmax; dy <= u.rmax; dy++) {
      for (let dx = -u.rmax; dx <= u.rmax; dx++) {
        const range = Math.abs(dx) + Math.abs(dy);
        if (range < u.rmin || range > u.rmax || !inside(b, d.x + dx, d.y + dy)) continue;
        const i = idx(b, d.x + dx, d.y + dy);
        if (stepCost(b, u, i) < BLOCK) out.add(i);
      }
    }
  }
  return [...out];
}

function strike(b: Battle, u: Unit, r: Reach, o: Option, ev: Ev[]): void {
  relocate(b, u, r, o.tile, ev);
  u.done = true;
  if (o.skill && u.skill) {
    u.done = false;
    ev.push(...useSkill(b, u, o.target));
  } else {
    internals.fight(b, u, o.target, ev);
    internals.check(b, ev);
  }
}

/** 옮긴 자리에서 닿는 상대가 있으면 친다. */
function opportunity(b: Battle, u: Unit, ev: Ev[]): void {
  if (!u.alive || !canAttack(u)) return;
  const here = idx(b, u.x, u.y);
  const o = bestAttack(b, u, [here]);
  if (o && o.score > 0) strike(b, u, reach(b, u, 0), o, ev);
}

export interface ActOptions {
  /** goal·flee 부대가 향하는 칸. 주지 않으면 달아나는 적은 탈출 칸으로, 밀고 오는 적은 본진(없으면 점령 칸)으로 간다. */
  goals?: number[];
  /** 칠 상대가 없으면 다가가지 않고 자리를 지킨다 */
  stay?: boolean;
  /** 서지 않을 칸 */
  avoid?: (tile: number) => boolean;
  /** 맞을 자리를 피하며 둔다 */
  careful?: boolean;
}

/** 한 부대가 제 방식대로 한 수를 둔다. */
export function act(b: Battle, u: Unit, opt: ActOptions = {}): Ev[] {
  const ev: Ev[] = [];
  if (!u.alive || u.done || u.asleep || b.result) return ev;
  const foes = living(b, other(u.side));
  if (!foes.length) return ev;
  const here = idx(b, u.x, u.y);
  const r = u.ai === 'guard' ? reach(b, u, 0) : moveRange(b, u);
  const spots = stops(b, u, r).filter((i) => i === here || !opt.avoid?.(i));
  const danger = opt.careful ? dangerMap(b, u, spots) : null;
  const best = bestAttack(b, u, spots, danger);

  if (u.ai === 'goal' || u.ai === 'flee') {
    const aim = opt.goals ?? (u.ai === 'flee' ? b.exits : b.base.length ? b.base : b.seize.length ? b.seize : b.exits);
    const open = field(b, u, aim, 0);
    if ((open[here] ?? Infinity) < Infinity) {
      // 길이 뚫려 있다. 끝까지 가고, 간 자리에서 닿는 상대만 친다.
      relocate(b, u, r, nearest(b, spots, open, here), ev);
      if (!internals.slip(b, u, ev)) {
        internals.check(b, ev);
        opportunity(b, u, ev);
      }
      u.done = true;
      return ev;
    }
    // 길이 막혔다. 막아선 상대와 싸운다.
    if (best && best.score > 0) {
      strike(b, u, r, best, ev);
      return ev;
    }
    relocate(b, u, r, nearest(b, spots, field(b, u, aim, 4), here), ev);
    u.done = true;
    internals.check(b, ev);
    return ev;
  }

  if (u.ai === 'hold') {
    if (!best && u.hp === u.maxHp) return ev;
    u.ai = 'attack';
  }
  if (best && best.score > 0) {
    strike(b, u, r, best, ev);
    return ev;
  }
  if (u.ai === 'guard') return ev;
  if (opt.stay) {
    // 자리를 지키되, 맞을 자리라면 덜 맞는 곳으로 비킨다.
    if (danger) relocate(b, u, r, nearest(b, spots, new Array<number>(b.w * b.h).fill(0), here, (t) => exposure(u, danger, t, null)), ev);
    return ev;
  }
  const risk = danger ? (t: number) => exposure(u, danger, t, null) / 6 : undefined;
  relocate(b, u, r, nearest(b, spots, field(b, u, strikeSpots(b, u, foes), 4), here, risk), ev);
  u.done = true;
  internals.check(b, ev);
  return ev;
}

/** 적 한 부대가 움직인다. 더 움직일 부대가 없으면 null. */
export function enemyStep(b: Battle): Ev[] | null {
  while (b.order.length && !b.result) {
    const u = unitOf(b, b.order.shift()!);
    if (!u || !u.alive || u.done) continue;
    const ev = act(b, u);
    u.done = true;
    return ev;
  }
  return null;
}

// ── 자동 플레이 ────────────────────────────────────────

function floodNow(b: Battle): boolean {
  const s = b.def.stratagem;
  if (!s || s.kind !== 'flood') return false;
  let foes = 0;
  let mine = 0;
  for (const u of b.units) {
    if (!u.alive) continue;
    const t = terrainAt(b, idx(b, u.x, u.y));
    if (t !== 'ford' && t !== 'low') continue;
    if (u.side === 'enemy') foes++;
    else mine += u.vital ? 9 : 1;
  }
  return foes - mine * 2 >= 3 || (b.turn >= s.from + 4 && foes > mine);
}


/**
 * 성문 지키기. 성문이 비었거나 지키는 부대가 지쳤으면 성한 부대와 바꾼다.
 * 사람이라면 가장 먼저 챙길 일이라, 봇도 다른 수보다 먼저 둔다.
 */
function manGates(b: Battle, keep: Set<number>, ev: Ev[]): void {
  const gates = [...keep].filter((t) => terrainAt(b, t) === 'gate');
  const foes = living(b, 'enemy');
  const far = (t: number) => Math.min(...foes.map((f) => dist(xOf(b, t), yOf(b, t), f.x, f.y)), 99);
  for (const g of gates) {
    const holder = b.units.find((u) => u.alive && idx(b, u.x, u.y) === g) ?? null;
    if (holder?.side === 'enemy') continue;
    if (holder && (holder.done || holder.hp >= holder.maxHp * (holder.vital ? 0.7 : 0.45))) continue;
    const fresh = living(b, 'ally')
      .filter((c) => !c.done && !c.moved && c !== holder && c.rmax === 1 && !gates.includes(idx(b, c.x, c.y)))
      .filter((c) => c.hp > (holder?.hp ?? 0) + 6 && !(c.vital && c.hp < c.maxHp * 0.7))
      .filter((c) => (reach(b, c, c.mov).cost[g] ?? Infinity) <= c.mov)
      .sort((p, q) => Number(p.vital) - Number(q.vital) || q.hp - p.hp)[0];
    if (!fresh) continue;
    if (holder) {
      const back = stops(b, holder, moveRange(b, holder))
        .filter((t) => keep.has(t) && !gates.includes(t))
        .sort((p, q) => TERRAIN[terrainAt(b, q)].heal - TERRAIN[terrainAt(b, p)].heal || far(q) - far(p))[0];
      if (back === undefined) continue;
      ev.push(...move(b, holder, xOf(b, back), yOf(b, back)), ...wait(b, holder));
    }
    ev.push(...move(b, fresh, xOf(b, g), yOf(b, g)));
  }
}

/**
 * 아군의 한 차례를 대신 둔다. 사람만큼 잘 두지는 못한다.
 * 이 봇이 넉넉히 이기면 쉬운 전장이고, 아슬아슬하게 지면 생각해서 풀 만한 전장이다.
 */
export function botTurn(b: Battle): Ev[] {
  const ev: Ev[] = [];
  const s = b.def.stratagem;
  if (stratagemReady(b) && s && (s.kind === 'ambush' ? b.turn >= s.from + 1 : floodNow(b))) ev.push(...useStratagem(b));

  const foes = () => living(b, 'enemy');
  const near = (u: Unit) => Math.min(...foes().map((d) => dist(u.x, u.y, d.x, d.y)), 99);
  const units = living(b, 'ally').sort((p, q) => {
    const late = (u: Unit) => (u.skill?.kind === 'command' ? 1 : 0);
    return late(p) - late(q) || near(p) - near(q);
  });
  const o = b.objective;
  const wet = (tile: number) => terrainAt(b, tile) === 'ford' || terrainAt(b, tile) === 'low';
  // 본진을 지키는 싸움에서는 성문 밖으로 나가지 않는다.
  let keep: Set<number> | null = null;
  if (b.base.length && o.kind === 'survive') {
    keep = new Set(b.base);
    const open = [...b.base];
    while (open.length) {
      const cur = open.pop()!;
      if (terrainAt(b, cur) === 'gate') continue;
      for (const [dx, dy] of DIRS) {
        const x = (cur % b.w) + dx;
        const y = Math.floor(cur / b.w) + dy;
        if (x < 0 || y < 0 || x >= b.w || y >= b.h) continue;
        const next = idx(b, x, y);
        const t = terrainAt(b, next);
        if (keep.has(next) || t === 'wall' || t === 'mountain' || t === 'river') continue;
        keep.add(next);
        open.push(next);
      }
    }
  }

  if (keep) manGates(b, keep, ev);
  const gateOpen = () => !!keep && [...keep].some((t) => terrainAt(b, t) === 'gate' && !b.units.some((a) => a.alive && idx(b, a.x, a.y) === t));

  for (const u of units) {
    if (b.result || !u.alive || u.done) continue;
    // 시로 조롱하기: 가장 센 적에게 먼저 쓴다.
    if (u.skill?.kind === 'taunt' && u.cd === 0) {
      const marks = skillTargets(b, u).sort((p, q) => Number(q.hero) - Number(p.hero) || q.atk - p.atk);
      if (marks[0]) ev.push(...useSkill(b, u, marks[0]));
    }
    if (u.skill?.kind === 'rally' && u.cd === 0) {
      const hurt = skillTargets(b, u).filter((a) => a.hp < a.maxHp).length;
      if (hurt >= 2 && near(u) <= 3) {
        ev.push(...useSkill(b, u, null));
        continue;
      }
    }
    if (u.skill?.kind === 'command' && u.cd === 0) {
      const again = skillTargets(b, u).filter((a) => !a.hero)
        .sort((p, q) => near(p) - near(q))[0];
      if (again && near(again) <= again.mov + again.rmax) {
        ev.push(...useSkill(b, u, again));
        again.ai = 'attack';
        ev.push(...act(b, again, {}));
        again.done = true;
        continue;
      }
    }
    if (keep) {
      // 말 탄 부대는 성문 밖의 포차를 한 번에 부술 수 있으면 나가서 부순다.
      if (CLASSES[u.cls].gait === 'horse' && canAttack(u) && !u.moved && !gateOpen() && terrainAt(b, idx(b, u.x, u.y)) !== 'gate') {
        const r = moveRange(b, u);
        let done = false;
        for (const d of foes().filter((f) => f.cls === 'siege')) {
          const spot = stops(b, u, r).find((t) => dist(t % b.w, Math.floor(t / b.w), d.x, d.y) === 1
            && forecast(b, u, t % b.w, Math.floor(t / b.w), d).kill);
          if (spot === undefined) continue;
          ev.push(...move(b, u, spot % b.w, Math.floor(spot / b.w)), ...attack(b, u, d));
          done = true;
          break;
        }
        if (done) continue;
      }
      // 빈 성문은 궁병이 아닌 부대가 메운다.
      if (u.cls !== 'archer' && !u.moved && terrainAt(b, idx(b, u.x, u.y)) !== 'gate') {
        const r = moveRange(b, u);
        const gap = stops(b, u, r).find((t) => terrainAt(b, t) === 'gate');
        if (gap !== undefined) ev.push(...move(b, u, gap % b.w, Math.floor(gap / b.w)));
      }
    }
    const plan: ActOptions = { careful: true };
    u.ai = 'attack';
    if (o.kind === 'lure' && b.lure >= o.count) {
      u.ai = 'goal';
      plan.goals = b.exits;
    } else if (o.kind === 'seize') {
      const free = b.seize.filter((i) => !b.units.some((a) => a.alive && a !== u && idx(b, a.x, a.y) === i));
      if (b.seize.includes(idx(b, u.x, u.y))) u.ai = 'guard';
      else if (free.length && !u.hero) {
        u.ai = 'goal';
        plan.goals = free;
      }
    } else if (o.kind === 'survive') {
      plan.stay = true;
      // 성문을 막고 선 부대는 자리를 뜨지 않는다.
      if (terrainAt(b, idx(b, u.x, u.y)) === 'gate') u.ai = 'guard';
    }
    // 쓰러지면 지는 장수는 앞장서지 않는다. 칼 다섯 자루를 찬 이만 빼고.
    if (u.vital && u.ai === 'attack' && u.atk < 16) plan.stay = true;
    // 물을 터뜨릴 수 있는 동안에는 물가에 서지 않는다.
    if (s?.kind === 'flood' && !b.stratagemUsed && b.turn + 1 >= s.from) plan.avoid = wet;
    if (keep) {
      const walls = keep;
      plan.avoid = (tile) => !walls.has(tile);
    }
    ev.push(...act(b, u, plan));
    // 추격으로 한 번 더 움직일 수 있으면 이어서 둔다.
    if (!u.done && u.alive && !b.result && ev.some((e) => e.t === 'again' && e.uid === u.uid)) ev.push(...act(b, u, plan));
    u.done = true;
  }
  return ev;
}

export interface SimResult {
  result: 'win' | 'lose' | 'timeout';
  reason: string;
  turns: number;
  losses: number;
  kills: number;
  escaped: number;
}

/** 봇이 끝까지 둔 결과. `begin`을 부른 전장을 넘긴다. */
export function autoplay(b: Battle, maxTurns = 40): SimResult {
  while (!b.result && b.turn <= maxTurns) {
    botTurn(b);
    if (b.result) break;
    endAllyPhase(b);
    while (!b.result && enemyStep(b)) { /* 적이 다 움직일 때까지 */ }
    if (b.result) break;
    endEnemyPhase(b);
  }
  return {
    result: b.result ?? 'timeout', reason: b.reason, turns: b.turn, losses: b.losses, kills: b.kills, escaped: b.escaped,
  };
}
