import { CLASSES, COLD, EDGE, ELITE, ELITE_NAME, edgeOf } from '../data/classes';
import { BLOCK, GLYPH, TERRAIN, type TerrainId } from '../data/terrain';
import type { BattleDef, Placement, Side, Step, Trigger } from '../data/types';
import { unitKind } from '../data/units';
import { DIRS, dist, idx, inside, pathTo, reach, stepCost, terrainAt, unitAt, type Reach } from './path';
import type { Battle, Ev, Unit } from './types';

/*
 * 순수 시뮬레이션. DOM도 타이머도 난수도 모른다.
 * 같은 수를 두면 언제나 같은 결과가 나오므로, 화면의 예측 수치는 그대로 실제 결과다.
 */

// ── 만들기 ─────────────────────────────────────────────

function makeUnit(b: Battle, p: Placement, side: Side): Unit {
  const kind = unitKind(p.kind);
  const cls = CLASSES[kind.cls];
  const elite = p.elite ?? 0;
  const maxHp = Math.round((cls.hp + (kind.hp ?? 0)) * (1 + ELITE.hp * elite));
  const label = ELITE_NAME[elite] ?? '';
  return {
    uid: b.nextUid++,
    kind: kind.id,
    side,
    name: label && !kind.hero ? `${label} ${kind.name}` : kind.name,
    cls: kind.cls,
    faction: kind.faction,
    sprite: kind.sprite,
    hero: !!kind.hero,
    vital: !!p.vital,
    boss: !!p.boss,
    tag: p.tag ?? '',
    elite,
    maxHp,
    hp: Math.max(1, Math.round(maxHp * (p.worn ?? 1))),
    atk: cls.atk + (kind.atk ?? 0) + ELITE.atk * elite,
    def: cls.def + (kind.def ?? 0) + ELITE.def * elite,
    mov: kind.mov ?? cls.mov,
    rmin: kind.rmin ?? cls.rmin,
    rmax: kind.rmax ?? cls.rmax,
    x: p.x,
    y: p.y,
    moved: false,
    done: false,
    ai: p.ai ?? 'attack',
    asleep: !!p.asleep,
    cd: 0,
    skill: kind.skill ?? null,
    passive: kind.passive ?? null,
    buffs: [],
    alive: true,
    escaped: false,
    pursued: false,
  };
}

export function createBattle(def: BattleDef): Battle {
  const h = def.map.length;
  const w = def.map[0]?.length ?? 0;
  const tiles: TerrainId[] = [];
  for (const row of def.map) {
    if (row.length !== w) throw new Error(`${def.id}: 지도의 줄 길이가 다르다`);
    for (const ch of row) {
      const t = GLYPH[ch];
      if (!t) throw new Error(`${def.id}: 모르는 지형 글자 ${ch}`);
      tiles.push(t);
    }
  }
  const at = (list: [number, number][] | undefined) => (list ?? []).map(([x, y]) => y * w + x);
  const b: Battle = {
    def, w, h, tiles,
    units: [],
    nextUid: 1,
    turn: 1,
    phase: 'ally',
    result: null,
    reason: '',
    objective: def.objective,
    goalText: def.goalText,
    kills: 0, losses: 0, escaped: 0, lure: 0, held: 0, flood: 0,
    stratagemUsed: false,
    weather: null,
    fired: def.script.map(() => false),
    order: [],
    exits: at(def.exits),
    base: at(def.base),
    seize: at(def.seize),
  };
  for (const p of def.allies) b.units.push(makeUnit(b, p, 'ally'));
  for (const p of def.enemies) b.units.push(makeUnit(b, p, 'enemy'));
  return b;
}

export const unitOf = (b: Battle, uid: number): Unit | null => b.units.find((u) => u.uid === uid) ?? null;
export const living = (b: Battle, side: Side): Unit[] => b.units.filter((u) => u.alive && u.side === side);

// ── 능력치 ─────────────────────────────────────────────

/** 남풍이 불면 아군의 화살은 한 칸 더 나간다. */
export function rangeOf(b: Battle, u: Unit): [number, number] {
  const bonus = b.weather === 'southwind' && u.side === 'ally' && u.rmax >= 2 ? 1 : 0;
  return [u.rmin, u.rmax + bonus];
}

/** (x, y)에 섰을 때의 공격력. 버프, 둘레 장수의 특성, 날씨를 모두 더한다. */
export function atkAt(b: Battle, u: Unit, x: number, y: number): number {
  let v = u.atk;
  for (const f of u.buffs) v += f.atk;
  for (const o of b.units) {
    if (!o.alive || o === u || !o.passive) continue;
    const d = dist(x, y, o.x, o.y);
    if (o.side === u.side && o.passive.kind === 'aura' && d <= o.passive.radius) v += o.passive.atk;
    if (o.side !== u.side && o.passive.kind === 'dread' && d === 1) v -= o.passive.atk;
  }
  if (b.weather === 'southwind' && u.side === 'enemy' && u.rmax >= 2) v -= 3;
  return Math.max(1, v);
}

/** (x, y)에 섰을 때의 방어력. 지형 보정이 들어간다. */
export function defAt(b: Battle, u: Unit, x: number, y: number): number {
  let v = u.def + TERRAIN[terrainAt(b, idx(b, x, y))].def;
  for (const f of u.buffs) v += f.def;
  for (const o of b.units) {
    if (!o.alive || o === u || !o.passive) continue;
    if (o.side === u.side && o.passive.kind === 'aura' && dist(x, y, o.x, o.y) <= o.passive.radius) v += o.passive.def;
  }
  return Math.max(0, v);
}

export interface Forecast {
  dmg: number;
  edge: 1 | 0 | -1;
  kill: boolean;
  /** 포차가 굳은 자리를 때린다 */
  fortified: boolean;
  /** 잠든 적을 친다 */
  asleep: boolean;
  canCounter: boolean;
  counter: number;
  counterEdge: 1 | 0 | -1;
  /** 반격으로 공격한 쪽이 쓰러진다 */
  dies: boolean;
}

function blow(b: Battle, a: Unit, d: Unit, mult: number): { dmg: number; edge: 1 | 0 | -1; fortified: boolean } {
  const edge = edgeOf(a.cls, d.cls);
  let m = mult * (edge > 0 ? EDGE.strong : edge < 0 ? EDGE.weak : 1);
  const fortified = a.cls === 'siege' && TERRAIN[terrainAt(b, idx(b, d.x, d.y))].fortified;
  if (fortified) m *= EDGE.fortified;
  if (d.asleep) m *= EDGE.asleep;
  const dmg = Math.max(1, Math.round(atkAt(b, a, a.x, a.y) * m) - defAt(b, d, d.x, d.y));
  return { dmg, edge, fortified };
}

/** `a`가 (ax, ay)에 서서 `d`를 칠 때 벌어질 일. 실제 결과와 언제나 같다. */
export function forecast(
  b: Battle, a: Unit, ax: number, ay: number, d: Unit, opt: { mult?: number; noCounter?: boolean } = {},
): Forecast {
  const ox = a.x;
  const oy = a.y;
  a.x = ax;
  a.y = ay;
  try {
    const first = blow(b, a, d, opt.mult ?? 1);
    const kill = first.dmg >= d.hp;
    const reachBack = dist(ax, ay, d.x, d.y);
    const [rmin, rmax] = rangeOf(b, d);
    const canCounter = !opt.noCounter && !kill && !d.asleep && d.cls !== 'siege' && reachBack >= rmin && reachBack <= rmax;
    const back = canCounter ? blow(b, d, a, 1) : null;
    return {
      dmg: first.dmg,
      edge: first.edge,
      kill,
      fortified: first.fortified,
      asleep: d.asleep,
      canCounter,
      counter: back?.dmg ?? 0,
      counterEdge: back?.edge ?? 0,
      dies: !!back && back.dmg >= a.hp,
    };
  } finally {
    a.x = ox;
    a.y = oy;
  }
}

// ── 범위 ─────────────────────────────────────────────

export function moveRange(b: Battle, u: Unit): Reach {
  return reach(b, u, u.mov);
}

/** (x, y)에서 칠 수 있는 상대 */
export function targetsFrom(b: Battle, u: Unit, x: number, y: number): Unit[] {
  const [rmin, rmax] = rangeOf(b, u);
  return b.units.filter((o) => {
    if (!o.alive || o.side === u.side) return false;
    const d = dist(x, y, o.x, o.y);
    return d >= rmin && d <= rmax;
  });
}

/** 포차는 움직인 차례에 쏘지 못한다. */
export function canAttack(u: Unit): boolean {
  return !u.done && !(u.cls === 'siege' && u.moved);
}

/** 이 부대가 다음 차례에 때릴 수 있는 모든 칸(위험 범위) */
export function threatTiles(b: Battle, u: Unit): number[] {
  if (u.asleep) return [];
  const [rmin, rmax] = rangeOf(b, u);
  const r = moveRange(b, u);
  const out = new Set<number>();
  const taken = new Set<number>();
  for (const o of b.units) if (o.alive && o !== u) taken.add(idx(b, o.x, o.y));
  const still = u.ai === 'guard';
  for (let i = 0; i < r.cost.length; i++) {
    if (r.cost[i] === Infinity || taken.has(i)) continue;
    const sx = i % b.w;
    const sy = Math.floor(i / b.w);
    if (still && (sx !== u.x || sy !== u.y)) continue;
    if (u.cls === 'siege' && (sx !== u.x || sy !== u.y)) continue;
    for (let dy = -rmax; dy <= rmax; dy++) {
      for (let dx = -rmax; dx <= rmax; dx++) {
        const d = Math.abs(dx) + Math.abs(dy);
        if (d < rmin || d > rmax || !inside(b, sx + dx, sy + dy)) continue;
        out.add(idx(b, sx + dx, sy + dy));
      }
    }
  }
  return [...out];
}

// ── 대본 ─────────────────────────────────────────────

function sameTrigger(a: Trigger, t: Trigger): boolean {
  if (a.at !== t.at) return false;
  if (a.at === 'turn' && t.at === 'turn') return a.turn === t.turn;
  if (a.at === 'death' && t.at === 'death') return a.tag === t.tag;
  return true;
}

/** 빈 칸을 찾는다. 자리가 찼으면 가까운 칸으로 밀려난다. */
function freeTile(b: Battle, u: Unit, x: number, y: number): [number, number] | null {
  const seen = new Set<number>([idx(b, x, y)]);
  const queue: [number, number][] = [[x, y]];
  while (queue.length) {
    const [cx, cy] = queue.shift()!;
    if (stepCost(b, u, idx(b, cx, cy)) < BLOCK && !unitAt(b, cx, cy)) return [cx, cy];
    for (const [dx, dy] of DIRS) {
      const nx = cx + dx;
      const ny = cy + dy;
      if (!inside(b, nx, ny) || seen.has(idx(b, nx, ny))) continue;
      seen.add(idx(b, nx, ny));
      queue.push([nx, ny]);
    }
  }
  return null;
}

function spawn(b: Battle, list: Placement[], side: Side, ev: Ev[]): void {
  for (const p of list) {
    const u = makeUnit(b, p, side);
    const spot = freeTile(b, u, p.x, p.y);
    if (!spot) continue;
    [u.x, u.y] = spot;
    b.units.push(u);
    ev.push({ t: 'spawn', uid: u.uid });
  }
}

function wound(b: Battle, u: Unit, dmg: number, cause: 'flood' | 'cold' | 'collapse', ev: Ev[], lethal = true): void {
  const dealt = lethal ? Math.min(dmg, u.hp) : Math.min(dmg, u.hp - 1);
  if (dealt <= 0) return;
  u.hp -= dealt;
  const kill = u.hp <= 0;
  ev.push({ t: 'hurt', uid: u.uid, dmg: dealt, kill, cause });
  if (kill) fall(b, u, ev);
}

function run(b: Battle, steps: Step[], ev: Ev[]): void {
  for (const s of steps) {
    if ('say' in s) {
      const kind = s.who === 'narrator' ? null : unitKind(s.who);
      ev.push({
        t: 'say', who: s.who, name: kind?.name ?? '', sprite: kind?.sprite ?? '', faction: kind?.faction ?? null, text: s.say,
      });
    } else if ('banner' in s) {
      ev.push({ t: 'banner', text: s.banner, sub: s.sub ?? '', tone: s.tone ?? 'info' });
    } else if ('spawn' in s) {
      spawn(b, s.spawn, s.side, ev);
    } else if ('tiles' in s) {
      for (const c of s.tiles) b.tiles[idx(b, c.x, c.y)] = c.to;
      ev.push({ t: 'tiles' });
    } else if ('hurt' in s) {
      for (const [x, y] of s.hurt) {
        const u = unitAt(b, x, y);
        if (u) wound(b, u, s.amount, 'collapse', ev);
      }
    } else if ('weather' in s) {
      b.weather = s.weather;
      ev.push({ t: 'weather', kind: s.weather });
    } else if ('wake' in s) {
      wake(b, b.units.filter((u) => u.alive && u.asleep), ev);
    } else if ('ai' in s) {
      for (const u of b.units) if (u.tag === s.tag) u.ai = s.ai;
    } else {
      b.objective = s.objective;
      b.goalText = s.text;
      b.held = 0;
      ev.push({ t: 'objective' });
    }
  }
}

function fire(b: Battle, t: Trigger, ev: Ev[]): void {
  b.def.script.forEach((event, i) => {
    if (b.fired[i] || !sameTrigger(event.when, t)) return;
    b.fired[i] = true;
    run(b, event.steps, ev);
  });
}

/** 앞으로 적 증원이 남아 있는가. 남아 있으면 전멸 판정을 미룬다. */
function reinforcements(b: Battle): boolean {
  return b.def.script.some((event, i) => !b.fired[i] && event.when.at === 'turn'
    && event.steps.some((s) => 'spawn' in s && s.side === 'enemy'));
}

function wake(b: Battle, list: Unit[], ev: Ev[]): void {
  if (!list.length) return;
  for (const u of list) u.asleep = false;
  ev.push({ t: 'wake', uids: list.map((u) => u.uid) });
  fire(b, { at: 'wake' }, ev);
}

// ── 판정 ─────────────────────────────────────────────

function end(b: Battle, result: 'win' | 'lose', reason: string, ev: Ev[]): void {
  if (b.result) return;
  b.result = result;
  b.reason = reason;
  ev.push({ t: 'end', result, reason });
}

function fall(b: Battle, u: Unit, ev: Ev[]): void {
  u.alive = false;
  u.hp = 0;
  if (u.side === 'enemy') b.kills++;
  else b.losses++;
  if (u.tag) fire(b, { at: 'death', tag: u.tag }, ev);
}

/** 목표 칸을 아군이 모두 차지했는가 */
export function seized(b: Battle): boolean {
  return b.seize.length > 0 && b.seize.every((i) => b.units.some((u) => u.alive && u.side === 'ally' && idx(b, u.x, u.y) === i));
}

function check(b: Battle, ev: Ev[]): void {
  if (b.result) return;
  const allies = living(b, 'ally');
  const enemies = living(b, 'enemy');
  const fallen = b.units.find((u) => u.vital && u.side === 'ally' && !u.alive);
  if (fallen) return end(b, 'lose', `${fallen.name}이(가) 쓰러졌다`, ev);
  if (!allies.length) return end(b, 'lose', '아군이 모두 쓰러졌다', ev);
  if (b.base.some((i) => enemies.some((u) => idx(b, u.x, u.y) === i))) return end(b, 'lose', '적이 본진에 들어왔다', ev);
  const more = reinforcements(b);
  const o = b.objective;
  switch (o.kind) {
    case 'rout':
      if (!enemies.length && !more) end(b, 'win', '적을 모두 물리쳤다', ev);
      break;
    case 'boss':
      if (!b.units.some((u) => u.tag === o.tag && u.alive)) end(b, 'win', '적장을 물리쳤다', ev);
      break;
    case 'kills':
      if (b.kills >= o.need) end(b, 'win', `적 ${b.kills}부대를 물리쳤다`, ev);
      else if (b.escaped > o.maxEscape) end(b, 'lose', '적이 너무 많이 달아났다', ev);
      else if (!more && b.kills + enemies.length < o.need) end(b, 'lose', '남은 적으로는 목표를 채울 수 없다', ev);
      break;
    case 'survive':
      if (!enemies.length && !more) end(b, 'win', '적을 모두 물리쳤다', ev);
      break;
    case 'lure': {
      const lead = allies.find((u) => u.vital);
      if (lead && b.lure >= o.count && b.exits.includes(idx(b, lead.x, lead.y))) end(b, 'win', '적을 깊이 끌어들였다', ev);
      break;
    }
    case 'seize':
      break;
  }
}

// ── 싸움 ─────────────────────────────────────────────

function hit(b: Battle, a: Unit, d: Unit, dmg: number, edge: 1 | 0 | -1, counter: boolean, skill: string | null, ev: Ev[]): void {
  const dealt = Math.min(dmg, d.hp);
  d.hp -= dealt;
  const kill = d.hp <= 0;
  ev.push({ t: 'attack', uid: a.uid, target: d.uid, dmg: dealt, edge, kill, counter, skill });
  if (kill) fall(b, d, ev);
}

/** 한 번의 교전: 치고, 살아남은 쪽이 닿으면 되받는다. */
function fight(b: Battle, a: Unit, d: Unit, ev: Ev[], opt: { mult?: number; noCounter?: boolean; skill?: string } = {}): void {
  const f = forecast(b, a, a.x, a.y, d, opt);
  const slept = d.asleep;
  hit(b, a, d, f.dmg, f.edge, false, opt.skill ?? null, ev);
  if (f.canCounter && d.alive) hit(b, d, a, f.counter, f.counterEdge, true, null, ev);
  // 잠든 적을 한 번에 쓰러뜨리지 못하면 소란이 난다. 두 칸 안의 적이 모두 깬다.
  if (slept && d.alive) wake(b, b.units.filter((u) => u.alive && u.asleep && dist(u.x, u.y, d.x, d.y) <= 2), ev);
  if (b.objective.kind === 'lure' && b.lure < b.objective.count) {
    b.lure++;
    if (b.lure >= b.objective.count) fire(b, { at: 'lure' }, ev);
  }
  if (!d.alive && a.alive && a.passive?.kind === 'pursuit' && !a.pursued) {
    a.pursued = true;
    a.moved = false;
    a.done = false;
    ev.push({ t: 'again', uid: a.uid, text: a.passive.name });
  }
}

/** 달아나는 적이 탈출 칸에 닿으면 전장을 벗어난다. */
function slip(b: Battle, u: Unit, ev: Ev[]): boolean {
  if (u.side !== 'enemy' || u.ai !== 'flee' || !b.exits.includes(idx(b, u.x, u.y))) return false;
  u.alive = false;
  u.escaped = true;
  b.escaped++;
  ev.push({ t: 'escape', uid: u.uid });
  return true;
}

// ── 행동 ─────────────────────────────────────────────

export function move(b: Battle, u: Unit, x: number, y: number): Ev[] {
  if (b.result || u.done || u.moved || !u.alive) return [];
  if (u.x === x && u.y === y) return [];
  const r = moveRange(b, u);
  const to = idx(b, x, y);
  if (r.cost[to] === Infinity || unitAt(b, x, y)) return [];
  const path = pathTo(r, to);
  u.x = x;
  u.y = y;
  u.moved = true;
  return [{ t: 'move', uid: u.uid, path }];
}

/** 행동하기 전이라면 옮긴 자리를 물린다. */
export function undoMove(u: Unit, x: number, y: number): void {
  if (u.done || !u.moved) return;
  u.x = x;
  u.y = y;
  u.moved = false;
}

export function wait(b: Battle, u: Unit): Ev[] {
  if (b.result || u.done || !u.alive) return [];
  const ev: Ev[] = [];
  u.done = true;
  if (!slip(b, u, ev)) check(b, ev);
  return ev;
}

export function attack(b: Battle, a: Unit, d: Unit): Ev[] {
  if (b.result || !canAttack(a) || !a.alive || !d.alive || a.side === d.side) return [];
  if (!targetsFrom(b, a, a.x, a.y).includes(d)) return [];
  const ev: Ev[] = [];
  a.done = true;
  fight(b, a, d, ev);
  check(b, ev);
  return ev;
}

/** 지금 자리에서 계책을 쓸 수 있는 대상. 대상을 고르지 않는 계책은 효과를 받는 부대를 돌려준다. */
export function skillTargets(b: Battle, u: Unit): Unit[] {
  const s = u.skill;
  if (!s || u.cd > 0 || u.done || !u.alive) return [];
  const near = (o: Unit) => dist(u.x, u.y, o.x, o.y);
  switch (s.kind) {
    case 'whirl':
      return b.units.filter((o) => o.alive && o.side !== u.side && near(o) === 1);
    case 'strike':
      if (u.cls === 'siege' && u.moved) return [];
      return b.units.filter((o) => o.alive && o.side !== u.side && near(o) >= s.rmin && near(o) <= s.rmax);
    case 'taunt':
      return b.units.filter((o) => o.alive && o.side !== u.side && near(o) <= s.range);
    case 'rally':
      return b.units.filter((o) => o.alive && o.side === u.side && near(o) <= s.radius);
    case 'command':
      return b.units.filter((o) => o.alive && o.side === u.side && o !== u && o.done && near(o) <= s.range);
  }
}

/** 대상을 하나 골라야 하는 계책인가 */
export function needsTarget(u: Unit): boolean {
  return !!u.skill && (u.skill.kind === 'strike' || u.skill.kind === 'taunt' || u.skill.kind === 'command');
}

export function useSkill(b: Battle, u: Unit, target: Unit | null): Ev[] {
  const s = u.skill;
  if (b.result || !s) return [];
  const valid = skillTargets(b, u);
  if (!valid.length) return [];
  if (needsTarget(u) && (!target || !valid.includes(target))) return [];
  const ev: Ev[] = [{ t: 'skill', uid: u.uid, name: s.name }];
  u.cd = s.cd;
  switch (s.kind) {
    case 'whirl':
      u.done = true;
      for (const o of valid) if (u.alive) fight(b, u, o, ev, { mult: s.mult, noCounter: true, skill: s.name });
      break;
    case 'strike':
      u.done = true;
      fight(b, u, target!, ev, { mult: s.mult, noCounter: true, skill: s.name });
      break;
    case 'taunt':
      target!.buffs.push({ name: s.name, atk: -s.atk, def: -s.def, turns: s.turns });
      ev.push({ t: 'buff', uid: target!.uid, text: `공격 -${s.atk} 방어 -${s.def}`, good: false });
      break;
    case 'rally':
      u.done = true;
      for (const o of valid) {
        const amount = Math.min(s.heal, o.maxHp - o.hp);
        if (amount > 0) {
          o.hp += amount;
          ev.push({ t: 'heal', uid: o.uid, amount });
        }
        o.buffs.push({ name: s.name, atk: s.atk, def: 0, turns: s.turns });
        ev.push({ t: 'buff', uid: o.uid, text: `공격 +${s.atk}`, good: true });
      }
      break;
    case 'command':
      u.done = true;
      target!.done = false;
      target!.moved = false;
      ev.push({ t: 'again', uid: target!.uid, text: s.name });
      break;
  }
  check(b, ev);
  return ev;
}

export function stratagemReady(b: Battle): boolean {
  const s = b.def.stratagem;
  return !!s && !b.stratagemUsed && !b.result && b.phase === 'ally' && b.turn >= s.from;
}

/** 전장마다 한 번 쓰는 큰 계책. 부대의 행동을 쓰지 않는다. */
export function useStratagem(b: Battle): Ev[] {
  const s = b.def.stratagem;
  if (!s || !stratagemReady(b)) return [];
  const ev: Ev[] = [{ t: 'banner', text: s.name, sub: '', tone: 'good' }];
  b.stratagemUsed = true;
  if (s.kind === 'flood') {
    b.flood = s.turns;
    ev.push({ t: 'flood', on: true });
    // 물은 편을 가리지 않는다.
    for (const u of [...b.units]) {
      if (!u.alive) continue;
      const t = terrainAt(b, idx(b, u.x, u.y));
      if (t === 'ford') wound(b, u, s.ford, 'flood', ev);
      else if (t === 'low') wound(b, u, s.low, 'flood', ev);
    }
  } else {
    spawn(b, s.units, 'ally', ev);
  }
  fire(b, { at: 'stratagem' }, ev);
  check(b, ev);
  return ev;
}

// ── 차례 ─────────────────────────────────────────────

function tickBuffs(b: Battle, side: Side): void {
  for (const u of b.units) {
    if (u.side !== side || !u.buffs.length) continue;
    for (const f of u.buffs) f.turns--;
    u.buffs = u.buffs.filter((f) => f.turns > 0);
  }
}

function startPhase(b: Battle, side: Side, ev: Ev[]): void {
  b.phase = side;
  ev.push({ t: 'phase', side, turn: b.turn });
  if (side === 'ally') {
    if (b.flood > 0 && --b.flood === 0) ev.push({ t: 'flood', on: false });
    fire(b, { at: 'turn', turn: b.turn }, ev);
    const o = b.objective;
    if (o.kind === 'survive' && b.turn > o.turns) return end(b, 'win', `${o.turns}차례를 버텨 냈다`, ev);
    if (b.def.turnLimit && b.turn > b.def.turnLimit) return end(b, 'lose', '때를 놓쳤다', ev);
  }
  for (const u of b.units) {
    if (!u.alive || u.side !== side) continue;
    u.moved = false;
    u.done = false;
    u.pursued = false;
    if (u.cd > 0) u.cd--;
    const heal = Math.min(TERRAIN[terrainAt(b, idx(b, u.x, u.y))].heal, u.maxHp - u.hp);
    if (heal > 0) {
      u.hp += heal;
      ev.push({ t: 'heal', uid: u.uid, amount: heal });
    }
    // 혹한은 포위한 쪽을 깎는다. 추위만으로는 쓰러지지 않는다.
    if (side === 'enemy' && b.weather === 'blizzard') wound(b, u, COLD, 'cold', ev, false);
  }
  check(b, ev);
}

export function begin(b: Battle): Ev[] {
  const ev: Ev[] = [];
  fire(b, { at: 'start' }, ev);
  startPhase(b, 'ally', ev);
  return ev;
}

/** 아군의 차례를 넘긴다. 이어서 `enemyStep`을 null이 나올 때까지 부른 뒤 `endEnemyPhase`를 부른다. */
export function endAllyPhase(b: Battle): Ev[] {
  if (b.result || b.phase !== 'ally') return [];
  const ev: Ev[] = [];
  tickBuffs(b, 'ally');
  startPhase(b, 'enemy', ev);
  // 가까운 적부터 움직여야 뒤따르는 부대의 길이 막히지 않는다.
  const allies = living(b, 'ally');
  const near = (u: Unit) => Math.min(...allies.map((a) => dist(u.x, u.y, a.x, a.y)), 99);
  b.order = living(b, 'enemy').sort((p, q) => near(p) - near(q) || p.uid - q.uid).map((u) => u.uid);
  return ev;
}

export function endEnemyPhase(b: Battle): Ev[] {
  if (b.result || b.phase !== 'enemy') return [];
  const ev: Ev[] = [];
  tickBuffs(b, 'enemy');
  const o = b.objective;
  if (o.kind === 'seize') {
    if (seized(b)) {
      b.held++;
      if (b.held === 1) fire(b, { at: 'seized' }, ev);
      if (b.held >= o.hold) {
        end(b, 'win', '목표를 지켜 냈다', ev);
        return ev;
      }
    } else {
      b.held = 0;
    }
  }
  b.turn++;
  startPhase(b, 'ally', ev);
  return ev;
}

// ── AI가 쓰는 뒷문 ─────────────────────────────────────

/** 길을 따라 옮기고 사건을 남긴다. 범위 검사는 부르는 쪽이 한다. */
export function relocate(b: Battle, u: Unit, r: Reach, to: number, ev: Ev[]): void {
  if (idx(b, u.x, u.y) === to) return;
  const path = pathTo(r, to);
  u.x = to % b.w;
  u.y = Math.floor(to / b.w);
  u.moved = true;
  ev.push({ t: 'move', uid: u.uid, path });
}

export const internals = { fight, check, slip };
