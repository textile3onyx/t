import { blend, dither, Grid, ink, toCanvas, type Ink } from './pixel';

/**
 * 스미어 프레임. 무기가 지나간 자리를 흰 심 → 속성색 → 디더링 꼬리로 직접 찍는다.
 * 모양·크기·색·단계가 같으면 한 번만 만들어 돌려쓴다.
 */
export interface Stamp {
  img: HTMLCanvasElement;
  x: number;
  y: number;
}

const cache = new Map<string, Stamp>();
const WHITE = ink('#fffdf2');

function keep(key: string, make: () => { g: Grid; x: number; y: number }): Stamp {
  const hit = cache.get(key);
  if (hit) return hit;
  const { g, x, y } = make();
  if (cache.size > 420) cache.clear();
  const s = { img: toCanvas(g), x, y };
  cache.set(key, s);
  return s;
}

const RAD = Math.PI / 180;
/** 단계별 꼬리·머리 각도, 두께, 심의 굵기, 짙기 */
const ARC = [
  { a0: -128, a1: -38, thick: 0.75, core: 0.5, ink: 1 },
  { a0: -132, a1: 58, thick: 1, core: 0.55, ink: 1 },
  { a0: -72, a1: 92, thick: 0.86, core: 0.3, ink: 0.85 },
  { a0: -8, a1: 102, thick: 0.5, core: 0, ink: 0.5 },
] as const;
export const SMEAR_PHASES = ARC.length;

/** 초승달 베기. tilt는 기울기(도), up이면 아래에서 위로 올려 벤다. */
export function crescent(r: number, color: string, phase: number, tilt: number, up: boolean): Stamp {
  return keep(`c${r}|${color}|${phase}|${tilt}|${up}`, () => {
    const p = ARC[phase] ?? ARC[0];
    const n = r * 2 + 5;
    const g = new Grid(n, n);
    const c = ink(color);
    const lite = blend(c, WHITE, 0.55);
    const deep = blend(c, ink('#2a1038'), 0.3);
    const mid = r + 2;
    const cos = Math.cos(tilt * RAD);
    const sin = Math.sin(tilt * RAD);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        const dx = x - mid;
        const dy = (y - mid) * (up ? -1 : 1);
        const u0 = dx * cos + dy * sin;
        const v0 = (-dx * sin + dy * cos) / 0.86;
        const d = Math.hypot(u0, v0);
        if (d > r + 0.3 || d < r * 0.2) continue;
        const a = Math.atan2(v0, u0) / RAD;
        const u = (a - p.a0) / (p.a1 - p.a0);
        if (u < 0 || u > 1) continue;
        const width = r * 0.5 * p.thick * Math.pow(u, 0.75) * (u > 0.88 ? 1 - ((u - 0.88) / 0.12) ** 2 * 0.75 : 1);
        const v = (r - d) / Math.max(0.6, width);
        if (v > 1) continue;
        const density = p.ink * Math.min(1, (u - 0.02) / 0.42) * (v > 0.72 ? (1 - v) / 0.28 : 1);
        if (!dither(x, y, density)) continue;
        g.d[y * n + x] = v < p.core && u > 0.3 ? WHITE : v < p.core + 0.22 ? lite : v < 0.8 ? c : deep;
      }
    }
    return { g, x: mid, y: mid };
  });
}

const STAB = [
  { from: 0, to: 0.62, wide: 0.8, core: 0.5, ink: 1 },
  { from: 0, to: 1, wide: 1, core: 0.5, ink: 1 },
  { from: 0.3, to: 1, wide: 0.75, core: 0.3, ink: 0.75 },
  { from: 0.62, to: 1.02, wide: 0.4, core: 0, ink: 0.5 },
] as const;

/** 찌르기 쐐기. 뒤가 가늘고 앞이 넓다가 끝에서 뾰족해진다. x는 뿌리, y는 가운데 */
export function wedge(len: number, color: string, phase: number): Stamp {
  return keep(`w${len}|${color}|${phase}`, () => {
    const p = STAB[phase] ?? STAB[0];
    const half = Math.max(3, Math.round(len * 0.13));
    const h = half * 2 + 5;
    const g = new Grid(len + 4, h);
    const c = ink(color);
    const lite = blend(c, WHITE, 0.55);
    const mid = half + 2;
    for (let x = Math.floor(len * p.from); x < len * p.to; x++) {
      const u = (x / len - p.from) / (p.to - p.from);
      const w = half * p.wide * (u < 0.74 ? (u / 0.74) ** 0.7 : 1 - (u - 0.74) / 0.26);
      for (let y = 0; y < h; y++) {
        const v = Math.abs(y - mid) / Math.max(0.5, w);
        if (v > 1) continue;
        if (!dither(x, y, p.ink * Math.min(1, u / 0.4) * (v > 0.75 ? 0.6 : 1))) continue;
        g.d[y * g.w + x] = v < p.core && u > 0.22 ? WHITE : v < p.core + 0.28 ? lite : c;
      }
      // 위아래로 스치는 속도선
      if (phase < 3 && u > 0.1 && u < 0.7 && (x & 3) !== 0) {
        if (mid - half - 1 >= 0) g.d[(mid - half - 1) * g.w + x] = phase === 1 ? lite : c;
        if (u > 0.3) g.d[(mid + half + 1) * g.w + x] = c;
      }
    }
    return { g, x: 0, y: mid };
  });
}

function ring(g: Grid, m: number, r: number, c: Ink, density: number): void {
  const n = Math.ceil(r * 7);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const x = Math.round(m + Math.cos(a) * r);
    const y = Math.round(m + Math.sin(a) * r);
    if (dither(x, y, density)) g.set(x, y, c);
  }
}

export const SIGIL_PHASES = 6;
/** 마법진이 피어났다가 터지는 여섯 단계 */
export function sigil(r: number, color: string, phase: number): Stamp {
  return keep(`s${r}|${color}|${phase}`, () => {
    const n = r * 4 + 5;
    const m = r * 2 + 2;
    const g = new Grid(n, n);
    const c = ink(color);
    const lite = blend(c, WHITE, 0.6);
    if (phase < 3) {
      const k = [0.55, 0.85, 1][phase] ?? 1;
      const R = r * k;
      ring(g, m, R, c, 1);
      ring(g, m, R - 2, lite, phase === 0 ? 0.6 : 1);
      const points = 6;
      for (let i = 0; i < points; i++) {
        const a = (i / points) * Math.PI * 2 + phase * 0.35;
        const b = a + (Math.PI * 2) / 3;
        g.line(m + Math.cos(a) * (R - 2), m + Math.sin(a) * (R - 2), m + Math.cos(b) * (R - 2), m + Math.sin(b) * (R - 2), phase === 2 ? lite : c);
        g.rect(m + Math.cos(a) * R - 1, m + Math.sin(a) * R - 1, 2, 2, WHITE);
      }
      if (phase === 2) g.ellipse(m, m, r * 0.42, r * 0.42, WHITE);
    } else {
      const t = phase - 3;
      const inner = r * (0.5 + t * 0.35);
      const outer = r * (1.15 + t * 0.38);
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          const d = Math.hypot(x - m, y - m);
          const a = Math.atan2(y - m, x - m);
          const spike = outer * (0.72 + 0.28 * Math.abs(Math.cos(a * 4)));
          if (d > spike || (t > 0 && d < inner)) continue;
          const u = d / spike;
          if (!dither(x, y, (1 - t * 0.3) * (u > 0.7 ? (1 - u) / 0.3 : 1))) continue;
          g.d[y * n + x] = u < 0.45 ? WHITE : u < 0.72 ? lite : c;
        }
      }
    }
    return { g, x: m, y: m };
  });
}

export const SPARK_PHASES = 3;
/** 맞은 자리에 튀는 네 갈래 별 */
export function spark(r: number, color: string, phase: number): Stamp {
  return keep(`x${r}|${color}|${phase}`, () => {
    const n = r * 2 + 3;
    const m = r + 1;
    const g = new Grid(n, n);
    const c = ink(color);
    const lite = blend(c, WHITE, 0.6);
    const long = phase === 0 ? r * 0.7 : r;
    const gap = phase === 2 ? r * 0.5 : 0;
    for (let i = Math.ceil(gap); i <= long; i++) {
      const w = phase === 2 ? 0 : Math.max(0, Math.round((1 - i / long) * r * 0.24));
      for (let k = -w; k <= w; k++) {
        const col = i < long * 0.55 ? WHITE : i < long * 0.8 ? lite : c;
        g.set(m + i, m + k, col);
        g.set(m - i, m + k, col);
        g.set(m + k, m + i, col);
        g.set(m + k, m - i, col);
      }
      if (i < long * 0.5) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) g.set(m + a * i, m + b * i, phase === 2 ? c : lite);
    }
    return { g, x: m, y: m };
  });
}
