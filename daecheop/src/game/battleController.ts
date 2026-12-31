import { play as sfx } from '../core/sound';
import { starsFor } from '../data/campaign';
import type { FactionId, SkillDef } from '../data/types';
import { TERRAIN } from '../data/terrain';
import { enemyStep } from '../engine/ai';
import {
  attack, begin, canAttack, createBattle, endAllyPhase, endEnemyPhase, forecast, living, move, moveRange, needsTarget,
  rangeOf, skillTargets, stratagemReady, targetsFrom, threatTiles, undoMove, unitOf, useSkill, useStratagem, wait,
  type Forecast,
} from '../engine/battle';
import { dist, idx, stops, terrainAt, unitAt } from '../engine/path';
import type { Battle, Ev, Unit } from '../engine/types';
import type { BattleDef } from '../data/types';
import type { MapRenderer } from '../render/mapRenderer';

/*
 * 전투와 화면을 잇는 하나뿐인 자리.
 * 손가락이 한 일을 엔진의 행동으로 바꾸고, 엔진이 남긴 사건을 차례대로 재생한다.
 * 엔진의 계산은 언제나 재생보다 먼저 끝나 있다. 화면은 그 결과를 따라갈 뿐이다.
 */

export type Mode = 'idle' | 'selected' | 'menu' | 'target' | 'skill';

export interface DialogView {
  narrator: boolean;
  name: string;
  sprite: string;
  faction: FactionId | null;
  text: string;
}

export interface BannerView {
  key: number;
  text: string;
  sub: string;
  tone: 'info' | 'good' | 'bad' | 'ally' | 'enemy' | 'skill';
}

export interface ResultView {
  result: 'win' | 'lose';
  reason: string;
  stars: 0 | 1 | 2 | 3;
  turns: number;
  losses: number;
  kills: number;
}

export interface ForecastView {
  a: Unit;
  d: Unit;
  f: Forecast;
  skill: SkillDef | null;
}

export interface ControllerOptions {
  fast: () => boolean;
  autoEnd: () => boolean;
  onEnd: (view: ResultView) => void;
}

const EDGE_COLOR = { 1: '#ffd866', 0: '#ffffff', [-1]: '#b9b4c4' } as const;

export class BattleController {
  readonly b: Battle;
  version = 0;
  mode: Mode = 'idle';
  busy = true;
  started = false;
  /** 지금 움직이는 아군 */
  selected: Unit | null = null;
  /** 살펴보는 부대(적이거나 행동을 마친 아군) */
  inspected: Unit | null = null;
  /** 살펴보는 빈 칸 */
  tile: number | null = null;
  target: Unit | null = null;
  dialog: DialogView | null = null;
  banner: BannerView | null = null;
  result: ResultView | null = null;
  danger = false;
  confirmEnd = false;
  /** 방금 벌어진 일 한 줄 */
  log = '';
  goalFlash = 0;

  private r: MapRenderer | null = null;
  private listeners = new Set<() => void>();
  private origin: [number, number] | null = null;
  private moveSet = new Set<number>();
  /** 고른 부대가 이번 차례에 칠 수 있는 적 → 치러 갈 자리 */
  private approachable = new Map<number, number>();
  private targetSet = new Set<number>();
  private skillSet = new Set<number>();
  private waiting: (() => void) | null = null;
  private timer = 0;
  private hurry = false;
  private dead = false;
  private bannerKey = 0;

  constructor(def: BattleDef, private opt: ControllerOptions) {
    this.b = createBattle(def);
  }

  // ── 구독 ───────────────────────────────────────────

  subscribe = (fn: () => void): (() => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  snapshot = (): number => this.version;

  private notify(): void {
    this.version++;
    for (const fn of this.listeners) fn();
  }

  attach(r: MapRenderer): void {
    this.r = r;
    this.paint();
  }

  detach(): void {
    this.r = null;
  }

  destroy(): void {
    this.dead = true;
    clearTimeout(this.timer);
    this.waiting?.();
    this.listeners.clear();
  }

  /** 전투를 연다. 화면이 붙은 뒤에 한 번 부른다. */
  start(): void {
    if (this.started) return;
    this.started = true;
    void this.run(begin(this.b));
  }

  // ── 화면이 읽는 값 ────────────────────────────────────

  /** 정보 칸에 띄울 부대 */
  get focus(): Unit | null {
    return this.inspected ?? this.selected;
  }

  get idleCount(): number {
    return living(this.b, 'ally').filter((u) => !u.done).length;
  }

  get canUndo(): boolean {
    return this.mode === 'menu' && !!this.selected && !!this.origin;
  }

  /** 지금 선 자리에서 칠 상대가 있는가 */
  get canStrike(): boolean {
    const u = this.selected;
    if (!u) return false;
    if (this.mode === 'menu') return this.targetSet.size > 0;
    return this.mode === 'selected' && canAttack(u) && targetsFrom(this.b, u, u.x, u.y).length > 0;
  }

  get skillReady(): boolean {
    const u = this.selected;
    return !!u && (this.mode === 'menu' || this.mode === 'selected') && skillTargets(this.b, u).length > 0;
  }

  get stratagemReady(): boolean {
    return !this.busy && stratagemReady(this.b);
  }

  get forecastView(): ForecastView | null {
    const a = this.selected;
    const d = this.target;
    if (!a || !d) return null;
    if (this.mode === 'target') return { a, d, f: forecast(this.b, a, a.x, a.y, d), skill: null };
    if (this.mode === 'skill' && a.skill?.kind === 'strike') {
      return { a, d, f: forecast(this.b, a, a.x, a.y, d, { mult: a.skill.mult, noCounter: true }), skill: a.skill };
    }
    return null;
  }

  /** 대상을 고르지 않는 계책이 미칠 부대들 */
  get skillAffects(): Unit[] {
    const u = this.selected;
    if (!u || this.mode !== 'skill') return [];
    return skillTargets(this.b, u);
  }

  /** 휩쓸기 계책의 예측: 상대마다 입힐 피해 */
  get whirlView(): { d: Unit; f: Forecast }[] {
    const u = this.selected;
    if (!u || this.mode !== 'skill' || u.skill?.kind !== 'whirl') return [];
    const mult = u.skill.mult;
    return skillTargets(this.b, u).map((d) => ({ d, f: forecast(this.b, u, u.x, u.y, d, { mult, noCounter: true }) }));
  }

  /** 목표가 얼마나 찼는지 한 줄 */
  get progress(): string {
    const b = this.b;
    const o = b.objective;
    switch (o.kind) {
      case 'kills':
        return `격파 ${Math.min(b.kills, o.need)}/${o.need}${o.maxEscape < 99 ? ` · 놓침 ${b.escaped}/${o.maxEscape}` : ''}`;
      case 'survive':
        return `${Math.min(b.turn, o.turns)}/${o.turns}차례`;
      case 'lure':
        return b.lure >= o.count ? '남쪽 끝으로 물러난다' : `교전 ${b.lure}/${o.count}`;
      case 'seize':
        return `지킴 ${b.held}/${o.hold}`;
      case 'rout':
        return `남은 적 ${living(b, 'enemy').length}`;
      case 'boss':
        return '';
    }
  }

  // ── 표시 ───────────────────────────────────────────

  private paint(): void {
    const r = this.r;
    if (!r) return;
    const b = this.b;
    const m = r.marks;
    m.move = new Set();
    m.reach = new Set();
    m.targets = new Set();
    m.skill = new Set();
    m.selected = this.selected?.uid ?? null;
    m.focus = this.target?.uid ?? (this.inspected && this.inspected !== this.selected ? this.inspected.uid : null);
    m.cursor = this.tile;
    m.danger = new Set();
    if (this.danger && !this.busy) {
      for (const u of living(b, 'enemy')) for (const t of threatTiles(b, u)) m.danger.add(t);
    }
    const s = this.selected;
    if (this.mode === 'selected' && s) {
      m.move = new Set(this.moveSet);
      const [rmin, rmax] = rangeOf(b, s);
      const from = s.cls === 'siege' ? [idx(b, s.x, s.y)] : [...this.moveSet];
      for (const t of from) {
        const sx = t % b.w;
        const sy = Math.floor(t / b.w);
        for (let dy = -rmax; dy <= rmax; dy++) {
          for (let dx = -rmax; dx <= rmax; dx++) {
            const d = Math.abs(dx) + Math.abs(dy);
            const x = sx + dx;
            const y = sy + dy;
            if (d < rmin || d > rmax || x < 0 || y < 0 || x >= b.w || y >= b.h) continue;
            const i = idx(b, x, y);
            if (!this.moveSet.has(i)) m.reach.add(i);
          }
        }
      }
      // 제 편이 선 칸은 칠 자리가 아니다.
      for (const u of living(b, 'ally')) m.reach.delete(idx(b, u.x, u.y));
    } else if ((this.mode === 'menu' || this.mode === 'target') && s) {
      for (const uid of this.targetSet) {
        const u = unitOf(b, uid);
        if (u) m.targets.add(idx(b, u.x, u.y));
      }
    } else if (this.mode === 'skill' && s) {
      for (const uid of this.skillSet) {
        const u = unitOf(b, uid);
        if (u) m.skill.add(idx(b, u.x, u.y));
      }
    } else if (this.mode === 'idle' && this.inspected && this.inspected.side === 'enemy' && !this.busy) {
      m.reach = new Set(threatTiles(b, this.inspected));
    }
  }

  private update(): void {
    this.paint();
    this.notify();
  }

  private clear(): void {
    this.mode = 'idle';
    this.selected = null;
    this.inspected = null;
    this.target = null;
    this.tile = null;
    this.origin = null;
    this.confirmEnd = false;
    this.moveSet.clear();
    this.approachable.clear();
    this.targetSet.clear();
    this.skillSet.clear();
  }

  // ── 손가락 ─────────────────────────────────────────

  /** 말풍선과 알림을 넘긴다. */
  advance(): void {
    if (!this.waiting) return;
    sfx('page');
    const go = this.waiting;
    this.waiting = null;
    clearTimeout(this.timer);
    go();
  }

  tap(tile: number): void {
    if (this.dead || this.result) return;
    if (this.dialog) return this.advance();
    if (this.busy) {
      // 재생 중에 누르면 서둘러 넘긴다.
      this.hurry = true;
      if (this.banner) this.advance();
      return;
    }
    const b = this.b;
    const u = unitAt(b, tile % b.w, Math.floor(tile / b.w));
    this.confirmEnd = false;
    const s = this.selected;
    switch (this.mode) {
      case 'idle':
        this.pick(u, tile);
        break;
      case 'selected':
        if (!s) break;
        if (u === s) this.openMenu();
        else if (u && u.side === 'enemy' && this.approachable.has(u.uid)) void this.approach(u);
        else if (!u && this.moveSet.has(tile)) void this.moveTo(tile);
        else {
          const same = u === null && this.tile === tile;
          this.clear();
          if (!same) this.pick(u, tile);
          else this.update();
        }
        break;
      case 'menu':
        if (!s) break;
        if (u && this.targetSet.has(u.uid)) this.aim(u);
        else if (u !== s) this.cancel();
        break;
      case 'target':
        if (u && u === this.target) void this.confirm();
        else if (u && this.targetSet.has(u.uid)) this.aim(u);
        else this.cancel();
        break;
      case 'skill':
        if (!s) break;
        if (u && this.skillSet.has(u.uid) && needsTarget(s)) {
          if (u === this.target) void this.confirm();
          else {
            sfx('tap');
            this.target = u;
            this.update();
          }
        } else if (u !== s) this.cancel();
        break;
    }
  }

  private pick(u: Unit | null, tile: number): void {
    if (u && u.side === 'ally' && !u.done && this.b.phase === 'ally') {
      sfx('select');
      this.select(u);
      return;
    }
    this.clear();
    if (u) {
      sfx('tap');
      this.inspected = u;
    } else {
      this.tile = tile;
    }
    this.update();
  }

  private select(u: Unit): void {
    const b = this.b;
    this.clear();
    this.selected = u;
    this.origin = [u.x, u.y];
    if (u.moved) {
      // 이미 자리를 옮긴 부대는 행동만 남았다.
      this.origin = null;
      this.openMenu();
      return;
    }
    this.mode = 'selected';
    const r = moveRange(b, u);
    const spots = stops(b, u, r);
    this.moveSet = new Set(spots);
    // 이번 차례에 칠 수 있는 적과, 치러 갈 가장 좋은 자리를 미리 찾아 둔다.
    if (canAttack(u)) {
      const here = idx(b, u.x, u.y);
      const from = u.cls === 'siege' ? [here] : spots;
      const [rmin, rmax] = rangeOf(b, u);
      for (const d of living(b, 'enemy')) {
        let best = -1;
        let bestScore = -Infinity;
        for (const t of from) {
          const x = t % b.w;
          const y = Math.floor(t / b.w);
          const gap = dist(x, y, d.x, d.y);
          if (gap < rmin || gap > rmax) continue;
          const f = forecast(b, u, x, y, d);
          const score = -f.counter * 10 + TERRAIN[terrainAt(b, t)].def * 3 - (r.cost[t] ?? 0) + (t === here ? 0.5 : 0);
          if (score > bestScore) {
            bestScore = score;
            best = t;
          }
        }
        if (best >= 0) this.approachable.set(d.uid, best);
      }
    }
    this.update();
  }

  private openMenu(): void {
    const b = this.b;
    const s = this.selected;
    if (!s) return;
    this.mode = 'menu';
    this.target = null;
    this.moveSet.clear();
    this.skillSet.clear();
    this.targetSet = new Set(canAttack(s) ? targetsFrom(b, s, s.x, s.y).map((u) => u.uid) : []);
    this.update();
  }

  private async moveTo(tile: number): Promise<void> {
    const s = this.selected;
    if (!s) return;
    const ev = move(this.b, s, tile % this.b.w, Math.floor(tile / this.b.w));
    if (!ev.length) return;
    this.busy = true;
    this.update();
    await this.playAll(ev);
    if (this.dead) return;
    this.busy = false;
    this.hurry = false;
    this.openMenu();
  }

  /** 적을 바로 눌렀을 때: 가장 덜 맞는 자리로 옮겨 가 예측을 띄운다. */
  private async approach(d: Unit): Promise<void> {
    const s = this.selected;
    const b = this.b;
    const tile = this.approachable.get(d.uid);
    if (!s || tile === undefined) return;
    if (tile !== idx(b, s.x, s.y)) {
      const ev = move(b, s, tile % b.w, Math.floor(tile / b.w));
      this.busy = true;
      this.update();
      await this.playAll(ev);
      if (this.dead) return;
      this.busy = false;
      this.hurry = false;
    }
    this.openMenu();
    if (this.targetSet.has(d.uid)) this.aim(d);
  }

  private aim(d: Unit): void {
    sfx('tap');
    this.mode = 'target';
    this.target = d;
    this.update();
  }

  // ── 버튼 ───────────────────────────────────────────

  actAttack(): void {
    if (this.busy) return;
    if (this.mode === 'selected') this.openMenu();
    if (this.mode !== 'menu' || !this.targetSet.size) return;
    const only = this.targetSet.size === 1 ? unitOf(this.b, [...this.targetSet][0]!) : null;
    if (only) return this.aim(only);
    sfx('tap');
    this.mode = 'target';
    this.target = null;
    this.update();
  }

  actSkill(): void {
    const s = this.selected;
    if (this.busy || !s) return;
    if (this.mode === 'selected') this.openMenu();
    if (this.mode !== 'menu') return;
    const list = skillTargets(this.b, s);
    if (!list.length) return sfx('deny');
    sfx('tap');
    this.mode = 'skill';
    this.skillSet = new Set(list.map((u) => u.uid));
    this.target = needsTarget(s) && list.length === 1 ? list[0]! : null;
    this.update();
  }

  actWait(): void {
    const s = this.selected;
    if (this.busy || !s || (this.mode !== 'menu' && this.mode !== 'selected')) return;
    sfx('tap');
    void this.run(wait(this.b, s));
  }

  /** 예측을 보고 확정한다. */
  async confirm(): Promise<void> {
    const s = this.selected;
    if (this.busy || !s) return;
    if (this.mode === 'target' && this.target) {
      await this.run(attack(this.b, s, this.target));
    } else if (this.mode === 'skill') {
      if (needsTarget(s) && !this.target) return;
      const kind = s.skill?.kind;
      const ev = useSkill(this.b, s, this.target);
      // 기를 꺾는 계책은 행동을 쓰지 않는다. 다만 쓴 뒤에는 자리를 물릴 수 없다.
      if (kind === 'taunt' && ev.length) this.origin = null;
      await this.run(ev, kind === 'taunt');
    }
  }

  /** 한 단계 물린다. */
  cancel(): void {
    if (this.busy) return;
    const s = this.selected;
    sfx('tap');
    this.confirmEnd = false;
    if (this.mode === 'target' || this.mode === 'skill') {
      this.openMenu();
    } else if (this.mode === 'menu' && s) {
      if (this.origin) {
        const [x, y] = this.origin;
        undoMove(s, x, y);
        this.r?.place(s);
        this.select(s);
      } else {
        this.clear();
        this.update();
      }
    } else {
      this.clear();
      this.update();
    }
  }

  toggleDanger(on: boolean): void {
    this.danger = on;
    this.update();
  }

  /** 아직 움직이지 않은 다음 부대를 고른다. */
  next(): void {
    if (this.busy || this.b.phase !== 'ally') return;
    const list = living(this.b, 'ally').filter((u) => !u.done);
    if (!list.length) return;
    const at = this.selected ? list.indexOf(this.selected) : -1;
    if (this.mode === 'menu' && this.origin && this.selected) {
      const [x, y] = this.origin;
      undoMove(this.selected, x, y);
      this.r?.place(this.selected);
    }
    const u = list[(at + 1) % list.length]!;
    sfx('select');
    this.select(u);
    this.r?.reveal(idx(this.b, u.x, u.y));
  }

  endTurn(): void {
    if (this.busy || this.result || this.b.phase !== 'ally') return;
    if (this.idleCount > 0 && !this.confirmEnd) {
      sfx('tap');
      if (this.mode === 'menu' && this.origin && this.selected) {
        const [x, y] = this.origin;
        undoMove(this.selected, x, y);
        this.r?.place(this.selected);
      }
      this.clear();
      this.confirmEnd = true;
      this.update();
      return;
    }
    void this.enemyTurn();
  }

  fireStratagem(): void {
    if (!this.stratagemReady) return;
    if (this.mode === 'menu' && this.origin && this.selected) {
      const [x, y] = this.origin;
      undoMove(this.selected, x, y);
      this.r?.place(this.selected);
    }
    this.clear();
    void this.run(useStratagem(this.b));
  }

  // ── 재생 ───────────────────────────────────────────

  /** 사건을 재생하고, 끝나면 다음에 할 일을 고른다. */
  private async run(ev: Ev[], keepMenu = false): Promise<void> {
    const s = this.selected;
    this.busy = true;
    this.mode = 'idle';
    this.target = null;
    this.inspected = null;
    this.tile = null;
    this.moveSet.clear();
    this.targetSet.clear();
    this.skillSet.clear();
    this.update();
    await this.playAll(ev);
    if (this.dead) return;
    this.busy = false;
    this.hurry = false;
    if (this.b.result) {
      this.selected = null;
      this.update();
      return;
    }
    if (s && s.alive && !s.done && s.side === 'ally' && this.b.phase === 'ally') {
      // 추격으로 다시 움직이게 됐거나, 행동을 쓰지 않는 계책을 썼다.
      if (keepMenu || s.moved) {
        const origin = this.origin;
        this.selected = s;
        this.openMenu();
        this.origin = keepMenu ? origin : null;
        this.notify();
      } else {
        this.select(s);
      }
      return;
    }
    this.clear();
    this.update();
    if (this.b.phase === 'ally' && this.opt.autoEnd() && this.idleCount === 0 && !stratagemReady(this.b)) {
      void this.enemyTurn();
    }
  }

  private async enemyTurn(): Promise<void> {
    const b = this.b;
    this.clear();
    this.busy = true;
    this.update();
    await this.playAll(endAllyPhase(b));
    while (!this.dead && !b.result) {
      const ev = enemyStep(b);
      if (!ev) break;
      if (ev.length) await this.playAll(ev);
    }
    if (this.dead) return;
    if (!b.result) await this.playAll(endEnemyPhase(b));
    if (this.dead) return;
    this.busy = false;
    this.hurry = false;
    this.update();
  }

  private sleep(ms: number): Promise<void> {
    const scale = this.hurry ? 0.25 : this.opt.fast() ? 0.5 : 1;
    return new Promise((resolve) => {
      this.timer = window.setTimeout(resolve, ms * scale);
    });
  }

  /** 누를 때까지, 길어도 `ms`까지 기다린다. */
  private hold(ms: number): Promise<void> {
    return new Promise((resolve) => {
      const done = () => {
        this.waiting = null;
        resolve();
      };
      this.waiting = done;
      if (ms > 0) this.timer = window.setTimeout(() => this.waiting === done && done(), ms);
    });
  }

  private async playAll(list: Ev[]): Promise<void> {
    let i = 0;
    while (i < list.length && !this.dead) {
      const e = list[i]!;
      // 한꺼번에 벌어진 일은 함께 보여 준다.
      if (e.t === 'hurt' || e.t === 'heal' || e.t === 'buff' || e.t === 'spawn') {
        let j = i;
        while (j < list.length && list[j]!.t === e.t) j++;
        await this.playGroup(list.slice(i, j));
        i = j;
        continue;
      }
      await this.playOne(e);
      i++;
    }
    if (this.dead) return;
    this.r?.sync();
    this.notify();
  }

  private say(text: string): void {
    this.log = text;
  }

  private async playGroup(list: Ev[]): Promise<void> {
    const b = this.b;
    const r = this.r;
    let pause = 300;
    let fell = false;
    for (const e of list) {
      if (e.t === 'hurt') {
        const u = unitOf(b, e.uid);
        if (!u) continue;
        const color = e.cause === 'flood' ? '#8fd0ff' : e.cause === 'cold' ? '#d8ecff' : '#ffb199';
        r?.hurt(u, (r.hpOf(u) ?? 0) - e.dmg, String(e.dmg), color, e.cause === 'flood');
        if (e.kill) {
          r?.fade(u, -1, 420, e.cause === 'flood' ? 0.5 : 0);
          fell = true;
        }
        pause = 420;
      } else if (e.t === 'heal') {
        const u = unitOf(b, e.uid);
        if (!u) continue;
        const a = r?.actors.get(u.uid);
        r?.setHp(u, (r.hpOf(u) ?? 0) + e.amount);
        if (a) r?.float(a.x, a.y, `+${e.amount}`, '#7fe3a8');
      } else if (e.t === 'buff') {
        const u = unitOf(b, e.uid);
        if (!u) continue;
        r?.ring(u, e.good ? '#f3cf6d' : '#ff7a6a', 520);
        this.say(`${u.name}: ${e.text}`);
      } else if (e.t === 'spawn') {
        const u = unitOf(b, e.uid);
        if (!u) continue;
        r?.fade(u, 1, 320);
        r?.reveal(idx(b, u.x, u.y));
        pause = 380;
      }
    }
    const first = list[0]!;
    if (first.t === 'hurt') {
      sfx(fell ? 'kill' : first.cause === 'cold' ? 'weak' : 'hit');
      if (first.cause === 'cold') this.say('혹한이 포위군을 깎는다');
    } else if (first.t === 'heal') sfx('heal');
    this.notify();
    await this.sleep(pause);
  }

  private async playOne(e: Ev): Promise<void> {
    const b = this.b;
    const r = this.r;
    switch (e.t) {
      case 'phase': {
        r?.refresh(e.side);
        const limit = b.def.turnLimit;
        this.banner = {
          key: ++this.bannerKey,
          text: e.side === 'ally' ? '아군 차례' : '적군 차례',
          sub: e.side === 'ally' ? `${e.turn}차례${limit ? ` / ${limit}` : ''}` : '',
          tone: e.side,
        };
        sfx('phase');
        this.notify();
        await this.sleep(e.side === 'ally' ? 820 : 620);
        this.banner = null;
        this.notify();
        break;
      }
      case 'move': {
        const u = unitOf(b, e.uid);
        if (!u || !r) break;
        r.reveal(e.path[e.path.length - 1]!);
        sfx('move');
        const step = (this.hurry ? 22 : this.opt.fast() ? 45 : 85);
        await new Promise<void>((resolve) => {
          this.timer = window.setTimeout(resolve, r.moveAlong(u, e.path, step) + 40);
        });
        break;
      }
      case 'attack': {
        const a = unitOf(b, e.uid);
        const d = unitOf(b, e.target);
        if (!a || !d) break;
        const far = dist(r?.actors.get(a.uid)?.x ?? a.x, r?.actors.get(a.uid)?.y ?? a.y, r?.actors.get(d.uid)?.x ?? d.x, r?.actors.get(d.uid)?.y ?? d.y) > 1;
        r?.reveal(idx(b, Math.round(r.actors.get(d.uid)?.x ?? d.x), Math.round(r.actors.get(d.uid)?.y ?? d.y)));
        r?.strike(a, d, 300);
        if (far) sfx('arrow');
        await this.sleep(far ? 240 : 150);
        r?.hurt(d, (r.hpOf(d) ?? 0) - e.dmg, String(e.dmg), EDGE_COLOR[e.edge], e.edge > 0 || !!e.skill);
        sfx(e.kill ? 'kill' : e.edge > 0 || e.skill ? 'heavy' : e.edge < 0 ? 'weak' : 'hit');
        this.say(`${a.name} ▶ ${d.name} ${e.dmg}${e.edge > 0 ? ' (상성 우세)' : e.edge < 0 ? ' (상성 열세)' : ''}${e.counter ? ' · 반격' : ''}${e.kill ? ' · 격파' : ''}`);
        this.notify();
        if (e.kill) {
          await this.sleep(160);
          r?.fade(d, -1, 340);
          await this.sleep(300);
        } else {
          await this.sleep(300);
        }
        break;
      }
      case 'skill': {
        const u = unitOf(b, e.uid);
        if (!u) break;
        r?.ring(u, '#f3cf6d', 640);
        this.banner = { key: ++this.bannerKey, text: e.name, sub: u.name, tone: 'skill' };
        sfx('skill');
        this.notify();
        await this.sleep(760);
        this.banner = null;
        this.notify();
        break;
      }
      case 'again': {
        const u = unitOf(b, e.uid);
        if (!u) break;
        r?.markDone(u, false);
        r?.ring(u, '#7fe3a8', 520);
        this.say(`${u.name}: ${e.text}. 다시 움직인다`);
        sfx('heal');
        this.notify();
        await this.sleep(340);
        break;
      }
      case 'escape': {
        const u = unitOf(b, e.uid);
        if (!u) break;
        r?.fade(u, -1, 420, -0.5);
        this.say(`${u.name}이(가) 달아났다`);
        sfx('deny');
        this.notify();
        await this.sleep(360);
        break;
      }
      case 'wake': {
        for (const uid of e.uids) {
          const a = r?.actors.get(uid);
          if (a) r?.float(a.x, a.y, '!', '#ffe08a', true);
        }
        this.say('잠들어 있던 적이 깨어났다');
        sfx('banner');
        this.notify();
        await this.sleep(460);
        break;
      }
      case 'say': {
        this.dialog = { narrator: e.who === 'narrator', name: e.name, sprite: e.sprite, faction: e.faction, text: e.text };
        this.notify();
        await this.hold(0);
        this.dialog = null;
        this.notify();
        break;
      }
      case 'banner': {
        this.banner = { key: ++this.bannerKey, text: e.text, sub: e.sub, tone: e.tone };
        sfx('banner');
        this.notify();
        await this.hold(this.hurry ? 700 : 1700);
        this.banner = null;
        this.notify();
        break;
      }
      case 'tiles':
        r?.rebake();
        r?.wash('#fff4d6');
        sfx('heavy');
        await this.sleep(320);
        break;
      case 'flood':
        r?.rebake();
        if (e.on) {
          r?.wash('#4f9dff');
          sfx('flood');
          this.say('강물이 쏟아져 여울이 끊겼다');
        } else {
          this.say('물이 빠져 여울이 다시 드러났다');
        }
        this.notify();
        await this.sleep(e.on ? 620 : 260);
        break;
      case 'weather':
        this.say(e.kind === 'blizzard' ? '혹한이 몰아친다' : e.kind === 'southwind' ? '남풍이 분다' : '날이 갰다');
        this.notify();
        await this.sleep(160);
        break;
      case 'objective':
        this.goalFlash = this.version + 1;
        sfx('star');
        this.notify();
        await this.sleep(360);
        break;
      case 'end': {
        await this.sleep(520);
        const win = e.result === 'win';
        this.result = {
          result: e.result,
          reason: e.reason,
          stars: win ? starsFor(b.def, b.turn, b.losses) : 0,
          turns: b.turn,
          losses: b.losses,
          kills: b.kills,
        };
        sfx(win ? 'win' : 'lose');
        this.opt.onEnd(this.result);
        this.notify();
        break;
      }
    }
  }
}
