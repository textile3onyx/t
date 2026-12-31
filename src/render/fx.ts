import { Grid, ink, pixelBuffer, toCanvas, type Ink } from './pixel';
import { crescent, SIGIL_PHASES, sigil, SMEAR_PHASES, spark, SPARK_PHASES, wedge, type Stamp } from './smear';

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

/** 도트 파편. 좌표와 속도는 모두 도트 단위 */
export interface Particle {
  on: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  t: number;
  dur: number;
  /** 한 변의 도트 수. 사라지기 직전에 1이 된다 */
  r: number;
  color: string;
}

export const newParticle = (): Particle => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, t: 0, dur: 1, r: 1, color: '#fff' });

// ── 스미어와 타격 ───────────────────────────────────────────
export type SmearKind = 'crescent' | 'wedge' | 'sigil' | 'spark';

export interface Smear {
  on: boolean;
  kind: SmearKind;
  x: number;
  y: number;
  r: number;
  color: string;
  tilt: number;
  up: boolean;
  /** 왼쪽을 향하면 -1 */
  flip: 1 | -1;
  /** 음수면 아직 기다리는 중 */
  t: number;
  dur: number;
}

export const newSmear = (): Smear => ({ on: false, kind: 'crescent', x: 0, y: 0, r: 12, color: '#ffffff', tilt: 0, up: false, flip: 1, t: 0, dur: 0.2 });

const PHASES: Record<SmearKind, number> = { crescent: SMEAR_PHASES, wedge: SMEAR_PHASES, sigil: SIGIL_PHASES, spark: SPARK_PHASES };

export function drawSmear(ctx: Ctx, s: Smear): void {
  const phase = Math.min(PHASES[s.kind] - 1, Math.floor((s.t / s.dur) * PHASES[s.kind]));
  const st: Stamp = s.kind === 'crescent' ? crescent(s.r, s.color, phase, s.tilt, s.up)
    : s.kind === 'wedge' ? wedge(s.r, s.color, phase)
      : s.kind === 'sigil' ? sigil(s.r, s.color, phase) : spark(s.r, s.color, phase);
  const x = Math.round(s.x);
  const y = Math.round(s.y);
  if (s.flip < 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(-1, 1);
    ctx.drawImage(st.img, -st.x, -st.y);
    ctx.restore();
  } else ctx.drawImage(st.img, x - st.x, y - st.y);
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
    l.vy += 450 * dt;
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

const LOOT_PAL: Record<string, Ink> = {
  k: ink('#3a1a08'), g: ink('#f2b533'), G: ink('#ffe58a'), d: ink('#b8741a'), w: ink('#fffbe0'),
  r: ink('#f0304a'), R: ink('#ff8a96'), m: ink('#8e1430'), b: ink('#58b4ee'), B: ink('#c4ecff'), n: ink('#24608e'),
  c: ink('#8a5426'), C: ink('#b87a3c'), s: ink('#5a3216'),
};

const LOOT_ART: Record<LootKind, readonly (readonly string[])[]> = {
  gold: [
    ['..kkk..', '.kGGGk.', 'kGwggdk', 'kGgGgdk', 'kGgGgdk', 'kgggddk', '.kddddk', '..kkk..'].map((r) => r.slice(0, 7)),
    ['..kkk..', '..kGgk.', '.kGwdk.', '.kGgdk.', '.kGgdk.', '.kGgdk.', '..kgdk.', '..kkk..'].map((r) => r.slice(0, 7)),
    ['...k...', '..kGk..', '..kGk..', '..kGk..', '..kgk..', '..kgk..', '..kdk..', '...k...'],
    ['..kkk..', '.kgGk..', '.kdwGk.', '.kdgGk.', '.kdgGk.', '.kdgGk.', '.kdgk..', '..kkk..'],
  ],
  gem: [
    ['..kkk..', '.kRwRk.', 'kRwRrrk', 'krRrrmk', '.krrmk.', '..krk..', '...k...'],
    ['..kkk..', '.kRRwk.', 'kRRwrrk', 'krrRrmk', '.krrmk.', '..krk..', '...k...'],
  ],
  shard: [
    ['..kk.', '.kBwk', '.kBbk', 'kBbbk', 'kBbnk', 'kbbnk', '.kbnk', '..kk.'],
    ['..kk.', '.kwBk', '.kBbk', 'kwbbk', 'kBbnk', 'kbbnk', '.kbnk', '..kk.'],
  ],
  box: [
    ['..kkkkkkk..', '.kCCCCCCCk.', 'kCcccgcccsk', 'kCcccgcccsk', 'kkkkkGkkkkk', 'kCccgwgccsk', 'kCcccgcccsk', 'kccccccccsk', 'kssssssssssk'.slice(0, 11), '.kkkkkkkkk.'],
  ],
};

const lootArt = new Map<LootKind, HTMLCanvasElement[]>();
function lootFrames(kind: LootKind): HTMLCanvasElement[] {
  const hit = lootArt.get(kind);
  if (hit) return hit;
  const made = LOOT_ART[kind].map((rows) => {
    const g = new Grid(rows[0]?.length ?? 7, rows.length);
    g.stamp(0, 0, rows, LOOT_PAL);
    return toCanvas(g);
  });
  lootArt.set(kind, made);
  return made;
}

const TAIL: Record<LootKind, string> = { gold: '#ffd873', gem: '#ff6a7a', shard: '#a9dcff', box: '#e8b64a' };

export function drawLoot(ctx: Ctx, l: Loot): void {
  const all = lootFrames(l.kind);
  const img = all[Math.floor(l.spin) % all.length];
  if (!img) return;
  const x = Math.round(l.x);
  const y = Math.round(l.y);
  if (l.fly > 0) {
    // 날아가는 동안 뒤로 끊기는 빛 꼬리
    ctx.fillStyle = TAIL[l.kind];
    for (let i = 1; i <= 3; i++) ctx.fillRect(Math.round(l.x + (l.sx - l.x) * i * 0.07), Math.round(l.y + (l.sy - l.y) * i * 0.07), i === 3 ? 1 : 2, i === 3 ? 1 : 2);
  }
  ctx.drawImage(img, x - (img.width >> 1), y - img.height + 2);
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

/** 캔버스를 금빛 색종이와 폭죽 도트로 채운다. 돌려준 함수를 부르면 멈춘다. */
export function playConfetti(canvas: HTMLCanvasElement, calm: boolean): () => void {
  const screen = canvas.getContext('2d');
  if (!screen) return () => undefined;
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const px = Math.max(2, Math.round(dpr * 2));
  const w = Math.ceil((canvas.clientWidth * dpr) / px);
  const h = Math.ceil((canvas.clientHeight * dpr) / px);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  screen.imageSmoothingEnabled = false;
  const { canvas: small, ctx } = pixelBuffer(w, h);
  const pool = new Pool<Paper>(calm ? 40 : 220, () => ({ on: false, x: 0, y: 0, vx: 0, vy: 0, spin: 0, vs: 0, t: 0, dur: 1, w: 2, color: '#fff' }));
  const launch = (x: number, y: number, count: number, speed: number, angle: number, spread: number) => {
    for (let i = 0; i < count; i++) {
      const p = pool.take();
      const a = angle + (Math.random() - 0.5) * spread;
      const s = speed * (0.45 + Math.random() * 0.75);
      p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
      p.spin = Math.random() * 6; p.vs = 5 + Math.random() * 9; p.t = 0; p.dur = 1.6 + Math.random() * 1.5;
      p.w = 2 + Math.floor(Math.random() * 2); p.color = GOLDS[Math.floor(Math.random() * GOLDS.length)] ?? '#ffe9a0';
    }
  };
  // 양쪽 아래에서 쏘아 올리고, 이어서 공중에서 세 번 터진다.
  const shots: [number, () => void][] = calm
    ? [[0, () => launch(w / 2, h * 0.3, 40, 80, -Math.PI / 2, 3)]]
    : [
      [0, () => { launch(0, h * 0.75, 45, 310, -1.05, 0.7); launch(w, h * 0.75, 45, 310, -2.09, 0.7); }],
      [0.35, () => launch(w * 0.28, h * 0.22, 40, 130, 0, Math.PI * 2)],
      [0.7, () => launch(w * 0.74, h * 0.18, 40, 130, 0, Math.PI * 2)],
      [1.15, () => launch(w * 0.5, h * 0.14, 50, 150, 0, Math.PI * 2)],
    ];
  let raf = 0;
  let last = performance.now();
  let time = 0;
  const loop = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    while (shots[0] && shots[0][0] <= time) shots.shift()?.[1]();
    ctx.clearRect(0, 0, w, h);
    let live = 0;
    for (const p of pool.items) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.dur || p.y > h + 10) {
        p.on = false;
        continue;
      }
      live += 1;
      p.vx *= 1 - 1.7 * dt;
      p.vy = p.vy * (1 - 1.7 * dt) + 165 * dt;
      p.x += p.vx * dt + Math.sin(p.spin) * 0.25;
      p.y += p.vy * dt;
      p.spin += p.vs * dt;
      // 투명도 대신 깜빡이다 사라진다. 뒤집히는 색종이는 높이 1과 2를 오간다.
      if (p.dur - p.t < 0.4 && Math.floor(p.t * 20) % 2) continue;
      ctx.fillStyle = p.color;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.w, Math.sin(p.spin) > 0 ? 2 : 1);
    }
    screen.clearRect(0, 0, canvas.width, canvas.height);
    screen.drawImage(small, 0, 0, w * px, h * px);
    if (live > 0 || shots.length > 0) raf = requestAnimationFrame(loop);
    else screen.clearRect(0, 0, canvas.width, canvas.height);
  };
  raf = requestAnimationFrame(loop);
  return () => cancelAnimationFrame(raf);
}
