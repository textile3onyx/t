import type { ThemeId } from '../data/stages';
import { mulberry32 } from '../lib/math';
import { blend, dither, Grid, ink, type Ink, type Pt } from './pixel';

export interface Palette {
  skyTop: string;
  skyLow: string;
  glow: string;
  far: string;
  mid: string;
  ground: string;
  tile: string;
  mote: string;
  /** 떠다니는 입자의 세로 방향. -1 위로, 1 아래로 */
  drift: number;
}

export const PALETTES: Record<ThemeId, Palette> = {
  ash: { skyTop: '#1f1220', skyLow: '#a1452a', glow: '#ffb45a', far: '#5a2b33', mid: '#2c1722', ground: '#4a2f33', tile: '#7a5650', mote: '#ff9a52', drift: -1 },
  frost: { skyTop: '#122039', skyLow: '#5c93b4', glow: '#e6f8ff', far: '#3f6487', mid: '#1b3049', ground: '#3b566e', tile: '#7596ad', mote: '#e8f8ff', drift: 1 },
  fungal: { skyTop: '#14231f', skyLow: '#6f8f46', glow: '#e4f59a', far: '#3a5a3c', mid: '#192c22', ground: '#38492b', tile: '#6d8450', mote: '#cdea7c', drift: -0.5 },
  cathedral: { skyTop: '#221a2a', skyLow: '#ab834d', glow: '#ffecb0', far: '#64504e', mid: '#2e2631', ground: '#4c4043', tile: '#8f7a62', mote: '#ffe3a0', drift: 0.35 },
  abyss: { skyTop: '#110b22', skyLow: '#66389a', glow: '#e2acff', far: '#3f2a68', mid: '#1a1130', ground: '#31224d', tile: '#66499a', mote: '#c98aff', drift: -0.8 },
};

/** 지평선 높이 비율 */
export const HORIZON = 0.5;

const NIGHT = ink('#0c0712');
const LIGHT = ink('#fff4d8');

/** 색 여러 단계를 디더링으로 잇는 세로 띠 */
function bands(g: Grid, y0: number, y1: number, stops: readonly Ink[]): void {
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(t));
    const f = t - i;
    for (let x = 0; x < g.w; x++) g.d[y * g.w + x] = (dither(x, y, f) ? stops[i + 1] : stops[i]) ?? 0;
  }
}

function steps(a: Ink, b: Ink, n: number): Ink[] {
  return Array.from({ length: n }, (_, i) => blend(a, b, i / (n - 1)));
}

function buildSky(theme: ThemeId, w: number, h: number): Grid {
  const p = PALETTES[theme];
  const g = new Grid(w, h);
  const horizon = Math.round(h * HORIZON) + 6;
  const top = ink(p.skyTop);
  const low = ink(p.skyLow);
  const glow = ink(p.glow);
  bands(g, 0, horizon, steps(top, low, 7));
  for (let y = horizon; y < h; y++) for (let x = 0; x < w; x++) g.d[y * w + x] = low;
  const rng = mulberry32(theme.length * 311 + 7);
  for (let i = 0; i < 34; i++) {
    const x = Math.floor(rng() * w);
    const y = Math.floor(rng() * horizon * 0.62);
    g.set(x, y, blend(top, glow, 0.35 + rng() * 0.5));
  }
  // 해와 달무리는 디더링한 동심원으로
  const cx = Math.round(w * 0.6);
  const cy = Math.round(horizon * 0.56);
  const r = Math.max(8, Math.round(h * 0.085));
  for (let y = 0; y < horizon; y++) {
    for (let x = 0; x < w; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d > r * 4.2) continue;
      const k = 1 - (d - r) / (r * 3.2);
      if (d <= r + 0.3) g.d[y * w + x] = d < r - 2 && x - cx + (y - cy) < 0 ? blend(glow, LIGHT, 0.65) : blend(glow, LIGHT, 0.25);
      else if (dither(x, y, k * k * 0.75)) g.d[y * w + x] = blend(g.get(x, y), glow, 0.4);
    }
  }
  if (theme === 'ash' || theme === 'abyss') g.ellipse(cx - Math.round(r * 0.45), cy - Math.round(r * 0.25), r - 1, r - 1, blend(top, low, 0.42));
  // 납작한 구름 띠
  for (let i = 0; i < 6; i++) {
    const y = Math.round(horizon * (0.3 + rng() * 0.5));
    const x = rng() * w;
    const len = 18 + rng() * 40;
    const c = blend(low, i % 2 ? glow : top, 0.25);
    for (let j = 0; j < 3; j++) {
      const inset = j === 1 ? 0 : 5 + rng() * 7;
      for (let k = inset; k < len - inset; k++) if (j !== 2 || dither(k, y + j, 0.5)) g.set((x + k) % w, y + j, c);
    }
  }
  return g;
}

/** 가로로 이어 붙여도 끊기지 않는 능선. 볕이 드는 왼쪽 비탈에 밝은 테를 두른다. */
function ridge(g: Grid, base: number, amp: number, seed: number, c: Ink, rim: Ink, bottom: number): void {
  const rng = mulberry32(seed);
  const waves = [2, 3, 5, 9, 17].map((f, i) => ({ f, a: amp / (i + 1.4), p: rng() * Math.PI * 2 }));
  const top = (x: number) => Math.round(waves.reduce((sum, o) => sum + Math.sin((x / g.w) * Math.PI * 2 * o.f + o.p) * o.a, base));
  for (let x = 0; x < g.w; x++) {
    const y0 = top(x);
    const facing = top((x + 2) % g.w) < y0;
    for (let y = y0; y < bottom; y++) {
      const deep = (y - y0) / Math.max(1, bottom - y0);
      g.set(x, y, y - y0 < (facing ? 2 : 1) ? rim : dither(x, y, deep * 0.55) ? blend(c, NIGHT, 0.22) : c);
    }
  }
}

function prop(g: Grid, theme: ThemeId, i: number, x: number, base: number, s: number, flip: number, c: Ink, rim: Ink, glow: Ink): void {
  const at = (px: number, py: number): Pt => [x + px * s * flip, base + py * s];
  const poly = (pts: readonly Pt[], col = c) => g.poly(pts.map(([a, b]) => at(a, b)), col);
  const line = (a: Pt, b: Pt, t: number, col = c) => g.line(...at(...a), ...at(...b), col, t * s);
  switch (theme) {
    case 'ash':
      if (i % 3 === 0) {
        poly([[-7, 0], [-6, -29], [-8, -29], [-8, -34], [-5, -34], [-5, -32], [-2, -32], [-2, -35], [1, -33], [2, -26], [6, -22], [7, 0]]);
        g.rect(...at(-2, -22), 2, 3, glow);
        g.rect(...at(1, -12), 2, 3, blend(c, glow, 0.5));
        line([-7, 0], [-6, -29], 0.8, rim);
      } else {
        line([0, 0], [0.6, -24], 2.4);
        line([0, -12], [-7, -21], 1.3);
        line([0.4, -16], [7, -25], 1.3);
        line([-4, -17], [-9, -18], 0.9);
        line([0.6, -22], [-3, -31], 1.2);
      }
      break;
    case 'frost':
      if (i % 2 === 0) {
        poly([[-8, 0], [-4.5, -23], [-2, -15], [1.5, -36], [4.5, -14], [6.5, -20], [9, 0]]);
        line([-4.5, -23], [-6, -8], 0.8, rim);
        line([1.5, -36], [-0.5, -12], 0.8, rim);
      } else {
        poly([[0, -33], [5, -22], [3, -22], [7.5, -12], [4.5, -12], [9, 0], [-9, 0], [-4.5, -12], [-7.5, -12], [-3, -22], [-5, -22]]);
        for (const [a, y] of [[-3, -23], [-5, -13], [-7, -2]] as const) line([a, y], [0, y - 7], 0.9, rim);
      }
      break;
    case 'fungal':
      poly([[-2, 0], [-1.6, -22], [2, -22], [2.6, 0]]);
      poly([[-13, -20], [-11, -29], [-4, -34], [4, -34], [11, -29], [13.5, -20], [0, -23]]);
      line([-11, -29], [-4, -34], 1, rim);
      for (const [a, y] of [[-6, -26], [3, -29], [7, -24], [-1, -31]] as const) g.rect(...at(a, y), 2, 2, blend(c, glow, 0.55));
      break;
    case 'cathedral':
      if (i % 2 === 0) {
        poly([[-4, 0], [-4, -31], [-6, -33], [-6, -36], [6, -36], [6, -33], [4, -31], [4, 0]]);
        line([-3, -1], [-3, -30], 0.9, rim);
      } else {
        poly([[-11, 0], [-11, -26], [-8, -37], [0, -44], [8, -37], [11, -26], [11, 0]]);
        poly([[-7, 0], [-7, -25], [-5, -32], [0, -37], [5, -32], [7, -25], [7, 0]], blend(c, glow, 0.3));
        line([0, 0], [0, -36], 1.1);
        line([-7, -20], [7, -20], 1.1);
        line([-11, -26], [-8, -37], 0.9, rim);
      }
      break;
    case 'abyss':
      poly([[-6, 0], [-8, -15], [-3, -29], [1, -17], [4, -38], [8.5, -16], [7, 0]]);
      poly([[4, -38], [2, -17], [5, -10], [8.5, -16]], blend(c, glow, 0.35));
      line([-3, -29], [-6, -12], 0.9, rim);
      break;
  }
}

function buildGround(theme: ThemeId, w: number, h: number): Grid {
  const p = PALETTES[theme];
  const g = new Grid(w, h);
  const y0 = Math.round(h * HORIZON) + 3;
  const base = ink(p.ground);
  const rng = mulberry32(theme.length * 53 + 5);
  bands(g, y0 + 2, h, [blend(base, ink(p.glow), 0.16), base, blend(base, NIGHT, 0.22), blend(base, NIGHT, 0.45)]);
  for (let y = 0; y < y0 + 2; y++) for (let x = 0; x < w; x++) g.d[y * w + x] = 0;
  for (let x = 0; x < w; x++) {
    g.set(x, y0 + 1, blend(base, NIGHT, 0.5));
    g.set(x, y0 + 2, blend(base, ink(p.glow), 0.42));
  }
  const bright = blend(base, LIGHT, 0.2);
  const dark = blend(base, NIGHT, 0.5);
  for (let i = 0; i < w * 0.7; i++) {
    const x = Math.floor(rng() * w);
    const y = y0 + 5 + Math.floor(rng() * (h - y0 - 6));
    const n = rng();
    if (n < 0.45) {
      // 자갈
      const s = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < s + 1; k++) {
        g.set((x + k) % w, y, bright);
        g.set((x + k) % w, y + 1, dark);
      }
    } else if (n < 0.75) {
      // 갈라진 틈
      let cx = x;
      for (let k = 0; k < 4 + rng() * 7; k++) {
        g.set(cx % w, y + (k % 3 === 2 ? 1 : 0), dark);
        cx += 1;
      }
    } else {
      // 지역마다 다른 풀·얼음·버섯·재
      const c = blend(base, ink(p.glow), 0.35);
      g.set(x, y, c);
      g.set((x + 1) % w, y - 1, c);
      g.set((x + 2) % w, y, blend(c, NIGHT, 0.3));
    }
  }
  return g;
}

export interface Backdrop {
  sky: Grid;
  far: Grid;
  mid: Grid;
  ground: Grid;
}

/** 전투 배경 네 겹. w·h는 도트 수이고, 하늘을 뺀 세 겹은 가로로 두 배 길이라 이어 붙여 흘린다. */
export function buildBackdrop(theme: ThemeId, w: number, h: number): Backdrop {
  const p = PALETTES[theme];
  const horizon = Math.round(h * HORIZON) + 5;
  const wide = w * 2;
  const far = new Grid(wide, h);
  const low = ink(p.skyLow);
  const glow = ink(p.glow);
  ridge(far, horizon - h * 0.16, h * 0.085, 71, blend(ink(p.far), low, 0.42), blend(low, glow, 0.35), horizon);
  ridge(far, horizon - h * 0.07, h * 0.055, 137, ink(p.far), blend(ink(p.far), glow, 0.35), horizon);
  const mid = new Grid(wide, h);
  const rng = mulberry32(theme.length * 977 + 11);
  const c = ink(p.mid);
  const count = 10;
  for (let i = 0; i < count; i++) {
    const x = Math.round(((i + 0.2 + rng() * 0.6) / count) * wide);
    prop(mid, theme, i, x, horizon, (h / 131) * (0.8 + rng() * 0.5), rng() > 0.5 ? 1 : -1, c, blend(c, glow, 0.28), glow);
  }
  ridge(mid, horizon - 2, 2.2, 29, c, blend(c, glow, 0.2), horizon + 1);
  return { sky: buildSky(theme, w, h), far, mid, ground: buildGround(theme, wide, h) };
}

/** 진형 한 칸의 석판. 윗면·앞면이 있는 납작한 돌이고, 열마다 새김이 다르다. */
export function stoneTile(theme: ThemeId, w: number, h: number, column: 0 | 1 | 2, foe: boolean): Grid {
  const p = PALETTES[theme];
  const g = new Grid(w + 4, h + 3);
  const top = blend(ink(p.tile), foe ? ink('#7a2430') : ink('#fff0d0'), foe ? 0.3 : 0.06);
  const lite = blend(top, LIGHT, 0.32);
  const dim = blend(top, NIGHT, 0.24);
  const side = blend(top, NIGHT, 0.55);
  const lean = foe ? -1 : 1;
  for (let y = 0; y < h; y++) {
    const off = 2 + Math.round((0.5 - y / h) * 3) * lean;
    for (let x = 0; x < w; x++) {
      const edge = y === 0 || (lean > 0 ? x === 0 : x === w - 1);
      const far = y === h - 1 || (lean > 0 ? x === w - 1 : x === 0);
      g.set(off + x, y, edge ? lite : far ? dim : dither(x, y, 0.3) && y > h * 0.55 ? dim : top);
    }
    if (y === h - 1) {
      for (let x = 0; x < w; x++) {
        g.set(off + x, y + 1, side);
        g.set(off + x, y + 2, blend(side, NIGHT, 0.45));
      }
    }
  }
  // 이 빠진 모서리와 금
  for (const [x, y] of [[w - 2, 1], [3, h - 2], [Math.floor(w * 0.6), 3], [Math.floor(w * 0.6) + 1, 4], [Math.floor(w * 0.6) + 1, 5]] as const) g.set(x + 2, y, dim);
  // 전열 방패, 중열 십자, 후열 화살 새김
  const mark = blend(top, foe ? ink('#ff7a6a') : ink('#ffd98a'), 0.4);
  const cx = 2 + Math.floor(w / 2);
  const cy = Math.floor(h / 2);
  const marks: Record<0 | 1 | 2, readonly Pt[]> = {
    2: [[-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-2, 0], [2, 0], [-1, 1], [1, 1], [0, 2]],
    1: [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1], [-2, 0], [2, 0]],
    0: [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [1, -1], [1, 1]],
  };
  for (const [x, y] of marks[column]) g.set(cx + x * (foe ? -1 : 1), cy + y, mark);
  return g;
}
