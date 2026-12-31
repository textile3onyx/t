import type { HairStyle, HeadGear, HeroLook, WeaponKind } from '../data/heroes';
import { blend, Grid, ink, ramp, type Ink, type Pt, type Ramp } from './pixel';

/** 영웅 한 장의 크기와 발밑 좌표. 모든 자세가 같은 자리를 딛는다. */
export const HERO_BOX = { w: 100, h: 64, x: 40, y: 56 } as const;
const CX = HERO_BOX.x;
const FY = HERO_BOX.y;

export type PoseId =
  | 'idle0' | 'idle1' | 'idle2' | 'idle3' | 'walk0' | 'walk1' | 'walk2' | 'walk3'
  | 'wind0' | 'wind1' | 'smear0' | 'smear1' | 'follow' | 'hit';

/** 무기를 쓰는 몸짓. 검사·수호자는 베고, 투사는 찌르고, 책사는 뻗는다. */
export type Motion = 'slash' | 'thrust' | 'cast';

interface Pose {
  /** 상체와 머리의 이동(도트) */
  x: number;
  y: number;
  hx: number;
  hy: number;
  legs: 'stand' | 'step0' | 'step1' | 'step2' | 'step3' | 'brace' | 'lunge';
  /** 앞손(무기) 위치와 무기 각도. 0도는 위, 90도는 앞 */
  hand: Pt;
  angle: number;
  /** 뒷손 위치와 두 번째 무기 각도 */
  off: Pt;
  offAngle: number;
  /** 망토가 뒤로 날리는 정도 */
  wind: number;
  hurt?: boolean;
  /** 늘임·눌림. [가로, 세로, 기울기] */
  warp?: readonly [number, number, number];
}

const STAND: Omit<Pose, 'angle' | 'offAngle'> = { x: 0, y: 0, hx: 0, hy: 0, legs: 'stand', hand: [8, -9], off: [-7, -8], wind: 0 };

function poseOf(id: PoseId, motion: Motion, rest: number): Pose {
  const idle: Pose = { ...STAND, angle: rest, offAngle: rest - 34 };
  switch (id) {
    case 'idle0': return idle;
    case 'idle1': return { ...idle, hy: 1, wind: 1 };
    case 'idle2': return { ...idle, y: 1, hy: 1, hand: [8, -8], off: [-7, -7], angle: rest + 3, wind: 1 };
    case 'idle3': return { ...idle, y: 1, hand: [8, -8], off: [-7, -7], angle: rest + 3 };
    case 'walk0': return { ...idle, x: 1, hx: 1, legs: 'step0', hand: [9, -9], off: [-6, -8], wind: 2 };
    case 'walk1': return { ...idle, x: 1, hx: 1, y: -1, legs: 'step1', hand: [8, -10], angle: rest + 5, wind: 3 };
    case 'walk2': return { ...idle, x: 1, hx: 1, legs: 'step2', hand: [7, -9], off: [-5, -9], wind: 2 };
    case 'walk3': return { ...idle, x: 1, hx: 1, y: -1, legs: 'step3', hand: [8, -10], angle: rest + 5, wind: 3 };
    case 'hit': return { ...idle, x: -2, hx: -2, hy: 1, legs: 'brace', hand: [5, -8], angle: rest + 24, wind: -2, hurt: true };
    default:
  }
  if (motion === 'slash') {
    switch (id) {
      case 'wind0': return { ...idle, x: -1, hx: -1, y: 1, hy: 1, legs: 'brace', hand: [2, -18], angle: -34, off: [6, -13], offAngle: 20, wind: -1, warp: [1.05, 0.95, 0.06] };
      case 'wind1': return { ...idle, x: -2, hx: -1, y: 1, hy: 1, legs: 'brace', hand: [-6, -19], angle: -78, off: [6, -12], offAngle: 40, wind: -2, warp: [1.1, 0.92, 0.12] };
      case 'smear0': return { ...idle, x: 4, hx: 3, legs: 'lunge', hand: [12, -12], angle: 82, off: [-7, -12], offAngle: 110, wind: 6, warp: [1.2, 0.95, -0.16] };
      case 'smear1': return { ...idle, x: 4, hx: 3, y: 1, hy: 1, legs: 'lunge', hand: [12, -6], angle: 116, off: [-8, -11], offAngle: 130, wind: 7, warp: [1.14, 0.95, -0.1] };
      default: return { ...idle, x: 2, hx: 1, y: 1, hy: 1, legs: 'lunge', hand: [10, -5], angle: 128, off: [-7, -9], offAngle: 120, wind: 4 };
    }
  }
  if (motion === 'thrust') {
    switch (id) {
      case 'wind0': return { ...idle, x: -1, hx: -1, y: 1, hy: 1, legs: 'brace', hand: [-2, -11], angle: 74, off: [7, -11], offAngle: 60, wind: -1, warp: [1.05, 0.95, 0.06] };
      case 'wind1': return { ...idle, x: -2, hx: -2, y: 1, hy: 1, legs: 'brace', hand: [-7, -12], angle: 86, off: [8, -12], offAngle: 80, wind: -2, warp: [1.1, 0.92, 0.12] };
      case 'smear0': return { ...idle, x: 4, hx: 3, legs: 'lunge', hand: [15, -12], angle: 90, off: [-5, -11], offAngle: 86, wind: 7, warp: [1.2, 0.95, -0.16] };
      case 'smear1': return { ...idle, x: 4, hx: 3, legs: 'lunge', hand: [7, -10], angle: 84, off: [15, -13], offAngle: 90, wind: 6, warp: [1.2, 0.95, -0.12] };
      default: return { ...idle, x: 2, hx: 1, legs: 'lunge', hand: [12, -10], angle: 80, off: [-5, -9], offAngle: 70, wind: 4 };
    }
  }
  switch (id) {
    case 'wind0': return { ...idle, x: -1, hx: -1, y: 1, hy: 1, legs: 'brace', hand: [5, -15], angle: -8, off: [-7, -13], offAngle: -40, wind: 1, warp: [1.04, 0.96, 0.04] };
    case 'wind1': return { ...idle, x: -1, hx: -1, y: 1, hy: 1, legs: 'brace', hand: [2, -19], angle: -22, off: [-8, -18], offAngle: -60, wind: 2, warp: [1.08, 0.93, 0.1] };
    case 'smear0': return { ...idle, x: 3, hx: 2, legs: 'lunge', hand: [13, -13], angle: 66, off: [-7, -12], offAngle: -80, wind: 6, warp: [1.2, 0.95, -0.12] };
    case 'smear1': return { ...idle, x: 3, hx: 2, legs: 'lunge', hand: [13, -12], angle: 74, off: [-7, -11], offAngle: -80, wind: 7, warp: [1.14, 0.96, -0.1] };
    default: return { ...idle, x: 1, hx: 1, legs: 'stand', hand: [10, -10], angle: 50, wind: 3 };
  }
}

// ── 조각 ───────────────────────────────────────────────────
class Part extends Grid {
  constructor() {
    super(HERO_BOX.w, HERO_BOX.h);
  }

  /** 발밑 가운데를 원점으로 한 좌표 */
  p(pts: readonly Pt[], c: Ink): this {
    this.poly(pts.map(([x, y]) => [CX + x, FY + y] as const), c);
    return this;
  }

  r(x: number, y: number, w: number, h: number, c: Ink): this {
    this.rect(CX + x, FY + y, w, h, c);
    return this;
  }

  e(x: number, y: number, rx: number, ry: number, c: Ink): this {
    this.ellipse(CX + x, FY + y, rx, ry, c);
    return this;
  }

  l(x0: number, y0: number, x1: number, y1: number, c: Ink, t = 1): this {
    this.line(CX + x0, FY + y0, CX + x1, FY + y1, c, t);
    return this;
  }

  dot(x: number, y: number, c: Ink): this {
    this.set(CX + x, FY + y, c);
    return this;
  }
}

const WOOD = ramp('#7a5230');
const INKY = ink('#1c1016');
const WHITE = ink('#ffffff');

// ── 머리카락과 머리 장식 ───────────────────────────────────────
// 머리 그림은 모두 18칸 너비, 얼굴은 3~14칸·6~16줄에 놓인다. h 기본, H 밝게, L 어둡게.
const FACE = [
  '....ssssssssss....',
  '...ssssssssssss...',
  '...ssssssssssss...',
  '...ssssssssssss...',
  '...ssssssessses...',
  '...ssssssessses...',
  '...sssssbsssssb...',
  '....sssssssmss....',
  '.....ssssssss.....',
];

const HAIR: Record<HairStyle, readonly string[]> = {
  bald: [],
  short: [
    '......hhhhhh......',
    '....hhHHHhhhhh....',
    '...hhHhhhhhhhhh...',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhh.hhh.hh..',
    '..hhhh.h...h...h..',
    '..hhh.............',
    '..hhh.............',
    '...h..............',
  ],
  spiky: [
    '......h....h......',
    '..h..hhh..hhh.h...',
    '..hh.hhhhhhhhhh...',
    '..hhhhHHhhhhhhh.h.',
    '.hhhhHhhhhhhhhhhh.',
    'hhhhhhhhhhhhhhhhh.',
    '..hhhhhhhhhhhhhhh.',
    '.hhhhhh.hhh.hh.h..',
    'hhhhh.h..h...h....',
    '..hhh.............',
    '.hhh..............',
    '...h..............',
  ],
  long: [
    '......hhhhhh......',
    '....hhHHHhhhhh....',
    '...hhHHhhhhhhhh...',
    '..hhHhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhh.hhhhh..',
    '..hhhhh.h...h..h..',
    '..hhhh.........h..',
    '..hhhh............',
    '..hhhh............',
    '..hhhh............',
  ],
  ponytail: [
    '......hhhhhh......',
    '....hhHHHhhhhh....',
    '...hhHhhhhhhhhh...',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhh..hhhh..',
    '..hhhhh.h.....hh..',
    '..hhh..........h..',
    '..hh..............',
    '..hh..............',
  ],
  twin: [
    '......hhhhhh......',
    '....hhHHHhhhhh....',
    '...hhHhhhhhhhhh...',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhh.hh.hh.hhh..',
    '..hhh..........h..',
    '..hh...........h..',
    '..hh..............',
  ],
  bob: [
    '......hhhhhh......',
    '....hhHHHhhhhh....',
    '...hhHHhhhhhhhh...',
    '..hhHhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhhhhhhhhhhhh..',
    '..hhhhh.hhh.hhhh..',
    '..hhhhh......hhh..',
    '..hhhh........hh..',
    '..hhhh........hh..',
    '..hhhh............',
    '...hhh............',
  ],
  wild: [
    '.....h..hh..h.....',
    '..h.hhhhhhhhh..h..',
    '...hhhHHhhhhhhhh..',
    '.hhhhHhhhhhhhhhh..',
    '..hhhhhhhhhhhhhhh.',
    'hhhhhhhhhhhhhhhh..',
    '.hhhhhhhhhhhhhhhh.',
    '.hhhhhh.hhh.hhh...',
    'hhhhh.h..h...hh...',
    '.hhhhh............',
    'hhhhh.............',
    '.hhhh.............',
    '..hh..............',
  ],
};

interface Gear {
  rows: readonly string[];
  /** 얼굴 윗줄(6)에 맞춘 세로 위치 */
  y: number;
  x?: number;
  /** 앞머리를 덮는다 */
  covers?: boolean;
}

// m 금속, t 장식, g 빛, x 어둠
const GEAR: Partial<Record<HeadGear, Gear>> = {
  helm: {
    y: 1, covers: true, rows: [
      '......mmmmmm......',
      '....mmmmmmmmmm....',
      '...mmmmmmmmmmmm...',
      '..mmmmmmmmmmmmmm..',
      '..mmmmmmmmmmmmmm..',
      '..tttttttttttttt..',
      '..mmmm........mm..',
      '..mmmm............',
      '..mmmm............',
      '..mmmmm...........',
      '...mmmm...........',
    ],
  },
  hood: {
    y: 0, covers: true, rows: [
      '.......mmmm.......',
      '.....mmmmmmmm.....',
      '...mmmmmmmmmmmm...',
      '..mmmmmmmmmmmmmm..',
      '..mmmmmmmmmmmmmm..',
      '.mmmmmmmmmmmmmmm..',
      '.mmmmmxxxxxxxxmm..',
      '.mmmmx........mm..',
      '.mmmm.........tm..',
      '.mmmm.........t...',
      '.mmmmm............',
      '.mmmmmm...........',
      '..mmmmmmt.........',
    ],
  },
  crown: {
    y: 0, rows: [
      '...t...tt...t.....',
      '...m...mm...mm....',
      '...mm.mmmm.mmm....',
      '...mmmmggmmmmm....',
      '...tttttttttttt...',
    ],
  },
  horns: {
    y: -2, rows: [
      'm...............m.',
      'mm.............mm.',
      'mm.............mm.',
      '.mm...........mmm.',
      '.mmmm.......mmmm..',
      '..mmmm.....mmmm...',
      '....mm.....mm.....',
    ],
  },
  hornhelm: {
    y: -2, covers: true, rows: [
      't...............t.',
      'tt.............tt.',
      '.tt..mmmmmm...ttt.',
      '.tttmmmmmmmmttt...',
      '..ttmmmmmmmmmt....',
      '..mmmmmmmmmmmmmm..',
      '..mmmmmmmmmmmmmm..',
      '..mmmmmmmmmmmmmm..',
      '..tttttttttttttt..',
      '..mmmm...m....mm..',
      '..mmmm...m........',
      '..mmmm............',
      '..mmmmm...........',
    ],
  },
  witchhat: {
    y: -7, x: -3, covers: true, rows: [
      '....mmm.................',
      '...mmmmmm...............',
      '.....mmmmmm.............',
      '.......mmmmmm...........',
      '........mmmmmm..........',
      '.......mmmmmmmmm........',
      '.......mmmmmmmmmm.......',
      '......mmmmmmmmmmmm......',
      '......tttttgtttttt......',
      '.....mmmmmmmmmmmmmm.....',
      '..mmmmmmmmmmmmmmmmmmmm..',
      '.mmmmmmmmmmmmmmmmmmmmmm.',
    ],
  },
  mushroom: {
    y: -4, x: -2, covers: true, rows: [
      '.......mmmmmmmm.......',
      '.....mmmwwmmmmmmm.....',
      '...mmmmmwwwmmmmmmmm...',
      '..mmmmmmmwmmmmmwwmmm..',
      '.mmwwmmmmmmmmmmwwwmmm.',
      '.mmwwwmmmmmwwmmmwmmmm.',
      'mmmmwmmmmmmwwmmmmmmmmm',
      'mmmmmmmmmmmmmmmmmmmmmm',
      '.tttttttttttttttttttt.',
      '....tttttttttttttt....',
    ],
  },
  halo: {
    y: -4, rows: [
      '....ggggggggg.....',
      '..gg.........gg...',
      '...ggg.....ggg....',
      '......ggggg.......',
    ],
  },
  bandana: {
    y: 4, rows: [
      '..tttttttttttttt..',
      '.ttttttttttttttt..',
      't.tt..............',
      'tt................',
      '.t................',
    ],
  },
  antlers: {
    y: -7, x: -2, rows: [
      '..m......m...m......m.',
      '..m.m....m...m....m.m.',
      '..mm..m.mm...mm.m..mm.',
      '...mm.m.m.....m.m.mm..',
      '....mmmmm.....mmmmm...',
      '......mmm.....mmm.....',
      '.......mm.....mm......',
      '.......mm.....mm......',
      '........m.....m.......',
    ],
  },
  mask: {
    y: 11, rows: [
      '...xttttttttttt...',
      '....ttttttttttt...',
      '....tttttttttt....',
      '.....tttttttt.....',
    ],
  },
  circlet: {
    y: 4, rows: [
      '...........g......',
      '..mmmmmmmmgggmmm..',
      '...........g......',
    ],
  },
  ember: {
    y: -4, rows: [
      '........g.........',
      '.......gg.........',
      '......ggwg........',
      '.....tgwwgt.......',
      '......twwt........',
    ],
  },
  strawhat: {
    y: -2, x: -3, covers: true, rows: [
      '.........mmmmmm.........',
      '.......mmmmmmmmmm.......',
      '......mmmmmmmmmmmm......',
      '......tttttttttttt......',
      '...mmmmmmmmmmmmmmmmmm...',
      '.mmmmmmmmmmmmmmmmmmmmmm.',
      'mmmmmmmmmmmmmmmmmmmmmmmm',
    ],
  },
  goggles: {
    y: 3, rows: [
      '......tttt.tttt...',
      '..xxxxtggt.tggtx..',
      '..xxxxtggttttggtx.',
      '......tttt..ttt...',
    ],
  },
  visor: {
    y: 0, covers: true, rows: [
      '........tt........',
      '......mmttmm......',
      '....mmmmttmmmm....',
      '...mmmmmttmmmmm...',
      '..mmmmmmttmmmmmm..',
      '..mmmmmmmmmmmmmm..',
      '..mmmmmmmmmmmmmm..',
      '..mmmmmmmmmmmmmm..',
      '..mmmmxxxxxxxxxx..',
      '..mmmmxggxxxggxx..',
      '..mmmmmmmmmmmmmm..',
      '..mmmmmmxmxmxmmm..',
      '...mmmmmxmxmxmm...',
      '....mmmmmmmmmm....',
    ],
  },
  plume: {
    y: -4, x: -2, covers: true, rows: [
      '...tttttttt...........',
      '..tttttttttttt........',
      '.tttttt.tttttttt......',
      'ttttt....mmmmmmm......',
      'tttt...mmmmmmmmmmm....',
      'ttt..mmmmmmmmmmmmmm...',
      '.tt.mmmmmmmmmmmmmmmm..',
      '.t..mmmmmmmmmmmmmmmm..',
      '....mmmmmmmmmmmmmmmm..',
      '....tttttttttttttttt..',
      '....mmmm...m......mm..',
      '....mmmm...m..........',
      '....mmmm..............',
      '.....mmm..............',
    ],
  },
  tophat: {
    y: -7, x: -1, covers: true, rows: [
      '.....mmmmmmmmm......',
      '....mmmmmmmmmmm.....',
      '....mmmmmmmmmmm.....',
      '....mmmmmmmmmmm.....',
      '....mmmmmmmmmmm.....',
      '....mmmmmmmmmmm.....',
      '....tttttttgttt.....',
      '....tttttttgttt.....',
      '....mmmmmmmmmmmm....',
      '.mmmmmmmmmmmmmmmmmm.',
      '..mmmmmmmmmmmmmmmm..',
    ],
  },
};

// ── 무기 ───────────────────────────────────────────────────
interface Kit {
  blade: Ramp;
  trim: Ramp;
  glow: Ink;
  wood: Ramp;
  tier: number;
}

/** 손을 원점으로, 위쪽(-y)을 날 끝으로 그린 무기 하나를 돌려 찍는다. */
class Brush {
  private readonly s: number;
  private readonly c: number;

  constructor(readonly g: Part, private readonly x: number, private readonly y: number, angle: number) {
    this.s = Math.sin((angle * Math.PI) / 180);
    this.c = Math.cos((angle * Math.PI) / 180);
  }

  at(px: number, py: number): Pt {
    return [this.x + px * this.c - py * this.s, this.y + px * this.s + py * this.c];
  }

  poly(pts: readonly Pt[], c: Ink): void {
    this.g.p(pts.map(([a, b]) => this.at(a, b)), c);
  }

  line(x0: number, y0: number, x1: number, y1: number, c: Ink, t = 1): void {
    const [ax, ay] = this.at(x0, y0);
    const [bx, by] = this.at(x1, y1);
    this.g.l(ax, ay, bx, by, c, t);
  }

  ball(px: number, py: number, r: number, c: Ink, ry = r): void {
    const [ax, ay] = this.at(px, py);
    this.g.e(ax, ay, r, ry, c);
  }

  dot(px: number, py: number, c: Ink): void {
    const [ax, ay] = this.at(px, py);
    this.g.dot(ax, ay, c);
  }
}

const FLAME: readonly Ink[] = [ink('#ff5a1f'), ink('#ffb03a'), ink('#fff2b8')];

function flame(b: Brush, x: number, y: number, s: number): void {
  b.poly([[x - 2.2 * s, y], [x - 1.4 * s, y - 3 * s], [x, y - 6.5 * s], [x + 1.6 * s, y - 3 * s], [x + 2.2 * s, y]], FLAME[0] ?? 0);
  b.poly([[x - 1.2 * s, y], [x, y - 4.2 * s], [x + 1.3 * s, y]], FLAME[1] ?? 0);
  b.dot(x, y - 1, FLAME[2] ?? 0);
}

function drawWeapon(b: Brush, kind: WeaponKind, k: Kit): void {
  const { blade, trim, wood, glow } = k;
  const big = k.tier >= 4 ? 1 : 0;
  const pole = (top: number, bottom: number, t = 1.9) => b.line(0, bottom, 0, top, wood.base, t);
  const guard = (w: number, y = -3) => b.line(-w, y, w, y, trim.base, 1.9);
  switch (kind) {
    case 'dagger':
    case 'daggers':
      pole(-2, 2);
      guard(2.6);
      b.poly([[-1.6, -3], [1.6, -3], [1.6, -9 - big], [0, -13 - big], [-1.6, -9 - big]], blade.base);
      break;
    case 'sword':
      pole(-2, 3);
      guard(3.6 + big);
      b.dot(0, 4, trim.base);
      b.poly([[-1.8, -4], [1.8, -4], [1.8, -15 - big], [0, -19 - big], [-1.8, -15 - big]], blade.base);
      break;
    case 'greatsword':
      pole(-2, 6);
      guard(5.5 + big, -3.4);
      b.ball(0, 7, 1.2, trim.base);
      b.poly([[-2.8, -4], [2.8, -4], [3.2, -20], [0, -26 - big], [-3.2, -20]], blade.base);
      b.line(0, -6, 0, -19, trim.lo);
      break;
    case 'runeblade':
      pole(-2, 4);
      b.poly([[-5, -5], [0, -2], [5, -5], [2.4, -3], [0, -1], [-2.4, -3]], trim.base);
      guard(4.4);
      b.poly([[-2.2, -4], [2.2, -4], [2.6, -13], [1.6, -15], [2, -20], [-0.6, -24], [-2.2, -17]], blade.base);
      for (let i = 0; i < 5; i++) b.dot(i % 2 ? 0.8 : -0.4, -7 - i * 2.6, glow);
      break;
    case 'katana':
      pole(-2, 6);
      guard(2.2);
      b.poly([[-1.4, -4], [1.4, -4], [2.4, -13], [4.6, -23], [1.4, -18], [-0.4, -11]], blade.base);
      break;
    case 'rapier':
      pole(-2, 3);
      b.ball(0, -3, 2.6, trim.base, 1.8);
      b.line(0, -4, 0, -22, blade.base, 1.5);
      b.dot(0, -23, blade.hi);
      break;
    case 'spear':
      pole(-19, 11);
      b.poly([[-2.6, -20], [0, -28 - big], [2.6, -20], [0, -17.5]], blade.base);
      b.line(-2, -18, 2, -18, trim.base, 1.6);
      break;
    case 'lance':
      pole(-2, 7, 2.4);
      b.poly([[-3.8, -4], [3.8, -4], [1.2, -20], [0, -31], [-1.2, -20]], blade.base);
      b.line(-4.6, -3.4, 4.6, -3.4, trim.base, 2.6);
      b.line(-1.6, -12, 1.6, -13, trim.base);
      break;
    case 'trident':
      pole(-18, 11);
      b.line(-4.4, -19, 4.4, -19, trim.base, 1.9);
      b.line(-4.4, -19, -4.4, -26, blade.base, 1.8);
      b.line(4.4, -19, 4.4, -26, blade.base, 1.8);
      b.line(0, -18, 0, -29, blade.base, 1.9);
      break;
    case 'halberd':
      pole(-24, 11);
      b.poly([[1, -23], [6, -25], [7.6, -19], [6, -13], [1, -16]], blade.base);
      b.poly([[-1.6, -23], [0, -30], [1.6, -23]], blade.base);
      b.line(-4, -19, -1, -19, blade.base, 1.8);
      break;
    case 'harpoon':
      pole(-20, 10);
      b.poly([[-3.6, -18], [0, -28], [3.6, -18], [1, -20], [-1, -20]], blade.base);
      b.line(-1.6, -8, 1.6, -9, trim.base, 1.4);
      b.line(-1.6, -5, 1.6, -6, trim.base, 1.4);
      break;
    case 'mace':
      pole(-11, 4);
      b.ball(0, -14, 3.6, blade.base);
      for (const [x, y] of [[-5, -14], [5, -14], [0, -19], [-3.4, -17.6], [3.4, -17.6]] as const) b.dot(x, y, trim.base);
      b.line(-2, -10, 2, -10, trim.base, 1.6);
      break;
    case 'hammer':
      pole(-16, 6);
      b.poly([[-6, -22], [6, -22], [6, -14.4], [-6, -14.4]], blade.base);
      b.line(-6, -18, 6, -18, trim.base, 1.8);
      break;
    case 'axes':
    case 'woodaxe':
      pole(-17, 6);
      b.poly([[1, -17], [6.6, -19], [7.6, -13.5], [6, -8.4], [1, -11]], blade.base);
      if (kind === 'axes') b.poly([[-1, -17], [-6.6, -19], [-7.6, -13.5], [-6, -8.4], [-1, -11]], blade.base);
      b.line(0, -10, 0, -18, trim.base, 1.8);
      break;
    case 'scythe':
      pole(-22, 11);
      b.poly([[-1, -23], [6, -24], [12, -20], [15, -13], [10, -17.5], [5, -20], [-1, -20]], blade.base);
      break;
    case 'staff':
      pole(-17, 11);
      b.line(-3, -17, 3, -17, trim.base, 1.7);
      b.line(-3.4, -17, -4, -22, trim.base, 1.4);
      b.line(3.4, -17, 4, -22, trim.base, 1.4);
      b.ball(0, -21, 2.6, blade.base);
      b.dot(-1, -22, WHITE);
      break;
    case 'orb':
      b.ball(1, -7, 4.2, blade.base);
      b.dot(-1, -9, WHITE);
      b.dot(0, -9, WHITE);
      b.ball(1, -1.6, 3, trim.base, 1);
      break;
    case 'book':
      b.poly([[-4.4, -9], [4.4, -9], [4.4, 1], [-4.4, 1]], blade.base);
      b.line(-3.6, -9, -3.6, 1, trim.base, 1.6);
      b.ball(1, -4, 1.4, trim.base);
      b.line(4.6, -8, 4.6, 0, ink('#fff4da'));
      break;
    case 'candle':
      b.poly([[-1.9, -10], [1.9, -10], [1.9, -1], [-1.9, -1]], ramp('#efe6cf').base);
      b.line(-3.6, -0.6, 3.6, -0.6, trim.base, 1.9);
      flame(b, 0, -10, 1);
      break;
    case 'match':
      b.line(0, 9, 0, -15, ramp('#d9b47a').base, 2.4);
      b.ball(0, -17, 2.4, ink('#c4362a'), 3);
      flame(b, 0, -18, 1.25);
      break;
    case 'poker':
      b.line(0, 5, 0, -16, ramp('#5b5560').base, 1.9);
      b.line(0, -10, 3.6, -13, ramp('#5b5560').base, 1.7);
      b.line(0, -15, 0, -21, FLAME[0] ?? 0, 2);
      b.line(0, -18, 0, -21, FLAME[1] ?? 0);
      break;
    case 'bomb':
      b.ball(1, -5, 4.6, ramp('#3f3a4a').base);
      b.line(1, -10, 3, -13, ink('#d9b47a'), 1.4);
      b.dot(3, -14, FLAME[1] ?? 0);
      b.dot(4, -15, FLAME[2] ?? 0);
      b.dot(-1, -7, WHITE);
      break;
    case 'bucket':
      b.poly([[-5, -7], [5, -7], [3.8, 2], [-3.8, 2]], blade.base);
      b.line(-4.6, -5, 4.6, -5, trim.base, 1.4);
      b.line(-4, -7.4, 4, -7.4, ink('#7ad4ff'), 1.4);
      break;
    case 'shovel':
      pole(-15, 9);
      b.poly([[-3.8, -15], [3.8, -15], [3.8, -21], [0, -26], [-3.8, -21]], ramp('#a7adb5').base);
      break;
    case 'flail':
      pole(-9, 5);
      b.line(0, -10, 4, -14, trim.base);
      b.line(4, -14, 6, -13, trim.base);
      b.ball(8, -13, 4, blade.base);
      for (const [x, y] of [[8, -18.4], [13, -13], [8, -7.8], [4.4, -16.6], [11.8, -16.8]] as const) b.dot(x, y, trim.base);
      break;
    case 'fists':
      b.ball(0, -0.6, 3.6, blade.base, 3.2);
      b.line(-3, 1.6, 3, 1.6, trim.base, 1.7);
      break;
    case 'towershield':
      break;
    default:
  }
}

function drawShield(g: Part, x: number, y: number, k: Kit): void {
  const { blade, trim } = k;
  g.p([[x - 5, y - 8], [x, y - 9.6], [x + 5, y - 8], [x + 5, y + 3], [x, y + 9], [x - 5, y + 3]], trim.base);
  g.p([[x - 3.4, y - 6.6], [x, y - 7.8], [x + 3.4, y - 6.6], [x + 3.4, y + 2.4], [x, y + 6.8], [x - 3.4, y + 2.4]], blade.base);
  g.l(x, y - 5, x, y + 4, trim.base, 1.7);
  g.l(x - 2.4, y - 2, x + 2.4, y - 2, trim.base, 1.7);
}

/** 가만히 섰을 때 무기를 드는 각도 */
export function restAngle(kind: WeaponKind): number {
  switch (kind) {
    case 'greatsword': case 'hammer': return 27;
    case 'staff': case 'spear': case 'halberd': case 'trident': case 'harpoon': case 'scythe': case 'match': case 'shovel': return 7;
    case 'lance': return 26;
    case 'orb': case 'book': case 'candle': case 'bomb': case 'bucket': case 'fists': case 'towershield': return 0;
    default: return 32;
  }
}

const DUAL: ReadonlySet<WeaponKind> = new Set(['daggers', 'fists']);

// ── 조립 ───────────────────────────────────────────────────
function drawBack(look: HeroLook, p: Pose, k: Kit): Part[] {
  const parts: Part[] = [];
  const x = p.x;
  const y = p.y;
  if (look.back === 'wings') {
    const g = new Part();
    const r = ramp(look.capeTrim ?? look.trim);
    const lift = p.wind * 0.7;
    for (const [i, len] of [[0, 17], [1, 14], [2, 10]] as const) {
      const a = -0.95 + i * 0.48 + lift * 0.05;
      const tipX = x - 4 - Math.cos(a) * len;
      const tipY = y - 15 + Math.sin(a) * len;
      g.p([[x - 2, y - 17 + i * 2], [tipX, tipY], [tipX + 1.6, tipY + 4.4], [x - 2, y - 11 + i * 2]], r.base);
    }
    g.shade(r, 1, 1);
    parts.push(g);
  } else if (look.back === 'banner') {
    const g = new Part();
    const cloth = ramp(look.trim);
    g.l(x - 6, y - 8, x - 9, y - 38, WOOD.base, 1.7);
    g.p([[x - 9, y - 38], [x - 22 - p.wind, y - 36], [x - 19 - p.wind, y - 32], [x - 22 - p.wind, y - 27], [x - 8.4, y - 27]], cloth.base);
    g.shade(cloth, 1, 2);
    parts.push(g);
  } else if (look.back === 'quiver') {
    const g = new Part();
    g.p([[x - 9, y - 18], [x - 5, y - 19], [x - 3, y - 8], [x - 6, y - 7]], WOOD.base);
    for (const i of [0, 1, 2]) g.l(x - 9 + i * 1.8, y - 19, x - 11 + i * 1.8, y - 24, i === 1 ? ink('#e8dcc4') : k.trim.base);
    g.shade(WOOD, 1, 1);
    parts.push(g);
  } else if (look.back === 'pack') {
    const g = new Part();
    const r = ramp('#8a6a44');
    g.p([[x - 11, y - 16], [x - 4, y - 17], [x - 4, y - 6], [x - 11, y - 6]], r.base);
    g.r(x - 12, y - 19, 8, 3, k.trim.base);
    g.shade(r, 1, 2);
    parts.push(g);
  }
  if (look.cape) {
    const g = new Part();
    const r = ramp(look.cape);
    const w = p.wind;
    const wide = look.mail === 'mantle' ? 3 : 0;
    const hem = look.mail === 'mantle' ? -1 : -3;
    g.p([[x - 4, y - 16], [x + 3, y - 16], [x + 1, y + hem], [x - 9 - wide - w * 1.4, y + hem - Math.max(0, w)], [x - 8 - wide - w, y - 7 - Math.max(0, w) * 0.6]], r.base);
    g.shade(r, 1, 2);
    if (look.capeTrim) g.l(x - 9 - wide - w * 1.4, y + hem - Math.max(0, w), x + 1, y + hem, ink(look.capeTrim), 1.6);
    parts.push(g);
  }
  return parts;
}

function drawLegs(look: HeroLook, p: Pose): Part {
  const g = new Part();
  const cloth = ramp(look.robe ? look.armor : blendHex(look.armor));
  const boot = ramp(look.metal && (look.bulky || look.mail) ? look.metal : '#4a3228');
  const w = look.bulky ? 4 : 3;
  // [왼발 x, 들림, 오른발 x, 들림]
  const step: Record<Pose['legs'], readonly [number, number, number, number]> = {
    stand: [-4, 0, 1, 0], step0: [-6, 0, 3, 1], step1: [-3, 0, 0, 2], step2: [-1, 1, -4, 0], step3: [0, 2, -3, 0], brace: [-6, 0, 2, 0], lunge: [-8, 0, 7, 0],
  };
  const [lx, lu, rx, ru] = step[p.legs];
  for (const [fx, up] of [[lx, lu], [rx, ru]] as const) {
    const hip = fx < 0 ? -3 : 0;
    g.p([[p.x + hip - 0.5, p.y - 8], [p.x + hip + w - 0.5, p.y - 8], [fx + w, -2 - up], [fx, -2 - up]], cloth.base);
    g.r(fx, -3 - up, w + 1, 3, boot.base);
  }
  g.shade(cloth, 0, 1);
  g.shade(boot, 1, 1);
  return g;
}

const blended = new Map<string, string>();
/** 갑옷보다 한 톤 어두운 바지 색 */
function blendHex(hex: string): string {
  const hit = blended.get(hex);
  if (hit) return hit;
  const n = blend(ink(hex), ink('#1a1220'), 0.38);
  const out = `#${[n & 255, (n >>> 8) & 255, (n >>> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  blended.set(hex, out);
  return out;
}

function drawTorso(look: HeroLook, p: Pose): Part {
  const g = new Part();
  const r = ramp(look.armor);
  const t = ramp(look.trim);
  const m = ramp(look.metal ?? look.trim);
  const { x, y } = p;
  const half = look.bulky ? 6.6 : 5;
  if (look.robe) {
    const flare = 6.5 + Math.abs(p.wind) * 0.3;
    g.p([[x - half, y - 16], [x + half, y - 16], [x + half - 0.6, y - 9], [flare + x * 0.4, -1], [-flare - p.wind * 0.6, -1], [x - half + 0.6, y - 9]], r.base);
    g.shade(r, 1, 2);
    g.l(-flare - p.wind * 0.6, -2, flare + x * 0.4, -2, t.base, 1.7);
    g.l(x + 1, y - 15, x + 1, -3, t.base);
    g.r(x - half + 1, y - 9, half * 2 - 2, 2, t.base);
    g.shade(t, 0, 1);
    return g;
  }
  g.p([[x - half, y - 16], [x + half, y - 16], [x + half, y - 11], [x + half - 1, y - 6], [x - half + 1, y - 6], [x - half, y - 11]], r.base);
  g.shade(r, 1, 2);
  const mail = look.mail;
  if (mail === 'chain') {
    for (let j = -15; j < -8; j++) for (let i = -4; i <= 4; i++) if ((i + j) & 1) g.dot(x + i, y + j, m.lo);
  } else if (mail === 'scale') {
    for (let j = 0; j < 4; j++) for (let i = -2; i <= 2; i++) g.dot(x + i * 2 + (j & 1), y - 14 + j * 2, m.hi);
  } else if (mail === 'plate' || look.bulky) {
    g.p([[x - 3, y - 15], [x + 4, y - 15], [x + 3, y - 10], [x - 2, y - 10]], m.base);
    g.shade(m, 1, 1);
  } else {
    g.l(x - 3, y - 15, x + 3, y - 9, t.base);
    g.dot(x + 1, y - 12, t.hi);
  }
  g.r(x - half + 1, y - 8, half * 2 - 1, 2, t.base);
  g.dot(x + 1, y - 8, t.hi);
  g.dot(x + 1, y - 7, WHITE);
  if ((look.armorTier ?? 0) >= 4) {
    g.dot(x + 1, y - 13, ink(look.capeTrim ?? look.trim));
    g.dot(x + 1, y - 12, WHITE);
  }
  return g;
}

/** 어깨에서 손까지. 손은 살색이거나 장갑색 */
function drawArm(look: HeroLook, from: Pt, to: Pt): Part {
  const g = new Part();
  const r = ramp(look.armor);
  g.l(from[0], from[1], to[0], to[1], r.base, look.bulky ? 3.6 : 2.8);
  g.shade(r, 1, 1);
  const hand = ramp(look.mail ? (look.metal ?? look.skin) : look.skin);
  g.r(to[0] - 1, to[1] - 1, 3, 3, hand.base);
  g.dot(to[0] - 1, to[1] - 1, hand.hi);
  return g;
}

function drawPauldron(look: HeroLook, x: number, y: number): Part | null {
  if (!look.bulky && !look.mail && !look.metal) return null;
  const g = new Part();
  const r = ramp(look.mail === 'mantle' ? (look.cape ?? look.armor) : (look.metal ?? look.trim));
  const s = look.bulky ? 3.3 : 2.3;
  g.e(x, y, s, s * 0.85, r.base);
  g.shade(r, 1, 1);
  if ((look.armorTier ?? 0) >= 3) g.l(x - s, y - 1, x - s - 1, y - 3, ink(look.trim), 1.4);
  return g;
}

const HX = CX - 9;

function drawHead(look: HeroLook, p: Pose, eye: Ink): Part {
  const g = new Part();
  const x = HX + p.x + p.hx;
  const y = FY - 32 + p.y + p.hy;
  const skin = ramp(look.skin);
  g.stamp(x, y + 6, FACE, { s: skin.base, e: skin.base, b: skin.base, m: skin.base });
  g.shade(skin, 0, 2);
  // 눈, 볼, 입
  const ey = y + 10;
  if (p.hurt) {
    for (const ex of [8, 12]) {
      g.set(x + ex, ey, INKY);
      g.set(x + ex + 1, ey + 1, INKY);
      g.set(x + ex, ey + 2, INKY);
    }
  } else {
    for (const ex of [9, 13]) {
      g.set(x + ex, ey, INKY);
      g.set(x + ex, ey + 1, eye);
      g.set(x + ex - 1, ey, ink('#fff8ee'));
    }
    g.set(x + 10, ey + 3, skin.lo);
    g.set(x + 11, ey + 3, skin.lo);
  }
  g.set(x + 8, ey + 2, blend(skin.base, ink('#ff6a5a'), 0.4));
  if (look.beard) {
    const b = ramp(look.beard);
    g.stamp(x, y + 13, ['...hhhhhh.hhhh....', '....hhhhhhhhhh....', '.....hhhhhhhh.....', '......hhhhhh......', '.......hhh........'], { h: b.base });
    g.shade(b, 1, 1);
  }
  const gear = GEAR[look.head];
  const hair = ramp(look.hair);
  let rows = HAIR[look.hairStyle];
  // 투구 밑으로는 옆머리만 보인다.
  if (gear?.covers) rows = rows.map((row, i) => (i < rows.length - 6 ? row.replace(/[hHL]/g, '.') : row));
  if (rows.length > 0) {
    const top = y + 6 - (look.hairStyle === 'spiky' || look.hairStyle === 'wild' ? 5 : 4) + 1;
    g.stamp(x, top, rows, { h: hair.base, H: hair.base, L: hair.lo });
    g.shade(hair, 1, 1);
    g.stamp(x, top, rows, { H: hair.hi });
  }
  if (gear) {
    const own = look.headMetal !== undefined;
    const metal = ramp(look.headMetal ?? gearColor(look));
    const trim = ramp(own ? (look.headTrim ?? look.trim) : gearTrim(look));
    const glow = look.head === 'ember' ? ink('#ff8a2a') : look.head === 'halo' ? ink('#ffe58a') : look.glow ? ink(look.glow) : ink('#ffd36a');
    const lens = look.head === 'goggles' ? ink('#8fe4ff') : look.head === 'visor' ? ink('#ff5a4a') : glow;
    g.stamp(x + (gear.x ?? 0), y + gear.y, gear.rows, { m: metal.base, t: trim.base, g: lens, x: metal.deep, w: look.head === 'ember' ? ink('#fff2b8') : ink('#f6ead2') });
    g.shade(metal, 1, 2);
    g.shade(trim, 1, 1);
  }
  return g;
}

function gearColor(look: HeroLook): string {
  switch (look.head) {
    case 'strawhat': return '#d8b56a';
    case 'antlers': return '#8a6a48';
    case 'horns': return '#e6d9c0';
    case 'mushroom': return look.metal ?? '#d65a4a';
    case 'witchhat': case 'tophat': return look.armor;
    case 'hood': return look.cape ?? look.armor;
    default: return look.metal ?? '#b8bcc4';
  }
}

function gearTrim(look: HeroLook): string {
  if (look.head === 'mask') return look.cape ?? '#3a3342';
  if (look.head === 'mushroom') return '#f0e2bf';
  if (look.head === 'ember') return '#ff5a1f';
  return look.trim;
}

/** 머리 뒤로 늘어지는 머리카락 */
function drawBackHair(look: HeroLook, p: Pose): Part | null {
  const g = new Part();
  const r = ramp(look.hair);
  const x = p.x + p.hx;
  const y = p.y + p.hy;
  const w = p.wind;
  if (look.hairStyle === 'long') g.p([[x - 7, y - 25], [x + 2, y - 25], [x, y - 10], [x - 6 - w, y - 7], [x - 9 - w, y - 9]], r.base);
  else if (look.hairStyle === 'ponytail') g.p([[x - 5, y - 27], [x - 9, y - 26], [x - 13 - w, y - 18], [x - 11 - w, y - 11], [x - 9, y - 17], [x - 6, y - 22]], r.base);
  else if (look.hairStyle === 'twin') {
    g.p([[x - 6, y - 24], [x - 10 - w, y - 21], [x - 11 - w, y - 12], [x - 7 - w, y - 13], [x - 5, y - 19]], r.base);
    g.p([[x + 6, y - 22], [x + 9, y - 19], [x + 8, y - 13], [x + 5, y - 15]], r.base);
  } else return null;
  return g.shade(r, 1, 2) as Part;
}

const EYES: Record<string, Ink> = { fire: ink('#c4461e'), water: ink('#2f78b8'), nature: ink('#3f7a34'), light: ink('#a8761c'), dark: ink('#7a3fc0') };

/**
 * 한 자세를 그린다. 조각마다 외곽선을 두른 뒤 뒤에서부터 겹친다.
 * onlyWeapon이면 무기만 남긴다. 강화 단계에 따른 무기 빛의 본이 된다.
 */
export function drawHero(look: HeroLook, pose: PoseId, motion: Motion, element: string, onlyWeapon = false): Grid {
  const p = poseOf(pose, motion, restAngle(look.weapon));
  const metal = look.metal ?? '#b8bcc4';
  const blade = ramp(look.bladeMetal ?? metal);
  const kit: Kit = { blade, trim: ramp(look.bladeTrim ?? look.trim), glow: ink(look.glow ?? '#ffe9a8'), wood: WOOD, tier: look.bladeTier ?? 0 };
  const out = new Grid(HERO_BOX.w, HERO_BOX.h);
  const put = (g: Part | null) => {
    if (g) out.draw(g.outline(), 0, 0);
  };
  const hand: Pt = [p.hand[0] + p.x, p.hand[1] + p.y];
  const off: Pt = [p.off[0] + p.x, p.off[1] + p.y];
  const weapon = (at: Pt, angle: number): Part => {
    const g = new Part();
    if (look.weapon === 'towershield') drawShield(g, at[0] + 1, at[1] - 1, kit);
    else drawWeapon(new Brush(g, at[0] + 0.5, at[1] + 0.5, angle), look.weapon, kit);
    for (const r of [kit.blade, kit.trim, WOOD]) g.shade(r, 1, 1);
    return g;
  };
  if (onlyWeapon) {
    put(weapon(hand, p.angle));
    return p.warp ? out.resample(p.warp[0], p.warp[1], p.warp[2], CX, FY) : out;
  }
  for (const g of drawBack(look, p, kit)) put(g);
  put(drawBackHair(look, p));
  const shoulder = look.bulky ? 6 : 4.5;
  if (DUAL.has(look.weapon)) put(weapon(off, p.offAngle));
  put(drawLegs(look, p));
  const front: Pt = [p.x + shoulder, p.y - 14];
  const rear: Pt = [p.x - shoulder, p.y - 14];
  // 무기를 몸 뒤로 넘긴 자세에서는 팔과 무기를 머리 뒤에 둔다.
  const behind = hand[0] < 1;
  const slung = behind || p.angle < -20;
  if (slung) put(weapon(hand, p.angle));
  if (behind) put(drawArm(look, front, hand));
  put(drawTorso(look, p));
  put(drawArm(look, rear, off));
  put(drawPauldron(look, p.x - shoulder - 0.5, p.y - 14.5));
  put(drawHead(look, p, EYES[element] ?? INKY));
  if (!behind) {
    put(drawArm(look, front, hand));
    if (!slung) put(weapon(hand, p.angle));
    // 손가락이 자루를 감싼다
    if (look.weapon !== 'towershield' && look.weapon !== 'fists') {
      const g = new Part();
      const skin = ramp(look.mail ? (look.metal ?? look.skin) : look.skin);
      g.r(hand[0], hand[1] - 1, 2, 3, skin.base);
      out.draw(g, 0, 0);
    }
  }
  return p.warp ? out.resample(p.warp[0], p.warp[1], p.warp[2], CX, FY) : out;
}
