import type { ThemeId } from '../data/stages';
import { mulberry32 } from '../lib/math';
import { blend, dither, Grid, ink, type Ink } from './pixel';
import { bakePixelSprite } from './pixelArtKit';
import { mirror, wide, type Rows } from './sheet';

export interface Palette {
  /** 하늘 위 → 가운데 → 지평선 */
  sky: readonly [string, string, string];
  moon: string;
  far: string;
  /** 기와와 나무의 실루엣, 달빛을 받는 테 */
  mid: string;
  rim: string;
  ground: string;
  tile: string;
  /** 반딧불 두 색 */
  motes: readonly [string, string];
  /** 떠다니는 입자의 세로 방향. -1 위로, 1 아래로 */
  drift: number;
}

export const PALETTES: Record<ThemeId, Palette> = {
  ash: { sky: ['#080C1A', '#172250', '#5a3a78'], moon: '#ffe6a4', far: '#25306a', mid: '#0f1530', rim: '#5a6cb8', ground: '#1c2850', tile: '#40589a', motes: ['#2CE6D8', '#FF7A3A'], drift: -0.6 },
  frost: { sky: ['#08101f', '#12385f', '#3f9ac0'], moon: '#e9fbff', far: '#235a86', mid: '#0c2038', rim: '#8fdcf4', ground: '#1f4a6c', tile: '#4f8fb8', motes: ['#D8FBFF', '#2CE6D8'], drift: 1 },
  fungal: { sky: ['#07141a', '#0f3a3c', '#3c8a5a'], moon: '#e6ffb4', far: '#1c5a4a', mid: '#0a211f', rim: '#7ade8a', ground: '#1a4038', tile: '#3f8068', motes: ['#A8F05A', '#2CE6D8'], drift: -0.5 },
  cathedral: { sky: ['#120c1e', '#3c2350', '#c8743c'], moon: '#ffd27a', far: '#5a3458', mid: '#1c1228', rim: '#f0a860', ground: '#3a2848', tile: '#7a5a7c', motes: ['#FFD24C', '#FF7A3A'], drift: -0.3 },
  abyss: { sky: ['#0a0618', '#2a1058', '#9a2a80'], moon: '#ff9ac8', far: '#401c74', mid: '#120828', rim: '#b06af0', ground: '#2a1650', tile: '#5c3a98', motes: ['#D48AFF', '#F42C56'], drift: -0.9 },
};

/** 지평선 높이 비율 */
export const HORIZON = 0.47;

const NIGHT = ink('#05070f');
const LIGHT = ink('#fff4d8');

// ── 원경과 중경의 매트릭스 ─────────────────────────────────────
// K 실루엣 · R 달빛 테 · T 기왓골 · E 단청 · L 불 켜진 창 · W 눈

/** 기와집. 처마 끝이 들려 있다 */
const HOUSE = mirror([
  '....................RRRR',
  '..................RRKKKK',
  '.................RKTKTKT',
  '...............RRKTKTKTK',
  '.............RRKTKTKTKTK',
  '.R.........RRKTKTKTKTKTK',
  'RKR.....RRRKTKTKTKTKTKTK',
  '.KKRRRRRKKTKTKTKTKTKTKTK',
  '..KKKKKKKKKKKKKKKKKKKKKK',
  '....EKEKEKEKEKEKEKEKEKEK',
  '......KKKKKKKKKKKKKKKKKK',
  '......KK.KLLKLLKK.KLLKLL',
  '......KK.KLLKLLKK.KLLKLL',
  '......KK.KKKKKKKK.KKKKKK',
  '......KK.KLLKLLKK.KLLKLL',
  '......KK.KLLKLLKK.KLLKLL',
  '......KKKKKKKKKKKKKKKKKK',
  '.....KKKKKKKKKKKKKKKKKKK',
]);

/** 물가의 정자 */
const PAVILION = mirror([
  '.............RR',
  '............RKK',
  '...........RKWK',
  '..........RKWWT',
  '........RRKWTKT',
  '.R....RRKWWKTKT',
  'RKRRRRKWWTKTKTK',
  '.KKKKKKKKKKKKKK',
  '...EKEKEKEKEKEK',
  '....KK......KK.',
  '....KK......KK.',
  '....KK......KK.',
  '....KK......KK.',
  '...KKKKKKKKKKKK',
  '...K.K.K.K.K.K.',
  '..KKKKKKKKKKKKK',
  '....KK......KK.',
  '....KK......KK.',
  '....KK......KK.',
]);

/** 대나무 숲 */
const BAMBOO: Rows = [
  '....R.....................',
  '....K....R........R.......',
  '..RRK....K...RR...K..R....',
  '.RKKKRR..K..RKK...K..K....',
  '....K.KR.KRR.K....KRRK....',
  '....R....KKK.K.RR.KKKK.R..',
  '....K..RRK...R.KKRK..K.K..',
  '..RRK.RKKR...K...KR..RRK..',
  '.RKKK....K..RK....K..KKK..',
  '....K....K.RKK.RR.K..K.K..',
  '....RRR..K...K.KKRR..K.R..',
  '....KKKR.R...R...KK..R.K..',
  '....K....K...K....K..K.K..',
  '.RR.K....KRR.K....K..K.KRR',
  'RKKRR....KKKRK....R..K.KKK',
  '...KK....K...K....K..K.K..',
  '....K....K...K..RRK..R.R..',
  '....R....R...R.RKKK..K.K..',
  '....K....K...K....K..K.K..',
  '....K....K...K....K..K.K..',
  '....K....K...K....R..K.K..',
  '....R....K...R....K..R.K..',
];

/** 갓이 큰 독버섯 */
const TOADSTOOL = mirror([
  '......RRRR',
  '....RRKKKK',
  '..RRKKLLKK',
  '.RKKKKLLKK',
  'RKKLKKKKKK',
  'KKKKKKKLLK',
  'KKKKKKKLLK',
  '.KKKKKKKKK',
  '...K.K.KKK',
  '.......RKK',
  '.......RKK',
  '.......RKK',
  '......RKKK',
  '......RKKK',
]);

/** 삼층 석탑과 법당 */
const PAGODA = mirror([
  '..........R',
  '..........R',
  '.........RK',
  '........RKK',
  '.....RRRKKK',
  '....KKKKKKK',
  '.......RKLL',
  '.......RKLL',
  '...R..RRKKK',
  '..RKRRKKKKK',
  '...KKKKKKKK',
  '......RKKKK',
  '......RKLLL',
  '......RKLLL',
  '.R...RRKKKK',
  'RKRRRKKKKKK',
  '.KKKKKKKKKK',
  '....RKKKKKK',
  '....RKKLLLL',
  '....RKKLLLL',
  '....RKKLLLL',
  '..RRKKKKKKK',
  '..KKKKKKKKK',
]);

/** 저승 어귀의 홍살문 */
const GATE = mirror([
  '...........R...R...R',
  '...R...R...K...K...K',
  '...K...K...K...K...K',
  '.RRKRRRKRRRKRRRKRRRK',
  '.EEEEEEEEEEEEEEEEEEE',
  '...K...K...K...K...K',
  '...K...K...K...K...K',
  '.EEEEEEEEEEEEEEEEEEE',
  '.....RKK............',
  '.....RKK............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....REE............',
  '.....RKK............',
  '....RKKK............',
]);

/** 마른 고목 */
const DEADTREE: Rows = [
  '..R........R....',
  '..K...R....K..R.',
  '..KR..K...RK..K.',
  '...K.RK...K..RK.',
  '.R.KRK..R.K.RK..',
  '.KR.KK..KRKRK...',
  '..KK.KR..KKK....',
  '...KKRKRRKK.....',
  '.....KKKKK......',
  '......RKK.......',
  '......RKK.......',
  '......RKK.......',
  '......RKKK......',
  '.....RKKKK......',
  '....RKKK.KK.....',
];

interface Prop {
  rows: Rows;
  /** 청사초롱을 매다는 자리(매트릭스 좌표) */
  hang?: readonly (readonly [number, number])[];
}

const PROPS: Record<ThemeId, readonly Prop[]> = {
  ash: [{ rows: HOUSE, hang: [[3, 9], [44, 9], [24, 10]] }, { rows: HOUSE, hang: [[4, 9], [43, 9]] }, { rows: DEADTREE, hang: [[11, 5]] }],
  frost: [{ rows: PAVILION, hang: [[2, 8], [27, 8]] }, { rows: DEADTREE }, { rows: HOUSE, hang: [[3, 9], [44, 9]] }],
  fungal: [{ rows: BAMBOO, hang: [[8, 10]] }, { rows: TOADSTOOL }, { rows: BAMBOO }, { rows: PAVILION, hang: [[2, 8], [27, 8]] }],
  cathedral: [{ rows: PAGODA, hang: [[1, 17], [20, 17]] }, { rows: HOUSE, hang: [[3, 9], [44, 9]] }, { rows: DEADTREE }],
  abyss: [{ rows: GATE, hang: [[10, 8], [29, 8]] }, { rows: DEADTREE, hang: [[2, 8]] }, { rows: PAGODA, hang: [[1, 17], [20, 17]] }],
};

// ── 하늘 ───────────────────────────────────────────────────
/** 색 여러 단계를 디더링으로 잇는 세로 띠 */
function bands(g: Grid, y0: number, y1: number, stops: readonly Ink[]): void {
  for (let y = y0; y < y1; y++) {
    const t = ((y - y0) / Math.max(1, y1 - y0)) * (stops.length - 1);
    const i = Math.min(stops.length - 2, Math.floor(t));
    const f = t - i;
    for (let x = 0; x < g.w; x++) g.d[y * g.w + x] = (dither(x, y, f) ? stops[i + 1] : stops[i]) ?? 0;
  }
}

/** 보름달의 얼룩. 방아 찧는 옥토끼처럼 보이게 놓는다 */
const MARIA: Rows = [
  '...............',
  '......dd.d.....',
  '......dd.d.....',
  '......dddd.....',
  '.....ddddd..d..',
  '....dddd....d..',
  '...ddddd...ddd.',
  '...dddddd..ddd.',
  '..dddddd...ddd.',
  '..ddddddd..ddd.',
  '...dd..dd......',
  '...............',
];

function buildSky(theme: ThemeId, w: number, h: number): Grid {
  const p = PALETTES[theme];
  const g = new Grid(w, h);
  const horizon = Math.round(h * HORIZON) + 4;
  const [top, mid, low] = p.sky.map(ink) as [Ink, Ink, Ink];
  const moon = ink(p.moon);
  bands(g, 0, horizon, [top, blend(top, mid, 0.55), mid, blend(mid, low, 0.5), low]);
  for (let y = horizon; y < h; y++) for (let x = 0; x < w; x++) g.d[y * w + x] = low;
  const rng = mulberry32(theme.length * 311 + 7);
  for (let i = 0; i < 40; i++) g.set(Math.floor(rng() * w), Math.floor(rng() * horizon * 0.7), blend(top, i % 5 ? moon : LIGHT, 0.35 + rng() * 0.6));

  // 큰 보름달. 가운데 위에 두어 양쪽 아이콘 열에 가리지 않는다.
  const r = Math.round(Math.min(13, Math.max(9, h * 0.135)));
  const cx = Math.round(w * 0.56);
  const cy = Math.round(horizon * 0.52);
  const face = blend(moon, LIGHT, 0.45);
  const dim = blend(moon, mid, 0.24);
  for (let y = -r * 3; y <= r * 3; y++) {
    for (let x = -r * 3; x <= r * 3; x++) {
      const d = Math.hypot(x, y);
      const [px, py] = [cx + x, cy + y];
      if (px < 0 || py < 0 || px >= w || py >= horizon) continue;
      if (d <= r + 0.35) g.d[py * w + px] = x + y > r * 0.95 ? dim : face;
      else if (dither(px, py, 0.5 * (1 - (d - r) / (r * 2)) ** 2)) g.d[py * w + px] = blend(g.get(px, py), moon, 0.42);
    }
  }
  MARIA.forEach((row, y) => [...row].forEach((ch, x) => {
    const [mx, my] = [cx - 7 + x, cy - 6 + y];
    if (ch === 'd' && Math.hypot(mx - cx, my - cy) < r - 1) g.set(mx, my, dim);
  }));

  // 달을 스치는 납작한 구름
  for (let i = 0; i < 5; i++) {
    const y = Math.round(horizon * (0.32 + i * 0.13));
    const x = i === 1 ? cx - r - 8 : rng() * w;
    const len = 16 + rng() * 26;
    const c = blend(i < 2 ? mid : low, i % 2 ? moon : top, i % 2 ? 0.2 : 0.35);
    for (let j = 0; j < 2; j++) for (let k = j ? 0 : 5; k < len - (j ? 0 : 7); k++) g.set((x + k) % w, y + j, c);
    for (let k = 3; k < len - 4; k += 2) g.set((x + k) % w, y + 2, c);
  }
  return g;
}

/** 가로로 이어 붙여도 끊기지 않는 능선 */
function ridge(g: Grid, base: number, amp: number, seed: number, c: Ink, rim: Ink, bottom: number): void {
  const rng = mulberry32(seed);
  const waves = [2, 3, 5, 9].map((f, i) => ({ f, a: amp / (i + 1.3), p: rng() * Math.PI * 2 }));
  const top = (x: number) => Math.round(waves.reduce((sum, o) => sum + Math.sin((x / g.w) * Math.PI * 2 * o.f + o.p) * o.a, base));
  for (let x = 0; x < g.w; x++) {
    const y0 = top(x);
    for (let y = y0; y < bottom; y++) g.set(x, y, y === y0 ? rim : dither(x, y, ((y - y0) / Math.max(1, bottom - y0)) * 0.6) ? blend(c, NIGHT, 0.25) : c);
  }
}

function buildGround(theme: ThemeId, w: number, h: number): Grid {
  const p = PALETTES[theme];
  const g = new Grid(w, h);
  const y0 = Math.round(h * HORIZON) + 2;
  const base = ink(p.ground);
  const rim = ink(p.rim);
  const rng = mulberry32(theme.length * 53 + 5);
  bands(g, y0 + 1, h, [blend(base, rim, 0.2), base, blend(base, NIGHT, 0.3), blend(base, NIGHT, 0.55)]);
  for (let y = 0; y < y0 + 1; y++) for (let x = 0; x < w; x++) g.d[y * w + x] = 0;
  // 마당 끝의 장대석
  for (let x = 0; x < w; x++) {
    g.set(x, y0, blend(base, rim, 0.75));
    g.set(x, y0 + 1, x % 12 === 0 ? blend(base, NIGHT, 0.6) : blend(base, rim, 0.35));
    g.set(x, y0 + 2, blend(base, NIGHT, 0.55));
  }
  const bright = blend(base, rim, 0.4);
  const dark = blend(base, NIGHT, 0.5);
  for (let i = 0; i < w * 0.55; i++) {
    const x = Math.floor(rng() * w);
    const y = y0 + 5 + Math.floor(rng() * (h - y0 - 6));
    const n = rng();
    if (n < 0.5) {
      g.set(x, y, bright);
      g.set((x + 1) % w, y, bright);
      g.set((x + 1) % w, y + 1, dark);
    } else if (n < 0.8) for (let k = 0; k < 3 + rng() * 5; k++) g.set((x + k) % w, y + (k % 3 === 2 ? 1 : 0), dark);
    else {
      const c = blend(base, ink(p.motes[0]), 0.4);
      g.set(x, y, c);
      g.set((x + 1) % w, y - 1, c);
      g.set((x + 2) % w, y, c);
    }
  }
  return g;
}

export interface Backdrop {
  sky: Grid;
  far: Grid;
  mid: Grid;
  ground: Grid;
  /** 중경에 매달린 청사초롱의 고리 자리 */
  lanterns: { x: number; y: number }[];
}

/** 전투 배경 네 겹. w·h는 도트 수이고, 하늘을 뺀 세 겹은 가로로 두 배 길이라 이어 붙여 흘린다. */
export function buildBackdrop(theme: ThemeId, w: number, h: number): Backdrop {
  const p = PALETTES[theme];
  const horizon = Math.round(h * HORIZON) + 3;
  const span = w * 2;
  const far = new Grid(span, h);
  const [, midSky, low] = p.sky.map(ink) as [Ink, Ink, Ink];
  const farInk = ink(p.far);
  ridge(far, horizon - h * 0.15, h * 0.06, 71, blend(farInk, midSky, 0.35), blend(low, ink(p.moon), 0.25), horizon);
  ridge(far, horizon - h * 0.065, h * 0.035, 137, farInk, blend(farInk, ink(p.rim), 0.4), horizon);

  const mid = new Grid(span, h);
  const lanterns: { x: number; y: number }[] = [];
  const c = ink(p.mid);
  const pal: Record<string, Ink> = {
    K: c, R: ink(p.rim), T: blend(c, ink(p.rim), 0.28), E: blend(c, ink('#D93829'), 0.62), L: ink('#FFB347'), W: ink('#e9fbff'),
  };
  const rng = mulberry32(theme.length * 977 + 11);
  const props = PROPS[theme];
  let x = 2;
  for (let i = 0; x < span - 8; i++) {
    const prop = props[i % props.length]!;
    const size = wide(prop.rows);
    // 이음매에 걸치는 마지막 것은 놓지 않는다.
    if (x + size > span) break;
    const y = horizon - prop.rows.length;
    mid.stamp(x, y, prop.rows, pal);
    for (const [hx, hy] of prop.hang ?? []) lanterns.push({ x: x + hx, y: y + hy });
    x += size + 4 + Math.floor(rng() * 14);
  }
  for (let i = 0; i < span; i++) {
    const n = Math.round(Math.sin(i * 0.31) + Math.sin(i * 0.83) * 0.8);
    for (let y = horizon - 2 - n; y < horizon + 1; y++) mid.set(i, y, y === horizon - 2 - n ? blend(c, ink(p.rim), 0.45) : c);
  }
  return { sky: buildSky(theme, w, h), far, mid, ground: buildGround(theme, span, h), lanterns };
}

// ── 청사초롱 ────────────────────────────────────────────────
const LANTERN: readonly Rows[] = [
  ['...T...', '..GGG..', '.RFFFR.', 'RFYYYFR', 'RYWWWYR', 'RFYYYFR', '.JFFFJ.', '..GGG..', '...R...', '...R...'],
  ['...T...', '...GGG.', '..RFFFR', '.RFYYYF', '.RYWWWY', '.RFYYYF', '..JFFFJ', '...GGG.', '....R..', '.....R.'],
];

/** 0 왼쪽으로, 1 곧게, 2 오른쪽으로 흔들린 초롱. 고리는 그림의 (4, 1)에 있다. */
export function lanternArt(sway: 0 | 1 | 2): HTMLCanvasElement {
  const lean = LANTERN[1]!;
  const rows = sway === 1 ? LANTERN[0]! : sway === 2 ? lean : lean.map((r) => [...r].reverse().join(''));
  return bakePixelSprite(`lantern:${sway}`, [...rows], { T: '#7a4c2a', G: '#D4A24C', R: '#C8301C', F: '#FF5722', Y: '#FFB347', W: '#FFF6CC', J: '#1FA89E' });
}

// ── 진형 타일 ───────────────────────────────────────────────
/** 열마다 새긴 오행 문양: 화(火), 금(金), 토(土). 장식일 뿐 효과는 없다 */
const MARKS: Record<0 | 1 | 2, { rows: Rows; color: string }> = {
  0: { rows: ['..X..', '.X.X.', 'X.X.X'], color: '#FF7A3A' },
  1: { rows: ['..X..', '.X.X.', '..X..'], color: '#FFC940' },
  2: { rows: ['XXXXX', 'X.X.X', 'XXXXX'], color: '#2CE6D8' },
};

/** 마당에 깐 청석 한 장. 윗면·앞면이 있고, 열마다 오행 문양을 새긴다. */
export function stoneTile(theme: ThemeId, w: number, h: number, column: 0 | 1 | 2, foe: boolean): Grid {
  const p = PALETTES[theme];
  const g = new Grid(w + 4, h + 2);
  const top = foe ? blend(ink(p.tile), ink('#8a2040'), 0.42) : ink(p.tile);
  const lite = blend(top, LIGHT, 0.35);
  const dim = blend(top, NIGHT, 0.28);
  const side = blend(top, NIGHT, 0.62);
  const lean = foe ? -1 : 1;
  for (let y = 0; y < h; y++) {
    const off = 2 + Math.round((0.5 - y / h) * 2) * lean;
    for (let x = 0; x < w; x++) g.set(off + x, y, y === 0 ? lite : y === h - 1 || x === (lean > 0 ? w - 1 : 0) ? dim : dither(x, y, 0.22) ? dim : top);
    if (y === h - 1) for (let x = 0; x < w; x++) g.set(off + x, y + 1, side);
  }
  const { rows, color } = MARKS[column];
  const mark = blend(top, ink(color), foe ? 0.35 : 0.62);
  g.stamp(2 + Math.floor((w - 5) / 2), Math.max(1, Math.floor((h - 3) / 2)), rows, { X: mark });
  return g;
}

/** bg_night의 돌마당 위에 얹는 청석 발판. 바닥 그림이 비치도록 옅게 깔고 테두리와 오행 문양만 또렷하게 새긴다. m은 도트 하나를 나눈 칸 수 */
export function stonePad(w: number, h: number, m: number, column: 0 | 1 | 2, foe: boolean): HTMLCanvasElement {
  const [W, H] = [Math.round(w * m), Math.round(h * m)];
  const slant = Math.round(H * 0.32);
  const out = document.createElement('canvas');
  out.width = W + slant;
  out.height = H + 1;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  const face = foe ? '214,120,132' : '142,178,232';
  for (let y = 0; y < H; y++) {
    const off = Math.round((1 - y / H) * slant);
    const x = foe ? slant - off : off;
    ctx.fillStyle = `rgba(${face},${y === 0 ? 0.62 : 0.16 + 0.1 * (y / H)})`;
    ctx.fillRect(x, y, W, 1);
    ctx.fillStyle = `rgba(${face},0.5)`;
    ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = 'rgba(4,7,18,0.55)';
    ctx.fillRect(x + W - 1, y, 1, 1);
  }
  ctx.fillStyle = 'rgba(4,7,18,0.5)';
  ctx.fillRect(foe ? slant : 0, H, W, 1);
  const { rows, color } = MARKS[column];
  ctx.globalAlpha = foe ? 0.4 : 0.7;
  ctx.fillStyle = color;
  const unit = Math.max(1, Math.round(H / 11));
  const [x0, y0] = [Math.round((out.width - 5 * unit) / 2), Math.round((H - rows.length * unit) / 2)];
  rows.forEach((row, j) => [...row].forEach((c, i) => c === 'X' && ctx.fillRect(x0 + i * unit, y0 + j * unit, unit, unit)));
  return out;
}
