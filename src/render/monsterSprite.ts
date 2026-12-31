import type { MonsterShape } from '../data/monsters';
import { blend, Grid, ink, ramp, type Ink, type Pt, type Ramp } from './pixel';

export type BeastPose = 'idle0' | 'idle1' | 'idle2' | 'idle3' | 'wind' | 'smear' | 'follow' | 'hit';

/** 크기에 맞춰 처음부터 다시 찍는다. 작은 그림을 늘리지 않으므로 보스도 도트 크기가 같다. */
export function beastBox(size: number): { w: number; h: number; x: number; y: number } {
  const w = Math.ceil(98 * size);
  const h = Math.ceil(54 * size) + 8;
  return { w, h, x: Math.round(w * 0.47), y: h - 5 };
}

interface Move {
  /** 숨쉬기(0~1), 날개나 망토의 흔들림(-1~1), 앞발·무기를 든 정도(-1 뒤로 젖힘, 1 내리침) */
  breath: number;
  flap: number;
  arm: number;
  warp?: readonly [number, number, number];
}

const MOVES: Record<BeastPose, Move> = {
  idle0: { breath: 0, flap: -1, arm: 0 },
  idle1: { breath: 0.5, flap: 0, arm: 0 },
  idle2: { breath: 1, flap: 1, arm: 0 },
  idle3: { breath: 0.5, flap: 0, arm: 0 },
  wind: { breath: 1, flap: -1, arm: -1, warp: [1.08, 0.92, 0.12] },
  smear: { breath: 0, flap: 1, arm: 1, warp: [1.2, 0.94, -0.16] },
  follow: { breath: 0.5, flap: 0.5, arm: 0.7 },
  hit: { breath: 0.5, flap: 1, arm: 0, warp: [0.98, 0.97, 0.14] },
};

const DARK = ink('#140b14');
const WHITE = ink('#fff8ea');
const BONE = ramp('#d9cfb8');
const FIRE: readonly Ink[] = [ink('#d8371a'), ink('#ff8a2a'), ink('#ffd15a'), ink('#fff5c8')];

/** 영웅 키(29도트)를 1로 본 좌표로 그리는 조각 */
class Part extends Grid {
  constructor(private readonly s: number, private readonly ox: number, private readonly oy: number, w: number, h: number) {
    super(w, h);
  }

  p(pts: readonly Pt[], c: Ink): this {
    this.poly(pts.map(([x, y]) => [this.ox + x * this.s, this.oy + y * this.s] as const), c);
    return this;
  }

  e(x: number, y: number, rx: number, ry: number, c: Ink): this {
    this.ellipse(this.ox + x * this.s, this.oy + y * this.s, rx * this.s, ry * this.s, c);
    return this;
  }

  l(x0: number, y0: number, x1: number, y1: number, c: Ink, t = 1): this {
    this.line(this.ox + x0 * this.s, this.oy + y0 * this.s, this.ox + x1 * this.s, this.oy + y1 * this.s, c, t * this.s);
    return this;
  }

  /** 눈처럼 네모난 점 */
  b(x: number, y: number, w: number, h: number, c: Ink): this {
    const k = this.s;
    this.rect(this.ox + x * k, this.oy + y * k, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k)), c);
    return this;
  }

  tone(r: Ramp): this {
    this.shade(r, Math.max(1, Math.round(this.s * 0.9)), Math.max(1, Math.round(this.s * 2)));
    return this;
  }

  /** 바위나 나무껍질의 거친 결 */
  grain(r: Ramp, rate: number, seed: number): this {
    let n = seed * 7919 + 17;
    for (let i = 0; i < this.d.length; i++) {
      n = (n * 1103515245 + 12345) & 0x7fffffff;
      if (this.d[i] === r.base && n / 0x7fffffff < rate) this.d[i] = n & 64 ? r.lo : r.hi;
    }
    return this;
  }
}

export function drawBeast(shape: MonsterShape, color: string, accent: string, size: number, pose: BeastPose): Grid {
  const box = beastBox(size);
  const out = new Grid(box.w, box.h);
  const m = MOVES[pose];
  const C = ramp(color);
  const A = ramp(accent);
  const dark = ramp(hex(blend(C.base, DARK, 0.45)));
  const glow = pose === 'hit' ? WHITE : A.base;
  const part = () => new Part(size, box.x, box.y, box.w, box.h);
  const put = (g: Part) => out.draw(g.outline(), 0, 0);
  const b = m.breath;
  const f = m.flap;
  const a = m.arm;

  switch (shape) {
    case 'slime': {
      const g = part();
      g.e(0, -7 + b * 0.5, 11.5 + b * 0.6, 8 - b * 0.6, C.base).p([[-12, -5], [12, -5], [13, 0], [-13, 0]], C.base);
      g.p([[-2, -14 + b], [1, -18 + b], [4, -13 + b]], C.base);
      g.tone(C);
      g.e(-1, -5, 4.6, 3, blend(C.base, A.base, 0.45)).e(0, -5, 2.4, 1.6, A.base);
      g.b(3, -10 + b, 2, 3, DARK).b(8, -10 + b, 2, 3, DARK).b(3, -10 + b, 1, 1, WHITE).b(8, -10 + b, 1, 1, WHITE);
      g.b(-7, -12 + b, 3, 1, C.hi).b(-8, -11 + b, 1, 2, C.hi);
      g.b(5, -5 + b, 3, 1, DARK);
      put(g);
      break;
    }
    case 'bat': {
      const y = -20 - f * 1.4;
      for (const dir of [-1, 1]) {
        const w = part();
        const up = f * 6;
        w.p([[dir * 3, y - 2], [dir * 9, y - 8 - up], [dir * 17, y - 4 - up * 1.1], [dir * 14, y + 1 - up * 0.3], [dir * 11, y + 1], [dir * 8, y + 5 - up * 0.2], [dir * 3, y + 3]], dark.base);
        w.tone(dark);
        w.l(dir * 3, y - 1, dir * 9, y - 7 - up, C.base).l(dir * 9, y - 7 - up, dir * 16, y - 4 - up, C.base).l(dir * 9, y - 7 - up, dir * 11, y, C.lo);
        put(w);
      }
      const g = part();
      g.e(0, y, 5.4, 5.6, C.base).p([[-5, y - 3], [-5, y - 10], [-1, y - 5]], C.base).p([[5, y - 3], [6, y - 10], [1, y - 5]], C.base);
      g.tone(C);
      g.b(0, y - 2, 2, 2, glow).b(4, y - 2, 2, 2, glow);
      g.b(1, y + 2, 1, 2, WHITE).b(4, y + 2, 1, 2, WHITE).l(0, y + 1.4, 5, y + 1.4, DARK);
      put(g);
      break;
    }
    case 'wolf': {
      const back = part();
      back.p([[-9, -8], [-6, -8], [-6, 0], [-9, 0]], dark.base).p([[6, -8], [9, -8], [9 + a * 3, 0], [6 + a * 3, 0]], dark.base).tone(dark);
      put(back);
      const tail = part();
      tail.p([[-10, -13], [-16, -17 - f * 2], [-20, -15 - f * 2], [-15, -11], [-10, -10]], C.base).tone(C);
      tail.b(-19, -16 - f * 2, 2, 2, A.base);
      put(tail);
      const g = part();
      g.e(-3, -11 + b * 0.5, 9.4, 5, C.base).e(5, -13 + b * 0.5, 5.6, 5.6, C.base);
      g.p([[-12, -9], [-8, -9], [-9, 0], [-12, 0]], C.base).p([[2, -9], [6, -9], [6 + a * 4, 0], [3 + a * 4, 0]], C.base);
      g.tone(C);
      put(g);
      const h = part();
      const hy = b * 0.6;
      h.p([[5, -19 + hy], [7, -25 + hy], [10, -20 + hy], [13, -20 + hy], [15, -16 + hy], [20, -14 + hy], [20, -11 + hy], [13, -9 + hy], [6, -11 + hy]], C.base).tone(C);
      h.p([[3, -20 + hy], [7, -17 + hy], [6, -11 + hy], [2, -8 + hy], [0, -13 + hy]], A.base);
      h.shade(A, 1, 1);
      h.b(12, -17 + hy, 2, 1, glow === WHITE ? DARK : ink('#ffdf6a')).b(19, -14 + hy, 2, 1, DARK).l(14, -10.5 + hy, 19, -11 + hy, DARK).b(16, -10 + hy, 1, 2, WHITE).b(18, -10 + hy, 1, 1, WHITE);
      put(h);
      break;
    }
    case 'skeleton': {
      const g = part();
      g.l(-2, -8, -4, -1, BONE.base, 1.8).l(2, -8, 3 + a * 2, -1, BONE.base, 1.8).b(-6, -2, 4, 2, BONE.base).b(2 + a * 2, -2, 4, 2, BONE.base);
      g.l(0, -16, 0, -8, BONE.base, 1.6);
      for (const y of [-15, -13, -11]) g.l(-4, y + b * 0.4, 4, y + b * 0.4, BONE.base, 1.1);
      g.b(-3, -9, 7, 2, BONE.base).shade(BONE, 1, 1);
      put(g);
      const cloth = part();
      cloth.p([[-5, -9], [5, -9], [4, -3], [1, -5], [-2, -2], [-4, -5]], A.lo).b(-5, -9, 11, 1, A.base);
      put(cloth);
      const sh = part();
      sh.e(-6, -12, 4.4, 5, ramp('#6b5a4a').base).e(-6, -12, 1.4, 1.6, A.base).tone(ramp('#6b5a4a'));
      put(sh);
      blade(part(), 7 + Math.max(0, a) * 3, a < 0 ? -20 : -12 + a * 4, a < 0 ? -28 : 38 + a * 70, 15, ramp('#b9b2a6'), A, put);
      const h = part();
      const y = b * 0.7;
      h.e(1, -22 + y, 6, 5.6, C.base).b(-2, -18 + y, 8, 3, C.base).tone(C);
      h.b(0, -23 + y, 2, 3, DARK).b(5, -23 + y, 2, 3, DARK).b(1, -22 + y, 1, 1, A.base).b(6, -22 + y, 1, 1, A.base).b(4, -19 + y, 1, 1, DARK);
      for (const x of [0, 2, 4]) h.b(x, -17 + y, 1, 2, DARK);
      h.p([[-6, -23 + y], [-4, -29 + y], [6, -29 + y], [8, -23 + y]], ramp('#7d7468').base).b(-6, -24 + y, 14, 1, A.base).shade(ramp('#7d7468'), 1, 1);
      put(h);
      break;
    }
    case 'imp': {
      const w = part();
      for (const dir of [-1, 1]) w.p([[dir * 2, -13], [dir * 11, -21 - f * 3], [dir * 12, -14 - f], [dir * 7, -10]], dark.base);
      w.tone(dark);
      w.l(-4, -4, -10, -3, C.lo, 1.2).l(-10, -3, -13, -8 + f, C.lo, 1.2).b(-14, -10 + f, 3, 2, A.base);
      put(w);
      const g = part();
      g.e(0, -8 + b * 0.4, 4.8, 5, C.base).p([[-4, -5], [-1, -5], [-2, 0], [-6, 0]], C.base).p([[1, -5], [4, -5], [5, 0], [1, 0]], C.base);
      g.l(4, -10, 9 + a * 3, -9 + a * 2, C.base, 2).l(-4, -10, -7, -6, C.base, 2).tone(C);
      g.b(9 + a * 3, -10 + a * 2, 3, 1, A.base).b(9 + a * 3, -8 + a * 2, 3, 1, A.base);
      g.e(1, -7, 2.4, 3, blend(C.base, A.base, 0.4));
      put(g);
      const h = part();
      const y = b;
      h.e(1, -18 + y, 7.4, 6, C.base).p([[-6, -20 + y], [-12, -23 + y], [-6, -15 + y]], C.base).p([[8, -20 + y], [13, -23 + y], [8, -15 + y]], C.base).tone(C);
      h.p([[-4, -22 + y], [-6, -29 + y], [0, -23 + y]], BONE.base).p([[3, -23 + y], [7, -29 + y], [7, -21 + y]], BONE.base).shade(BONE, 1, 1);
      h.b(1, -20 + y, 3, 3, glow).b(6, -20 + y, 2, 3, glow).b(2, -19 + y, 1, 2, DARK).b(7, -19 + y, 1, 2, DARK).l(1, -14.6 + y, 7, -15 + y, DARK).b(2, -14 + y, 1, 1, WHITE).b(5, -14 + y, 1, 1, WHITE);
      put(h);
      break;
    }
    case 'shroom': {
      const g = part();
      g.p([[-5, -13], [6, -13], [7, -2], [-6, -2]], A.base).b(-6, -2, 5, 2, A.base).b(2, -2, 5, 2, A.base).tone(A);
      g.b(1, -10 + b, 2, 3, DARK).b(5, -10 + b, 2, 3, DARK).b(1, -10 + b, 1, 1, WHITE).b(5, -10 + b, 1, 1, WHITE).b(3, -5 + b, 2, 1, DARK);
      g.l(-6, -9, -9, -5 - f, A.lo, 2).l(6, -8, 10 + a * 3, -7 + a * 2, A.lo, 2);
      put(g);
      const cap = part();
      const y = b;
      cap.p([[-13, -13 + y], [-12, -19 + y], [-6, -25 + y], [2, -27 + y], [9, -24 + y], [14, -18 + y], [15, -13 + y]], C.base).tone(C);
      cap.b(-13, -13 + y, 28, 1, C.deep);
      for (const [x, yy, r] of [[-7, -19, 2.2], [2, -23, 1.8], [8, -18, 2.6], [0, -17, 1.4]] as const) cap.e(x, yy + y, r, r * 0.8, ink('#fbeed2'));
      put(cap);
      break;
    }
    case 'wraith': {
      const y = -4 - f * 1.2;
      const g = part();
      g.p([[-5, -23 + y], [0, -27 + y], [6, -23 + y], [8, -13 + y], [9, -2 + y], [6 + f, 3 + y], [4, -1 + y], [1 + f, 4 + y], [-2, -1 + y], [-5 + f, 3 + y], [-7, -2 + y], [-11 + f * 1.6, 1 + y], [-8, -12 + y]], C.base).tone(C);
      put(g);
      const face = part();
      face.e(2, -20 + y, 4.2, 4.6, DARK).b(1, -21 + y, 2, 2, glow).b(5, -21 + y, 1, 2, glow);
      face.l(-3, -12 + y, 1, -4 + y, C.lo).l(5, -11 + y, 6, -3 + y, C.lo);
      out.draw(face, 0, 0);
      const arm = part();
      arm.p([[4, -15 + y], [11 + a * 4, -15 + y + a * 3], [12 + a * 4, -10 + y + a * 3], [6, -10 + y]], C.base).tone(C);
      for (const i of [0, 1, 2]) arm.l(12 + a * 4, -14 + y + a * 3 + i * 1.8, 15 + a * 4, -15 + y + a * 4 + i * 2.2, A.base);
      put(arm);
      break;
    }
    case 'husk': {
      const steel = C;
      const cape = part();
      cape.p([[-5, -17], [2, -17], [0, -3], [-10 - f, -2], [-9 - f, -9]], A.lo).l(-10 - f, -2, 0, -3, A.base);
      put(cape);
      const g = part();
      g.b(-5, -8, 4, 8, steel.base).b(1 + a, -8, 4, 8, steel.base).b(-6, -2, 6, 2, steel.base).b(1 + a, -2, 6, 2, steel.base);
      g.p([[-7, -18 + b * 0.5], [7, -18 + b * 0.5], [6, -8], [-6, -8]], steel.base).tone(steel);
      g.b(-6, -9, 12, 1, A.base).l(0, -17, 0, -10, steel.lo).b(-1, -14, 3, 2, glow);
      put(g);
      blade(part(), 9 + Math.max(0, a) * 3, a < 0 ? -21 : -11 + a * 4, a < 0 ? -24 : 30 + a * 76, 19, ramp('#c8ccd8'), A, put);
      const p = part();
      p.e(-7, -17 + b * 0.5, 3.6, 3, steel.base).e(7, -17 + b * 0.5, 3.6, 3, steel.base).tone(steel);
      p.b(-10, -16 + b * 0.5, 6, 1, A.base).b(5, -16 + b * 0.5, 6, 1, A.base);
      put(p);
      const h = part();
      const y = b * 0.8;
      h.p([[-5, -20 + y], [-6, -27 + y], [-2, -31 + y], [4, -31 + y], [8, -27 + y], [7, -20 + y], [4, -18 + y], [-2, -18 + y]], steel.base).tone(steel);
      h.b(0, -26 + y, 8, 3, DARK).b(2, -25 + y, 2, 1, glow).b(6, -25 + y, 1, 1, glow);
      h.p([[-1, -31 + y], [-6, -37 + y], [2, -34 + y], [3, -31 + y]], A.base).shade(A, 1, 1);
      put(h);
      break;
    }
    case 'golem': {
      const G = C;
      const far = part();
      far.p([[8, -24], [15 + a * 3, -23 - a * 2], [18 + a * 6, -9 + a * 2], [11 + a * 6, -7 + a * 2]], dark.base).tone(dark);
      put(far);
      const g = part();
      g.p([[-8, -9], [-1, -9], [-1, 0], [-9, 0]], G.base).p([[2, -9], [9, -9], [10, 0], [2, 0]], G.base);
      g.p([[-13, -25 + b * 0.5], [-9, -29 + b * 0.5], [9, -29 + b * 0.5], [13, -25 + b * 0.5], [10, -10], [-9, -10]], G.base);
      g.grain(G, 0.05, 3).tone(G);
      g.l(-9, -19, -2, -17, G.lo).l(4, -22, 9, -17, G.lo).l(-6, -13, 2, -14, G.lo);
      g.p([[0, -24], [4, -19], [0, -14], [-4, -19]], A.base).p([[0, -22], [2, -19], [0, -16], [-2, -19]], WHITE);
      put(g);
      const h = part();
      h.p([[-3, -28 + b], [-2, -35 + b], [6, -35 + b], [8, -29 + b], [6, -26 + b], [-2, -26 + b]], G.base).tone(G);
      h.b(1, -32 + b, 2, 2, glow).b(5, -32 + b, 2, 2, glow).b(0, -28 + b, 7, 1, G.deep);
      put(h);
      const arm = part();
      const hx = -11 + (a < 0 ? -3 : a * 20);
      const hy = a < 0 ? -34 : -8 + a * 2;
      arm.e(-12, -23, 4.6, 4.4, G.base).l(-12, -23, hx, hy, G.base, 7);
      arm.p([[hx - 5, hy - 6], [hx + 3, hy - 7], [hx + 5, hy + 2], [hx - 1, hy + 5], [hx - 6, hy + 1]], G.base);
      arm.grain(G, 0.05, 5).tone(G);
      arm.b(hx - 4, hy - 3, 7, 1, A.base);
      put(arm);
      break;
    }
    case 'treant': {
      const leaf = A;
      const top = part();
      for (const [x, y, r] of [[-1, -31, 7], [-11, -34, 6], [-2, -39, 7.4], [8, -35, 6.6], [14, -29, 4.6], [-15, -27, 4.4]] as const) top.e(x + f * 0.6, y + b * 0.6, r, r * 0.8, leaf.base);
      top.tone(leaf).grain(leaf, 0.1, 9);
      put(top);
      const g = part();
      g.p([[-8, -30], [-3, -26], [4, -26], [9, -31], [10, -24], [8, -12], [10, -4], [16, 0], [7, -1], [4, -3], [1, 0], [-2, -3], [-7, 0], [-14, 0], [-8, -5], [-8, -16]], C.base).tone(C);
      for (const [x0, y0, x1, y1] of [[-5, -24, -5, -8], [6, -22, 5, -6], [0, -9, 1, -3], [-2, -26, -1, -21]] as const) g.l(x0, y0, x1, y1, C.lo);
      g.p([[-3, -21 + b * 0.4], [1, -19 + b * 0.4], [-2, -17 + b * 0.4]], DARK).p([[7, -21 + b * 0.4], [3, -19 + b * 0.4], [6, -17 + b * 0.4]], DARK);
      g.b(-2, -20 + b * 0.4, 2, 1, glow).b(4, -20 + b * 0.4, 2, 1, glow);
      g.p([[-2, -14], [6, -14], [5, -9], [2, -11], [0, -9]], DARK).b(0, -11, 1, 1, glow);
      put(g);
      for (const dir of [-1, 1]) {
        const arm = part();
        const up = dir > 0 ? (a < 0 ? -14 : a * 6) : f * 1.5;
        const reach = dir > 0 ? 17 + Math.max(0, a) * 8 : 16;
        arm.l(dir * 7, -22, dir * (reach * 0.65), -17 + up * 0.5, C.base, 3).l(dir * (reach * 0.65), -17 + up * 0.5, dir * reach, -12 + up, C.base, 2.4);
        for (const i of [-1, 0, 1]) arm.l(dir * reach, -12 + up, dir * (reach + 4), -11 + up + i * 3, C.base, 1.2);
        arm.shade(C, 1, 1);
        arm.e(dir * 11, -21 + up * 0.4, 2.4, 1.8, leaf.base);
        put(arm);
      }
      break;
    }
    case 'lich': {
      const gold = ramp('#d8a83c');
      const g = part();
      g.p([[-6, -21], [7, -21], [9, -10], [13, 0], [-13 - f, 0], [-9, -10]], C.base).tone(C);
      g.p([[-1, -21], [3, -21], [5, 0], [-2, 0]], ramp('#5a2436').base).l(-1, -20, -2, -1, gold.base).l(3, -20, 5, -1, gold.base);
      g.b(-13 - f, -2, 26 + f, 1, gold.base).b(0, -13, 3, 1, gold.base).b(1, -15, 1, 5, gold.base);
      put(g);
      const st = part();
      const sx = 14 + Math.max(0, a) * 4;
      const lean = a > 0 ? 8 : a * 4;
      st.l(sx, 0, sx + lean, -34, ramp('#6a4a2e').base, 1.7).shade(ramp('#6a4a2e'), 1, 1);
      st.e(sx + lean, -38, 3.6, 3.6, gold.base).e(sx + lean, -38, 2, 2, glow).l(sx + lean - 4, -43, sx + lean + 4, -43, gold.base).l(sx + lean, -46, sx + lean, -41, gold.base);
      put(st);
      const arm = part();
      arm.p([[5, -20], [9, -20], [sx + 2, -15], [sx - 1, -11], [5, -14]], C.base).tone(C);
      arm.b(sx - 1, -15, 3, 3, BONE.base);
      arm.p([[-7, -20], [-3, -20], [-7, -11], [-12, -12]], C.base).tone(C);
      put(arm);
      const h = part();
      const y = b * 0.8;
      h.e(1, -26 + y, 5.4, 5, BONE.base).b(-1, -23 + y, 7, 3, BONE.base).shade(BONE, 1, 2);
      h.b(0, -27 + y, 2, 3, DARK).b(5, -27 + y, 2, 3, DARK).b(1, -26 + y, 1, 1, glow).b(6, -26 + y, 1, 1, glow).b(1, -21 + y, 1, 1, DARK).b(3, -21 + y, 1, 1, DARK);
      h.p([[-6, -30 + y], [-5, -38 + y], [1, -46 + y], [7, -38 + y], [8, -30 + y]], C.base).tone(C);
      h.b(-6, -31 + y, 14, 2, gold.base).l(1, -43 + y, 1, -33 + y, gold.base).l(-2, -38 + y, 4, -38 + y, gold.base);
      put(h);
      break;
    }
    case 'ogre': {
      const hide = ramp('#5a4230');
      const club = part();
      const ang = a < 0 ? -50 : 24 + a * 78;
      const s0 = Math.sin((ang * Math.PI) / 180);
      const c0 = Math.cos((ang * Math.PI) / 180);
      const cx = a < 0 ? -9 : 15 + a * 3;
      const cy = a < 0 ? -30 : -15 + a * 5;
      const at = (x: number, y: number): Pt => [cx + x * c0 - y * s0, cy + x * s0 + y * c0];
      club.p([at(-1.4, 5), at(1.4, 5), at(4.4, -16), at(2, -21), at(-2, -21), at(-4.4, -16)], hide.base).tone(hide);
      for (const [x, y] of [[-3, -17], [3, -16], [0, -12], [-2.6, -9], [2.4, -19]] as const) {
        const [px, py] = at(x, y);
        club.b(px, py, 2, 2, A.base);
      }
      if (a < 0) put(club);
      const g = part();
      g.p([[-9, -9], [-2, -9], [-2, 0], [-10, 0]], C.base).p([[3, -9], [10, -9], [12, 0], [4, 0]], C.base);
      g.e(0, -17 + b * 0.6, 13, 11 + b * 0.4, C.base).p([[-13, -20], [-8, -30], [9, -30], [14, -20]], C.base).tone(C);
      g.e(3, -14 + b * 0.6, 8, 7.4, blend(C.base, ink('#ffe0b8'), 0.2));
      g.b(3, -13 + b * 0.6, 1, 2, C.lo).l(-8, -25, 2, -22, C.lo).l(5, -22, 11, -25, C.lo);
      g.p([[-11, -11], [12, -11], [10, -5], [6, -7], [2, -3], [-2, -7], [-7, -4]], hide.base).shade(hide, 1, 2);
      g.b(-11, -12, 24, 2, A.lo).b(0, -13, 4, 4, A.base);
      put(g);
      const h = part();
      const y = b;
      h.e(4, -32 + y, 7, 6, C.base).p([[0, -30 + y], [12, -30 + y], [11, -25 + y], [2, -25 + y]], C.base).tone(C);
      h.p([[-2, -35 + y], [-7, -41 + y], [2, -38 + y]], BONE.base).p([[8, -37 + y], [14, -42 + y], [11, -34 + y]], BONE.base);
      h.b(4, -28 + y, 2, 3, BONE.base).b(10, -28 + y, 2, 3, BONE.base).shade(BONE, 1, 1);
      h.b(4, -33 + y, 2, 2, glow).b(9, -33 + y, 2, 2, glow).l(2, -35 + y, 6, -34 + y, DARK).l(8, -34 + y, 12, -35 + y, DARK).l(3, -27 + y, 11, -27 + y, DARK);
      put(h);
      const arms = part();
      arms.p([[-14, -28], [-8, -29], [-9, -17], [-12, -9], [-17, -11], [-16, -19]], C.base);
      arms.p([[9, -29], [14, -27], [cx + 2, cy - 1], [cx - 3, cy + 3], [9, -20]], C.base).tone(C);
      put(arms);
      if (a >= 0) put(club);
      const fist = part();
      fist.e(cx, cy, 2.6, 2.6, C.base).tone(C);
      put(fist);
      break;
    }
    case 'drake': {
      const belly = ramp(hex(blend(C.base, ink('#fff2d8'), 0.45)));
      const wingBack = part();
      const up = f * 7;
      const wing = (g: Part, dx: number, r: Ramp) => {
        g.p([[dx - 2, -24], [dx - 9, -40 - up], [dx - 21, -42 - up * 1.2], [dx - 27, -30 - up * 0.6], [dx - 21, -29 - up * 0.3], [dx - 19, -21 - up * 0.2], [dx - 13, -24], [dx - 9, -17], [dx - 2, -17]], r.base).tone(r);
        for (const [x, y] of [[-21, -42 - up * 1.2], [-27, -30 - up * 0.6], [-19, -21 - up * 0.2]] as const) g.l(dx - 9, -39 - up, dx + x, y, r.deep, 0.8);
      };
      wing(wingBack, 11, dark);
      put(wingBack);
      const tail = part();
      tail.p([[-8, -13], [-19, -8], [-28, -9 - f], [-33, -15 - f * 2], [-27, -13 - f], [-20, -14], [-8, -20]], C.base).tone(C);
      tail.p([[-32, -13 - f * 2], [-38, -18 - f * 2], [-32, -19 - f * 2]], A.base);
      put(tail);
      const g = part();
      g.e(-1, -15 + b * 0.5, 12, 8.6, C.base).p([[-10, -12], [-3, -11], [-5, -3], [-3, 0], [-12, 0], [-9, -4]], C.base).p([[4, -11], [10, -12], [10 + a * 3, -4], [13 + a * 3, 0], [5 + a * 3, 0], [6, -4]], C.base).tone(C);
      g.p([[1, -20], [9, -20], [9, -10], [3, -8]], belly.base).shade(belly, 0, 1);
      for (const y of [-18, -15, -12]) g.l(2, y, 9, y, belly.lo, 0.8);
      put(g);
      const neck = part();
      const hx = 15 + a * 7;
      const hy = -34 + b + (a > 0 ? 9 * a : a * 3);
      neck.p([[2, -22], [9, -17], [hx + 1, hy + 5], [hx - 4, hy - 2], [4, -29]], C.base).tone(C);
      for (const t of [0.15, 0.4, 0.65, 0.9]) neck.p([[2 + (hx - 6) * t, -25 + (hy + 24) * t], [-1 + (hx - 6) * t, -29 + (hy + 24) * t], [5 + (hx - 6) * t, -27 + (hy + 24) * t]], A.base);
      put(neck);
      const h = part();
      h.p([[hx - 5, hy - 4], [hx - 1, hy - 7], [hx + 5, hy - 6], [hx + 14, hy - 2], [hx + 14, hy + 1], [hx + 4, hy + 2], [hx - 4, hy + 3]], C.base);
      const jaw = a > 0 ? 4 : a < 0 ? 2 : 0.6;
      h.p([[hx - 1, hy + 2], [hx + 5, hy + 2 + jaw * 0.3], [hx + 12, hy + 2 + jaw], [hx + 4, hy + 5 + jaw * 0.6]], C.base).tone(C);
      h.p([[hx - 3, hy - 5], [hx - 13, hy - 11], [hx - 5, hy - 1]], A.base).p([[hx + 1, hy - 7], [hx - 7, hy - 15], [hx - 2, hy - 6]], A.base).shade(A, 1, 1);
      h.b(hx + 3, hy - 4, 2, 2, glow === WHITE ? WHITE : ink('#ffe25a')).b(hx + 4, hy - 4, 1, 2, DARK).b(hx + 12, hy - 1, 1, 1, DARK);
      for (const x of [6, 9, 12]) h.b(hx + x, hy + 1, 1, 2, WHITE);
      put(h);
      const wingFront = part();
      wing(wingFront, 0, C);
      put(wingFront);
      break;
    }
    case 'brazier': {
      const iron = C;
      const legs = part();
      legs.l(-9, -10, -14, 0, iron.base, 2.6).l(9, -10, 14, 0, iron.base, 2.6).l(0, -9, 0, 0, iron.base, 2.6).b(-17, -2, 5, 2, iron.base).b(12, -2, 5, 2, iron.base).shade(iron, 1, 1);
      put(legs);
      const fire = part();
      const rise = b * 3 + (a > 0 ? 6 : 0);
      fire.p([[-13, -23], [-14, -32 - f], [-9, -29], [-8, -41 - rise], [-3, -33], [1, -48 - rise], [5, -34], [10, -41 + f - rise], [11, -29], [15, -33 + f], [13, -23]], FIRE[0] ?? 0);
      fire.p([[-9, -23], [-9, -29 - f], [-5, -28], [-3, -36 - rise], [1, -30], [3, -40 - rise], [7, -29], [9, -32 + f], [9, -23]], FIRE[1] ?? 0);
      fire.p([[-5, -23], [-4, -30 - f], [0, -26], [2, -34 - rise], [5, -26], [6, -23]], FIRE[2] ?? 0);
      fire.p([[-1, -23], [1, -29 - rise * 0.6], [3, -23]], FIRE[3] ?? 0);
      out.draw(fire, 0, 0);
      const g = part();
      g.p([[-16, -25], [16, -25], [13, -14], [7, -8], [-7, -8], [-13, -14]], iron.base).b(-18, -27, 36, 3, iron.base).tone(iron);
      g.b(-18, -25, 36, 1, A.lo);
      for (const x of [-15, -8, 0, 8, 14]) g.b(x, -27, 2, 1, iron.hi);
      g.p([[-7, -20], [-2, -18], [-6, -16]], FIRE[1] ?? 0).p([[8, -20], [3, -18], [7, -16]], FIRE[1] ?? 0).p([[-5, -13], [6, -13], [4, -10], [-3, -10]], FIRE[1] ?? 0);
      g.b(-5, -18, 2, 1, FIRE[3] ?? 0).b(5, -18, 2, 1, FIRE[3] ?? 0);
      for (const x of [-3, 0, 3]) g.b(x, -13, 1, 1, iron.lo);
      put(g);
      break;
    }
    case 'mimic': {
      const gold = A;
      const open = 4 + b * 2 + Math.max(0, a) * 4;
      const lid = part();
      lid.p([[-13, -13 - open * 0.4], [-13, -20 - open * 0.7], [-8, -25 - open], [10, -25 - open], [14, -20 - open], [14, -14 - open]], C.base).tone(C);
      lid.l(-13, -14 - open * 0.4, 14, -15 - open, gold.base, 1.8);
      put(lid);
      const maw = part();
      maw.p([[-12, -14 - open * 0.3], [13, -14 - open * 0.9], [13, -11], [-12, -11]], ink('#3a0f1c'));
      for (const x of [-9, -5, -1, 3, 7, 11]) maw.p([[x - 1.6, -13 - open * (0.4 + (x + 9) * 0.025)], [x + 1.6, -13 - open * (0.42 + (x + 9) * 0.025)], [x, -10 - open * 0.3]], WHITE);
      maw.e(7, -14 - open * 0.6, 2, 2, ink('#ffdf6a')).b(7, -15 - open * 0.6, 1, 2, DARK);
      out.draw(maw, 0, 0);
      const g = part();
      g.b(-13, -12, 27, 12, C.base).tone(C);
      g.b(-13, -12, 27, 2, gold.base).b(-13, -12, 2, 12, gold.base).b(12, -12, 2, 12, gold.base).b(-1, -11, 5, 5, gold.base).b(1, -9, 1, 2, DARK);
      for (const x of [-8, -4, 5, 9]) g.p([[x - 1.6, -12], [x + 1.6, -12], [x, -15.4]], WHITE);
      put(g);
      break;
    }
    case 'mirror': {
      const frame = ramp('#a9873c');
      const g = part();
      g.e(0, -20, 11, 16, frame.base).p([[-7, -6], [7, -6], [10, 0], [-10, 0]], frame.base).tone(frame);
      g.e(0, -20, 8, 13, C.base);
      g.p([[-5, -28], [-1, -31], [-6, -17]], C.hi);
      put(g);
      const shade = part();
      const x = a * 5;
      shade.e(x + 1, -23 + b, 4.4, 4.2, DARK).p([[x - 4, -19 + b], [x + 5, -19 + b], [x + 6, -9], [x - 5, -9]], DARK).b(x + 1, -24 + b, 2, 1, glow).b(x + 4, -24 + b, 1, 1, glow);
      shade.l(x + 5, -15, x + 12 + a * 4, -20 + a * 8, A.base, 1.6);
      out.draw(shade, 0, 0);
      const gem = part();
      gem.p([[0, -39], [3, -36], [0, -33], [-3, -36]], A.base);
      put(gem);
      break;
    }
  }
  return m.warp ? out.resample(m.warp[0], m.warp[1], m.warp[2], box.x, box.y) : out;
}

function hex(c: Ink): string {
  return `#${[c & 255, (c >>> 8) & 255, (c >>> 16) & 255].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/** 해골과 갑주가 드는 칼 */
function blade(g: Part, x: number, y: number, angle: number, len: number, steel: Ramp, trim: Ramp, put: (g: Part) => void): void {
  const s = Math.sin((angle * Math.PI) / 180);
  const c = Math.cos((angle * Math.PI) / 180);
  const at = (px: number, py: number): Pt => [x + px * c - py * s, y + px * s + py * c];
  g.p([at(-1.9, -3), at(1.9, -3), at(1.9, -len + 3), at(0, -len), at(-1.9, -len + 3)], steel.base);
  g.p([at(-3.6, -3.8), at(3.6, -3.8), at(3.6, -2), at(-3.6, -2)], trim.base);
  g.p([at(-1, -2), at(1, -2), at(1, 3), at(-1, 3)], ink('#5a3f2c'));
  g.shade(steel, 1, 1);
  put(g);
}
