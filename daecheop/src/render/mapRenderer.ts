import type { Battle, Unit } from '../engine/types';
import { bakeSprite, SPRITE_SIZE } from './sprites';
import { bakeMap, TILE, type MapArt } from './tiles';

/*
 * 전장을 그린다. 엔진의 상태를 직접 그리지 않고, 화면용 사본(Actor)을 사건에 맞춰 움직인다.
 * 도트는 기기 픽셀의 정수배로만 키운다. 한 칸이 16도트, 도트 하나가 k 기기 픽셀이다.
 */

export interface Actor {
  uid: number;
  unit: Unit;
  /** 칸 좌표. 움직이는 동안에는 소수가 된다. */
  x: number;
  y: number;
  hp: number;
  shown: boolean;
  alpha: number;
  done: boolean;
  path: [number, number][] | null;
  pathT0: number;
  pathStep: number;
  lunge: [number, number];
  lungeT0: number;
  lungeDur: number;
  flashUntil: number;
  shakeUntil: number;
  fadeT0: number;
  fadeDur: number;
  /** 1이면 나타나고 -1이면 사라진다 */
  fadeDir: 1 | -1 | 0;
  drift: number;
}

export interface Marks {
  move: Set<number>;
  reach: Set<number>;
  targets: Set<number>;
  skill: Set<number>;
  danger: Set<number>;
  selected: number | null;
  focus: number | null;
  cursor: number | null;
}

interface Floater {
  x: number;
  y: number;
  text: string;
  color: string;
  t0: number;
  big: boolean;
}

interface Streak {
  kind: 'slash' | 'arrow' | 'stone' | 'ring';
  fx: number;
  fy: number;
  tx: number;
  ty: number;
  t0: number;
  dur: number;
  color: string;
}

const DIGITS: Record<string, string[]> = {
  '0': ['111', '101', '101', '101', '111'],
  '1': ['010', '110', '010', '010', '111'],
  '2': ['111', '001', '111', '100', '111'],
  '3': ['111', '001', '111', '001', '111'],
  '4': ['101', '101', '111', '001', '001'],
  '5': ['111', '100', '111', '001', '111'],
  '6': ['111', '100', '111', '101', '111'],
  '7': ['111', '001', '010', '010', '010'],
  '8': ['111', '101', '111', '101', '111'],
  '9': ['111', '101', '111', '001', '111'],
  '+': ['000', '010', '111', '010', '000'],
  '-': ['000', '000', '111', '000', '000'],
  // 잠과 놀람
  z: ['111', '001', '010', '100', '111'],
  '!': ['010', '010', '010', '000', '010'],
};

const INK = '#120e17';
const ALLY = '#57b6ff';
const ENEMY = '#ff5d4d';
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export class MapRenderer {
  readonly actors = new Map<number, Actor>();
  marks: Marks = {
    move: new Set(), reach: new Set(), targets: new Set(), skill: new Set(), danger: new Set(),
    selected: null, focus: null, cursor: null,
  };
  /** 마우스가 올라간 칸 */
  hover: number | null = null;
  private ctx: CanvasRenderingContext2D;
  private art: MapArt;
  private k = 3;
  private mapX = 0;
  private mapY = 0;
  private camX = 0;
  private camY = 0;
  private aimX = 0;
  private aimY = 0;
  private maxX = 0;
  private maxY = 0;
  private floaters: Floater[] = [];
  private streaks: Streak[] = [];
  private raf = 0;
  private flashT0 = 0;
  private flashColor = '';
  private quiet = reduced();
  private weatherSeed: number[] = [];
  private observer: ResizeObserver | null = null;

  constructor(private canvas: HTMLCanvasElement, private b: Battle) {
    this.ctx = canvas.getContext('2d')!;
    this.art = bakeMap(b.tiles, b.w, b.h, b.def.theme, b.flood > 0);
    for (let i = 0; i < 60; i++) this.weatherSeed.push(Math.random());
    this.sync();
    this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(() => this.resize());
      this.observer.observe(canvas);
    }
    // 프레임 시각은 그 프레임 안에서 시작한 움직임의 시각보다 이를 수 있다. 같은 시계로 다시 읽는다.
    // 다음 프레임을 먼저 걸어 둔다. 한 프레임이 그리다 실패해도 지도가 멈추지 않는다.
    const loop = () => {
      this.raf = requestAnimationFrame(loop);
      this.draw(performance.now());
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.observer?.disconnect();
  }

  // ── 크기와 시점 ─────────────────────────────────────

  resize(): void {
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    const wide = Math.floor(w / (this.b.w * TILE));
    const fit = Math.min(wide, Math.floor(h / (this.b.h * TILE)));
    // 한 칸이 31px(CSS)보다 작아지면 누르기 어렵다. 그때는 폭에 맞추고 위아래로 끌어서 본다.
    const least = Math.max(1, Math.ceil((31 * dpr) / TILE));
    const most = Math.max(least, Math.floor((58 * dpr) / TILE));
    this.k = Math.max(1, Math.min(most, fit >= least ? fit : wide));
    const mw = this.b.w * TILE * this.k;
    const mh = this.b.h * TILE * this.k;
    this.mapX = mw <= w ? Math.floor((w - mw) / 2) : 0;
    this.mapY = mh <= h ? Math.floor((h - mh) / 2) : 0;
    this.maxX = Math.max(0, mw - w);
    this.maxY = Math.max(0, mh - h);
    this.aimX = Math.min(this.aimX, this.maxX);
    this.aimY = Math.min(this.aimY, this.maxY);
    this.camX = this.aimX;
    this.camY = this.aimY;
    // 칸의 크기와 지도의 자리를 CSS 픽셀로 적어 둔다(자동 확인용).
    const ratio = w / Math.max(1, this.canvas.clientWidth);
    this.canvas.dataset.tile = String((TILE * this.k) / ratio);
    this.canvas.dataset.ox = String(this.mapX / ratio);
    this.canvas.dataset.oy = String(this.mapY / ratio);
  }

  get pannable(): boolean {
    return this.maxX > 0 || this.maxY > 0;
  }

  /** CSS 픽셀만큼 시점을 민다. */
  pan(dx: number, dy: number): void {
    const dpr = this.canvas.width / Math.max(1, this.canvas.clientWidth);
    this.aimX = Math.max(0, Math.min(this.maxX, this.aimX - dx * dpr));
    this.aimY = Math.max(0, Math.min(this.maxY, this.aimY - dy * dpr));
    this.camX = this.aimX;
    this.camY = this.aimY;
  }

  /** 그 칸이 화면에 들어오도록 시점을 옮긴다. */
  reveal(tile: number, snap = false): void {
    if (!this.pannable) return;
    const size = TILE * this.k;
    const cx = (tile % this.b.w) * size + size / 2;
    const cy = Math.floor(tile / this.b.w) * size + size / 2;
    const margin = size * 2;
    const w = this.canvas.width;
    const h = this.canvas.height;
    if (cx - this.aimX < margin) this.aimX = cx - margin;
    if (cx - this.aimX > w - margin) this.aimX = cx - (w - margin);
    if (cy - this.aimY < margin) this.aimY = cy - margin;
    if (cy - this.aimY > h - margin) this.aimY = cy - (h - margin);
    this.aimX = Math.max(0, Math.min(this.maxX, this.aimX));
    this.aimY = Math.max(0, Math.min(this.maxY, this.aimY));
    if (snap || this.quiet) {
      this.camX = this.aimX;
      this.camY = this.aimY;
    }
  }

  tileAt(clientX: number, clientY: number): number | null {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(1, rect.width);
    const px = (clientX - rect.left) * dpr - this.mapX + this.camX;
    const py = (clientY - rect.top) * dpr - this.mapY + this.camY;
    const x = Math.floor(px / (TILE * this.k));
    const y = Math.floor(py / (TILE * this.k));
    if (x < 0 || y < 0 || x >= this.b.w || y >= this.b.h) return null;
    return y * this.b.w + x;
  }

  // ── 화면용 사본 ─────────────────────────────────────

  private actor(u: Unit): Actor {
    let a = this.actors.get(u.uid);
    if (!a) {
      a = {
        uid: u.uid, unit: u, x: u.x, y: u.y, hp: u.hp, shown: u.alive, alpha: 1, done: u.done,
        path: null, pathT0: 0, pathStep: 80, lunge: [0, 0], lungeT0: 0, lungeDur: 0,
        flashUntil: 0, shakeUntil: 0, fadeT0: 0, fadeDur: 0, fadeDir: 0, drift: 0,
      };
      this.actors.set(u.uid, a);
    }
    return a;
  }

  /** 엔진의 지금 상태에 화면을 맞춘다. 움직임이 모두 끝난 뒤에 부른다. */
  sync(): void {
    for (const u of this.b.units) {
      const a = this.actor(u);
      a.x = u.x;
      a.y = u.y;
      a.hp = u.hp;
      a.shown = u.alive;
      a.alpha = 1;
      a.done = u.done;
      a.path = null;
      a.fadeDir = 0;
      a.drift = 0;
    }
  }

  /** 지형이 바뀌었거나 물이 불었을 때 지도를 다시 굽는다. */
  rebake(): void {
    this.art = bakeMap(this.b.tiles, this.b.w, this.b.h, this.b.def.theme, this.b.flood > 0);
  }

  // ── 움직임. 걸리는 시간(ms)을 돌려준다 ─────────────────

  moveAlong(u: Unit, path: number[], step: number): number {
    const a = this.actor(u);
    if (path.length < 2) {
      this.place(u);
      return 0;
    }
    a.path = path.map((i) => [i % this.b.w, Math.floor(i / this.b.w)]);
    a.pathT0 = performance.now();
    a.pathStep = step;
    return (path.length - 1) * step;
  }

  place(u: Unit): void {
    const a = this.actor(u);
    a.x = u.x;
    a.y = u.y;
    a.path = null;
  }

  strike(u: Unit, target: Unit, dur: number): void {
    const a = this.actor(u);
    const t = this.actor(target);
    const far = Math.abs(a.x - t.x) + Math.abs(a.y - t.y) > 1;
    const now = performance.now();
    if (far) {
      this.streaks.push({
        kind: u.cls === 'siege' ? 'stone' : 'arrow', fx: a.x, fy: a.y, tx: t.x, ty: t.y, t0: now, dur: dur * 0.8,
        color: '#f4f1ea',
      });
      a.lunge = [Math.sign(a.x - t.x) * 0.12, Math.sign(a.y - t.y) * 0.12];
    } else {
      a.lunge = [(t.x - a.x) * 0.38, (t.y - a.y) * 0.38];
      this.streaks.push({ kind: 'slash', fx: a.x, fy: a.y, tx: t.x, ty: t.y, t0: now + dur * 0.45, dur: dur * 0.5, color: '#ffffff' });
    }
    a.lungeT0 = now;
    a.lungeDur = dur;
  }

  hurt(u: Unit, hp: number, text: string, color: string, big: boolean): void {
    const a = this.actor(u);
    const now = performance.now();
    a.hp = hp;
    a.flashUntil = now + 110;
    if (!this.quiet) a.shakeUntil = now + 190;
    this.float(a.x, a.y, text, color, big);
  }

  float(x: number, y: number, text: string, color: string, big = false): void {
    // 같은 자리에 숫자가 겹치면 조금 띄운다.
    const stack = this.floaters.filter((f) => Math.abs(f.x - x) < 0.5 && Math.abs(f.y - y) < 0.5).length;
    this.floaters.push({ x, y: y - stack * 0.45, text, color, t0: performance.now(), big });
  }

  setHp(u: Unit, hp: number): void {
    this.actor(u).hp = hp;
  }

  fade(u: Unit, dir: 1 | -1, dur: number, drift = 0): void {
    const a = this.actor(u);
    a.shown = true;
    a.fadeDir = dir;
    a.fadeT0 = performance.now();
    a.fadeDur = dur;
    a.drift = drift;
    if (dir === 1) {
      a.x = u.x;
      a.y = u.y;
      a.hp = u.hp;
      a.alpha = 0;
    }
  }

  ring(u: Unit, color: string, dur: number): void {
    const a = this.actor(u);
    this.streaks.push({ kind: 'ring', fx: a.x, fy: a.y, tx: a.x, ty: a.y, t0: performance.now(), dur, color });
  }

  markDone(u: Unit, done: boolean): void {
    this.actor(u).done = done;
  }

  /** 차례가 바뀌면 그 편의 잿빛을 걷는다. */
  refresh(side: Unit['side']): void {
    for (const a of this.actors.values()) if (a.unit.side === side) a.done = false;
  }

  hpOf(u: Unit): number {
    return this.actor(u).hp;
  }

  wash(color: string): void {
    this.flashT0 = performance.now();
    this.flashColor = color;
  }

  // ── 그리기 ─────────────────────────────────────────

  /** 도트 숫자. 상자 없이 어두운 테두리만 두른다. */
  private text(str: string, x: number, y: number, unit: number, color: string): void {
    const ctx = this.ctx;
    for (const pass of [0, 1]) {
      ctx.fillStyle = pass ? color : INK;
      let cx = x;
      for (const ch of str) {
        const rows = DIGITS[ch];
        if (rows) {
          rows.forEach((row, ry) => {
            for (let rx = 0; rx < 3; rx++) {
              if (row[rx] !== '1') continue;
              if (pass) ctx.fillRect(cx + rx * unit, y + ry * unit, unit, unit);
              else ctx.fillRect(cx + (rx - 1) * unit, y + (ry - 1) * unit, unit * 3, unit * 3);
            }
          });
        }
        cx += 4 * unit;
      }
    }
  }

  private corners(px: number, py: number, size: number, k: number, color: string, inset: number): void {
    const ctx = this.ctx;
    const len = 4 * k;
    const a = px + inset * k;
    const b = py + inset * k;
    const s = size - inset * 2 * k;
    ctx.fillStyle = color;
    for (const [cx, cy, sx, sy] of [[a, b, 1, 1], [a + s, b, -1, 1], [a, b + s, 1, -1], [a + s, b + s, -1, -1]] as const) {
      ctx.fillRect(sx > 0 ? cx : cx - len, sy > 0 ? cy : cy - k, len, k);
      ctx.fillRect(sx > 0 ? cx : cx - k, sy > 0 ? cy : cy - len, k, len);
    }
  }

  private region(set: Set<number>, fill: string, line: string, ox: number, oy: number): void {
    if (!set.size) return;
    const ctx = this.ctx;
    const k = this.k;
    const size = TILE * k;
    for (const i of set) {
      const x = i % this.b.w;
      const y = Math.floor(i / this.b.w);
      const px = ox + x * size;
      const py = oy + y * size;
      ctx.fillStyle = fill;
      ctx.fillRect(px, py, size, size);
      ctx.fillStyle = line;
      if (y === 0 || !set.has(i - this.b.w)) ctx.fillRect(px, py, size, k);
      if (y === this.b.h - 1 || !set.has(i + this.b.w)) ctx.fillRect(px, py + size - k, size, k);
      if (x === 0 || !set.has(i - 1)) ctx.fillRect(px, py, k, size);
      if (x === this.b.w - 1 || !set.has(i + 1)) ctx.fillRect(px + size - k, py, k, size);
    }
  }

  private flag(px: number, py: number, k: number, color: string, pole: string): void {
    const ctx = this.ctx;
    ctx.fillStyle = INK;
    ctx.fillRect(px + 2 * k, py + 1 * k, 7 * k, 6 * k);
    ctx.fillStyle = pole;
    ctx.fillRect(px + 3 * k, py + 2 * k, k, 9 * k);
    ctx.fillStyle = color;
    ctx.fillRect(px + 4 * k, py + 2 * k, 4 * k, 4 * k);
    ctx.fillStyle = INK;
    ctx.fillRect(px + 7 * k, py + 3 * k, k, 2 * k);
  }

  private draw(now: number): void {
    const ctx = this.ctx;
    const b = this.b;
    const k = this.k;
    const size = TILE * k;
    const W = this.canvas.width;
    const H = this.canvas.height;
    this.camX += (this.aimX - this.camX) * 0.22;
    this.camY += (this.aimY - this.camY) * 0.22;
    if (Math.abs(this.aimX - this.camX) < 1) this.camX = this.aimX;
    if (Math.abs(this.aimY - this.camY) < 1) this.camY = this.aimY;
    const ox = this.mapX - Math.round(this.camX);
    const oy = this.mapY - Math.round(this.camY);
    const beat = Math.floor(now / 480) % 2;

    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#100e0b';
    ctx.fillRect(0, 0, W, H);
    const frame = this.art.frames[beat]!;
    ctx.drawImage(frame, ox, oy, frame.width * k, frame.height * k);

    // 목표 칸
    const pulse = 0.55 + 0.45 * Math.sin(now / 260);
    const goal = (list: number[], color: string) => {
      for (const i of list) {
        const px = ox + (i % b.w) * size;
        const py = oy + Math.floor(i / b.w) * size;
        ctx.globalAlpha = 0.12 + 0.1 * pulse;
        ctx.fillStyle = color;
        ctx.fillRect(px, py, size, size);
        ctx.globalAlpha = 1;
        this.corners(px, py, size, k, color, 1);
        this.flag(px, py, k, color, '#f4f1ea');
      }
    };
    if (b.objective.kind === 'lure' && b.lure >= b.objective.count) goal(b.exits, '#f3cf6d');
    if (b.objective.kind === 'seize') goal(b.seize, '#f3cf6d');
    if (b.base.length) goal(b.base, '#ff8a6a');
    if (b.objective.kind === 'kills' && b.exits.length) {
      // 적이 달아나는 쪽
      for (const i of b.exits) {
        const px = ox + (i % b.w) * size;
        const py = oy + Math.floor(i / b.w) * size;
        ctx.fillStyle = `rgba(255, 138, 106, ${0.25 + 0.2 * pulse})`;
        for (let n = 0; n < 3; n++) ctx.fillRect(px + (7 - n) * k, py + (2 + n) * k, (2 + n * 2) * k, k);
      }
    }

    // 범위
    // 모든 적이 닿는 칸: 옅게 칠하고 가장자리에 선을 긋는다.
    this.region(this.marks.danger, 'rgba(255, 60, 40, 0.13)', 'rgba(255, 96, 72, 0.85)', ox, oy);
    this.region(this.marks.reach, 'rgba(255, 84, 60, 0.20)', 'rgba(255, 130, 100, 0.55)', ox, oy);
    this.region(this.marks.move, 'rgba(64, 150, 255, 0.34)', 'rgba(170, 215, 255, 0.9)', ox, oy);
    this.region(this.marks.skill, 'rgba(243, 207, 109, 0.26)', 'rgba(243, 207, 109, 0.95)', ox, oy);

    // 부대
    const list = [...this.actors.values()].filter((a) => a.shown).sort((p, q) => p.y - q.y || p.x - q.x);
    for (const a of list) {
      if (a.path) {
        const t = Math.max(0, (now - a.pathT0) / a.pathStep);
        const i = Math.floor(t);
        const from = a.path[Math.min(i, a.path.length - 1)]!;
        const to = a.path[Math.min(i + 1, a.path.length - 1)]!;
        const f = Math.min(1, t - i);
        a.x = from[0] + (to[0] - from[0]) * f;
        a.y = from[1] + (to[1] - from[1]) * f;
        if (i >= a.path.length - 1) {
          a.x = to[0];
          a.y = to[1];
          a.path = null;
        }
      }
      if (a.fadeDir) {
        const f = Math.min(1, (now - a.fadeT0) / Math.max(1, a.fadeDur));
        a.alpha = a.fadeDir > 0 ? f : 1 - f;
        if (f >= 1) {
          if (a.fadeDir < 0) a.shown = false;
          a.fadeDir = 0;
        }
      }
      let dx = 0;
      let dy = 0;
      if (a.lungeDur && now - a.lungeT0 < a.lungeDur) {
        const f = (now - a.lungeT0) / a.lungeDur;
        const swing = f < 0.45 ? f / 0.45 : 1 - (f - 0.45) / 0.55;
        dx += a.lunge[0] * swing;
        dy += a.lunge[1] * swing;
      }
      if (now < a.shakeUntil) dx += (Math.floor(now / 30) % 2 ? 1 : -1) / TILE;
      const fading = a.fadeDir < 0 ? (1 - a.alpha) * a.drift : 0;
      const px = ox + Math.round((a.x + dx) * size);
      const py = oy + Math.round((a.y + dy + fading) * size);
      const u = a.unit;
      const ally = u.side === 'ally';
      ctx.globalAlpha = a.alpha;
      // 발밑의 편 표시
      ctx.fillStyle = ally ? 'rgba(60, 150, 255, 0.6)' : 'rgba(240, 70, 55, 0.6)';
      ctx.fillRect(px + 3 * k, py + 12 * k, 10 * k, k);
      ctx.fillRect(px + 2 * k, py + 13 * k, 12 * k, k);
      const idle = !a.done && !a.path && u.side === b.phase && !u.asleep;
      const bob = idle && beat && !this.quiet ? k : 0;
      const tone = now < a.flashUntil ? 'white' : a.done && ally ? 'done' : 'normal';
      const img = bakeSprite(u.sprite, u.faction, !ally, tone);
      const spr = (SPRITE_SIZE + 2) * k;
      ctx.drawImage(img, px - k, py - 2 * k - bob, spr, spr);
      ctx.globalAlpha = 1;
    }

    // 밤의 어둠은 부대 위에, 표시들 아래에 깐다.
    const dark = this.art.dark?.[beat];
    if (dark) ctx.drawImage(dark, ox, oy, dark.width * k, dark.height * k);

    // 고른 부대와 겨눈 상대
    const bracket = (uid: number | null, color: string, breathe: boolean) => {
      const a = uid === null ? null : this.actors.get(uid);
      if (!a || !a.shown) return;
      this.corners(ox + Math.round(a.x * size), oy + Math.round(a.y * size), size, k, color, breathe && beat ? 1 : 0);
    };
    for (const i of this.marks.targets) {
      this.corners(ox + (i % b.w) * size, oy + Math.floor(i / b.w) * size, size, k, '#ff5d4d', beat);
    }
    bracket(this.marks.selected, '#ffffff', true);
    bracket(this.marks.focus, '#f3cf6d', false);
    if (this.hover !== null && this.hover !== this.marks.cursor) {
      ctx.globalAlpha = 0.55;
      this.corners(ox + (this.hover % b.w) * size, oy + Math.floor(this.hover / b.w) * size, size, k, '#f4f1ea', 1);
      ctx.globalAlpha = 1;
    }
    if (this.marks.cursor !== null) {
      this.corners(ox + (this.marks.cursor % b.w) * size, oy + Math.floor(this.marks.cursor / b.w) * size, size, k, '#f4f1ea', 2);
    }

    // 병력 막대와 표지
    for (const a of list) {
      if (a.alpha < 0.6 || a.path) continue;
      const u = a.unit;
      const ally = u.side === 'ally';
      const px = ox + Math.round(a.x * size);
      const py = oy + Math.round(a.y * size);
      const ratio = Math.max(0, Math.min(1, a.hp / u.maxHp));
      ctx.fillStyle = INK;
      ctx.fillRect(px + 9 * k, py + 13 * k, 7 * k, 3 * k);
      ctx.fillStyle = '#3a3440';
      ctx.fillRect(px + 10 * k, py + 14 * k, 5 * k, k);
      ctx.fillStyle = ally ? ALLY : ENEMY;
      ctx.fillRect(px + 10 * k, py + 14 * k, Math.max(a.hp > 0 ? 1 : 0, Math.round(5 * ratio)) * k, k);
      this.text(String(Math.max(0, Math.round(a.hp))), px + k, py + 10 * k, k, ratio <= 0.34 ? '#ffb199' : '#ffffff');
      if (u.hero) {
        // 장수의 표지: 작은 금관
        const gold = u.vital || u.boss ? '#f3cf6d' : '#d6cab0';
        ctx.fillStyle = INK;
        ctx.fillRect(px, py, 7 * k, 5 * k);
        ctx.fillStyle = gold;
        ctx.fillRect(px + k, py + 2 * k, 5 * k, 2 * k);
        ctx.fillRect(px + k, py + k, k, k);
        ctx.fillRect(px + 3 * k, py + k, k, k);
        ctx.fillRect(px + 5 * k, py + k, k, k);
      }
      if (u.asleep) {
        if (beat) this.text('z', px + 11 * k, py, k, '#c9d6ff');
      } else if (u.buffs.length) {
        const down = u.buffs.some((f) => f.atk < 0 || f.def < 0);
        this.text(down ? '-' : '+', px + 12 * k, py + k, k, down ? '#ff8a7a' : '#7fe3a8');
      }
    }

    // 타격
    this.streaks = this.streaks.filter((s) => now < s.t0 + s.dur);
    for (const s of this.streaks) {
      if (now < s.t0) continue;
      const f = (now - s.t0) / s.dur;
      const cx = (v: number) => ox + Math.round((v + 0.5) * size);
      const cy = (v: number) => oy + Math.round((v + 0.5) * size);
      if (s.kind === 'slash') {
        ctx.fillStyle = s.color;
        const n = 9;
        const lead = Math.floor(f * (n + 4));
        for (let i = Math.max(0, lead - 4); i < Math.min(n, lead); i++) {
          ctx.fillRect(cx(s.tx) + (i - 4) * k, cy(s.ty) + (4 - i) * k - 2 * k, 2 * k, k);
        }
      } else if (s.kind === 'ring') {
        const r = Math.round((3 + f * 7) * k);
        ctx.globalAlpha = 1 - f;
        ctx.fillStyle = s.color;
        const mx = cx(s.fx);
        const my = cy(s.fy);
        ctx.fillRect(mx - r, my - r, 2 * r, k);
        ctx.fillRect(mx - r, my + r - k, 2 * r, k);
        ctx.fillRect(mx - r, my - r, k, 2 * r);
        ctx.fillRect(mx + r - k, my - r, k, 2 * r);
        ctx.globalAlpha = 1;
      } else {
        const x = cx(s.fx) + (cx(s.tx) - cx(s.fx)) * f;
        const arc = s.kind === 'stone' ? Math.sin(f * Math.PI) * size * 1.2 : Math.sin(f * Math.PI) * size * 0.25;
        const y = cy(s.fy) + (cy(s.ty) - cy(s.fy)) * f - arc;
        ctx.fillStyle = INK;
        const r = s.kind === 'stone' ? 2 * k : k;
        ctx.fillRect(Math.round(x) - r - k, Math.round(y) - r - k, 2 * r + 2 * k, 2 * r + 2 * k);
        ctx.fillStyle = s.kind === 'stone' ? '#aaa6b0' : s.color;
        ctx.fillRect(Math.round(x) - r, Math.round(y) - r, 2 * r, 2 * r);
      }
    }

    // 날씨
    this.weather(now, W, H, k);

    // 숫자
    this.floaters = this.floaters.filter((f) => now < f.t0 + 900);
    for (const f of this.floaters) {
      const t = (now - f.t0) / 900;
      const unit = f.big ? 2 * k : Math.max(k, Math.round(k * 1.5));
      const w = (f.text.length * 4 - 1) * unit;
      const rise = (1 - Math.pow(1 - Math.min(1, t * 1.6), 3)) * 0.55;
      ctx.globalAlpha = t > 0.75 ? (1 - t) / 0.25 : 1;
      this.text(f.text, ox + Math.round((f.x + 0.5) * size - w / 2), oy + Math.round((f.y - rise) * size), unit, f.color);
      ctx.globalAlpha = 1;
    }

    if (this.flashColor) {
      const t = (now - this.flashT0) / 420;
      if (t >= 1) this.flashColor = '';
      else {
        ctx.globalAlpha = (1 - t) * 0.5;
        ctx.fillStyle = this.flashColor;
        ctx.fillRect(0, 0, W, H);
        ctx.globalAlpha = 1;
      }
    }
  }

  private weather(now: number, W: number, H: number, k: number): void {
    const ctx = this.ctx;
    const b = this.b;
    const snow = b.def.theme === 'winter';
    const heavy = b.weather === 'blizzard';
    const wind = b.weather === 'southwind';
    if (!snow && !wind) return;
    const count = this.quiet ? 12 : heavy || wind ? 60 : 22;
    for (let i = 0; i < count; i++) {
      const seed = this.weatherSeed[i] ?? 0.5;
      const seed2 = this.weatherSeed[(i * 7 + 3) % this.weatherSeed.length] ?? 0.5;
      if (wind) {
        // 남쪽에서 몰아치는 비: 아래에서 위로 비껴 날린다.
        const t = (now / (700 + seed * 500) + seed2) % 1;
        const x = (seed * W * 1.3 - t * W * 0.3 + W) % W;
        const y = H - t * (H + 40 * k);
        ctx.fillStyle = 'rgba(200, 225, 255, 0.55)';
        for (let n = 0; n < 4; n++) ctx.fillRect(Math.round(x - n * k), Math.round(y + n * 2 * k), k, 2 * k);
      } else {
        const t = (now / (heavy ? 2600 : 6000) / (0.6 + seed) + seed2) % 1;
        const sway = Math.sin(now / 900 + seed * 20) * 6 * k;
        const x = (seed * W + sway + (heavy ? t * W * 0.5 : 0)) % W;
        const y = t * (H + 8 * k) - 4 * k;
        ctx.fillStyle = `rgba(255, 255, 255, ${0.55 + seed2 * 0.4})`;
        const s = seed2 > 0.6 ? 2 * k : k;
        ctx.fillRect(Math.round(x), Math.round(y), s, s);
      }
    }
  }
}
