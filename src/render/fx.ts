import { alpha } from '../lib/color';

type Ctx = CanvasRenderingContext2D;

/**
 * 정해진 수만 미리 만들어 돌려쓰는 연출 부품 보관함.
 * 빈 자리가 없으면 가장 오래전에 꺼낸 것부터 덮어써서, 처치가 몰려도 새로 만들거나 버리는 객체가 없다.
 */
export class Pool<T extends { on: boolean }> {
  readonly items: T[];
  private cursor = 0;

  constructor(size: number, make: () => T) {
    this.items = Array.from({ length: size }, make);
  }

  take(): T {
    const n = this.items.length;
    for (let i = 0; i < n; i++) {
      const at = (this.cursor + i) % n;
      const item = this.items[at] as T;
      if (!item.on) {
        this.cursor = at + 1;
        item.on = true;
        return item;
      }
    }
    const item = this.items[this.cursor % n] as T;
    this.cursor = (this.cursor + 1) % n;
    item.on = true;
    return item;
  }

  clear(): void {
    for (const item of this.items) item.on = false;
  }
}

export interface Particle {
  on: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  t: number;
  dur: number;
  r: number;
  color: string;
  square: boolean;
}

export const newParticle = (): Particle => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, dur: 1, r: 1, color: '#fff', square: false });

/** 무기가 지나간 자리의 초승달 검기 */
export interface Slash {
  on: boolean;
  x: number;
  y: number;
  r: number;
  angle: number;
  /** 음수면 아직 기다리는 중 */
  t: number;
  dur: number;
  color: string;
  flip: number;
}

export const newSlash = (): Slash => ({ on: false, x: 0, y: 0, r: 20, angle: 0, t: 0, dur: 0.2, color: '#fff', flip: 1 });

export function drawSlash(ctx: Ctx, s: Slash): void {
  const p = s.t / s.dur;
  const head = 1 - (1 - p) ** 3;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.angle);
  ctx.scale(s.flip, 0.72);
  // 칼끝이 먼저 지나가고 꼬리가 뒤따라 사라진다.
  const a0 = -1.7 + 2.9 * Math.max(0, head * 1.25 - 0.42);
  const a1 = -1.7 + 3.1 * head;
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, c, a] of [[1, s.color, 0.55], [0.55, '#ffffff', 0.85]] as const) {
    ctx.fillStyle = alpha(c, a * (1 - p * p));
    ctx.beginPath();
    ctx.arc(0, 0, s.r, a0, a1);
    ctx.arc(-s.r * 0.16 * w, 0, s.r * (1 - 0.24 * w), a1, a0, true);
    ctx.fill();
  }
  ctx.restore();
}

/** 화염 폭발 하나 */
export interface Boom {
  on: boolean;
  x: number;
  y: number;
  r: number;
  t: number;
  dur: number;
}

export const newBoom = (): Boom => ({ on: false, x: 0, y: 0, r: 20, t: 0, dur: 0.3 });

export function drawBoom(ctx: Ctx, b: Boom): void {
  const p = b.t / b.dur;
  const r = b.r * (0.35 + 0.65 * (1 - (1 - p) ** 2));
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = alpha('#ff5a1f', 0.42 * (1 - p));
  ctx.beginPath();
  ctx.arc(b.x, b.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = alpha('#ffd27a', 0.6 * (1 - p) ** 2);
  ctx.beginPath();
  ctx.arc(b.x, b.y, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ── 재화 자석 ───────────────────────────────────────────────
export type LootKind = 'gold' | 'gem' | 'box' | 'shard';

export interface Loot {
  on: boolean;
  kind: LootKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 튀어 오르는 바닥 높이 */
  floor: number;
  t: number;
  /** 빨려 들기 전까지 바닥에 머무는 시간 */
  wait: number;
  fly: number;
  sx: number;
  sy: number;
  bend: number;
  spin: number;
}

export const newLoot = (): Loot => ({
  on: false, kind: 'gold', x: 0, y: 0, vx: 0, vy: 0, floor: 0, t: 0, wait: 0.4, fly: 0, sx: 0, sy: 0, bend: 0, spin: 0,
});

const FLY_TIME = 0.34;

/** 통통 튀다가 곡선을 그리며 목적지로 빨려 든다. 도착하면 true */
export function moveLoot(l: Loot, dt: number, tx: number, ty: number): boolean {
  l.t += dt;
  l.spin += dt * 11;
  if (l.t < l.wait) {
    l.vy += 900 * dt;
    l.x += l.vx * dt;
    l.y += l.vy * dt;
    if (l.y > l.floor) {
      l.y = l.floor;
      l.vy *= -0.52;
      l.vx *= 0.6;
    }
    l.sx = l.x;
    l.sy = l.y;
    return false;
  }
  l.fly += dt / FLY_TIME;
  const p = Math.min(1, l.fly);
  const q = p * p * (1.6 - 0.6 * p); // 천천히 떠올라 끝에서 빨라진다
  const cx = (l.sx + tx) / 2 + l.bend;
  const cy = Math.min(l.sy, ty) + Math.abs(l.sy - ty) * 0.15;
  l.x = (1 - q) * (1 - q) * l.sx + 2 * (1 - q) * q * cx + q * q * tx;
  l.y = (1 - q) * (1 - q) * l.sy + 2 * (1 - q) * q * cy + q * q * ty;
  return p >= 1;
}

export function drawLoot(ctx: Ctx, l: Loot): void {
  ctx.save();
  ctx.translate(l.x, l.y);
  if (l.fly > 0) {
    // 날아가는 동안 짧은 빛 꼬리
    ctx.fillStyle = alpha(l.kind === 'gold' ? '#ffd873' : l.kind === 'gem' ? '#ff6a7a' : '#a9dcff', 0.35);
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(40,18,8,0.9)';
  switch (l.kind) {
    case 'gold': {
      const k = Math.max(0.18, Math.abs(Math.cos(l.spin)));
      ctx.scale(k, 1);
      ctx.fillStyle = '#f2b533';
      ctx.beginPath();
      ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffe9a0';
      ctx.fillRect(-1.2, -2.4, 2.4, 4.8);
      break;
    }
    case 'gem':
    case 'shard':
      ctx.rotate(Math.sin(l.spin * 0.5) * 0.6);
      ctx.fillStyle = l.kind === 'gem' ? '#ff3d55' : '#6fc6f2';
      ctx.beginPath();
      ctx.moveTo(0, -5.5);
      ctx.lineTo(4.2, -0.6);
      ctx.lineTo(0, 5.5);
      ctx.lineTo(-4.2, -0.6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.fillRect(-1.4, -3, 1.6, 2.6);
      break;
    case 'box':
      ctx.rotate(l.fly > 0 ? l.fly * 2 : 0);
      ctx.fillStyle = '#8a5426';
      ctx.fillRect(-6.5, -5, 13, 10);
      ctx.strokeRect(-6.5, -5, 13, 10);
      ctx.fillStyle = '#e8b64a';
      ctx.fillRect(-6.5, -1.4, 13, 2);
      ctx.fillRect(-1.6, -2.6, 3.2, 4.4);
      break;
  }
  ctx.restore();
}

// ── 축하 폭죽 ───────────────────────────────────────────────
interface Paper {
  on: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  spin: number;
  vs: number;
  t: number;
  dur: number;
  w: number;
  color: string;
}

const GOLDS = ['#ffe9a0', '#ffc94a', '#f0a030', '#fff6d8', '#ff7a4a', '#ffd873'];

/** 캔버스를 금빛 색종이와 폭죽으로 채운다. 돌려준 함수를 부르면 멈춘다. */
export function playConfetti(canvas: HTMLCanvasElement, calm: boolean): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => undefined;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const pool = new Pool<Paper>(calm ? 40 : 220, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, spin: 0, vs: 0, t: 0, dur: 1, w: 4, color: '#fff' }));
  const launch = (x: number, y: number, count: number, speed: number, angle: number, spread: number) => {
    for (let i = 0; i < count; i++) {
      const p = pool.take();
      const a = angle + (Math.random() - 0.5) * spread;
      const s = speed * (0.45 + Math.random() * 0.75);
      p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      p.spin = Math.random() * 6; p.vs = (Math.random() - 0.5) * 16; p.t = 0; p.dur = 1.6 + Math.random() * 1.5;
      p.w = 3 + Math.random() * 4; p.color = GOLDS[Math.floor(Math.random() * GOLDS.length)] ?? '#ffe9a0';
    }
  };
  // 양쪽 아래에서 쏘아 올리고, 이어서 공중에서 세 번 터진다.
  const shots: [number, () => void][] = calm
    ? [[0, () => launch(w / 2, h * 0.3, 40, 160, -Math.PI / 2, 3)]]
    : [
      [0, () => { launch(0, h * 0.75, 45, 620, -1.05, 0.7); launch(w, h * 0.75, 45, 620, -2.09, 0.7); }],
      [0.35, () => launch(w * 0.28, h * 0.22, 40, 260, 0, Math.PI * 2)],
      [0.7, () => launch(w * 0.74, h * 0.18, 40, 260, 0, Math.PI * 2)],
      [1.15, () => launch(w * 0.5, h * 0.14, 50, 300, 0, Math.PI * 2)],
    ];
  let raf = 0;
  let last = performance.now();
  let time = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    while (shots[0] && shots[0][0] <= time) shots.shift()?.[1]();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    let live = 0;
    for (const p of pool.items) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.dur || p.y > h + 20) {
        p.on = false;
        continue;
      }
      live += 1;
      p.vx *= 1 - 1.7 * dt;
      p.vy = p.vy * (1 - 1.7 * dt) + 330 * dt;
      p.x += p.vx * dt + Math.sin(p.spin) * 0.5;
      p.y += p.vy * dt;
      p.spin += p.vs * dt;
      ctx.globalAlpha = Math.min(1, (p.dur - p.t) * 2);
      ctx.fillStyle = p.color;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.spin);
      ctx.scale(1, Math.abs(Math.cos(p.spin * 1.3)) * 0.8 + 0.2);
      ctx.fillRect(-p.w / 2, -p.w * 0.3, p.w, p.w * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
    if (live > 0 || shots.length > 0) raf = requestAnimationFrame(loop);
    else ctx.clearRect(0, 0, w, h);
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
