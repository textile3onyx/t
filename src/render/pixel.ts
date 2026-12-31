/**
 * 도트 그림의 바탕. 모든 스프라이트는 이 격자에 정수 좌표로 찍고, 화면에는 정수 배율로만 키워 붙인다.
 * DOM을 쓰는 것은 toCanvas 하나뿐이라 나머지는 Node에서도 그대로 돌려 볼 수 있다.
 */
export type Ink = number;

const inks = new Map<string, Ink>();

/** '#rrggbb' → 캔버스 픽셀 값(리틀 엔디언 ABGR) */
export function ink(hex: string): Ink {
  const hit = inks.get(hex);
  if (hit !== undefined) return hit;
  const n = parseInt(hex.slice(1, 7), 16);
  const v = ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | ((n >> 16) & 255)) >>> 0;
  inks.set(hex, v);
  return v;
}

export function blend(a: Ink, b: Ink, t: number): Ink {
  const c = (s: number) => Math.round(((a >>> s) & 255) + (((b >>> s) & 255) - ((a >>> s) & 255)) * t);
  return ((255 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)) >>> 0;
}

const WARM = ink('#fff0c8');
const COOL = ink('#2a1440');
const NIGHT = ink('#0d0710');

/** 재질 하나의 색 네 단계. 밝은 쪽은 노랗게, 어두운 쪽은 보랏빛으로 기울인다. */
export interface Ramp {
  hi: Ink;
  base: Ink;
  lo: Ink;
  deep: Ink;
}

const ramps = new Map<string, Ramp>();

export function ramp(hex: string): Ramp {
  const hit = ramps.get(hex);
  if (hit) return hit;
  const base = ink(hex);
  const r: Ramp = { hi: blend(base, WARM, 0.42), base, lo: blend(base, COOL, 0.42), deep: blend(base, NIGHT, 0.72) };
  ramps.set(hex, r);
  return r;
}

export type Pt = readonly [number, number];

/** 4×4 순서 디더링. 0~1 사이 농도를 도트 무늬로 바꾼다. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;
export function dither(x: number, y: number, density: number): boolean {
  return ((BAYER[(y & 3) * 4 + (x & 3)] ?? 0) + 0.5) / 16 < density;
}

export class Grid {
  readonly d: Uint32Array;

  constructor(readonly w: number, readonly h: number) {
    this.d = new Uint32Array(w * h);
  }

  get(x: number, y: number): Ink {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? 0 : (this.d[y * this.w + x] ?? 0);
  }

  set(x: number, y: number, c: Ink): void {
    const px = Math.round(x);
    const py = Math.round(y);
    if (px >= 0 && py >= 0 && px < this.w && py < this.h) this.d[py * this.w + px] = c;
  }

  rect(x: number, y: number, w: number, h: number, c: Ink): void {
    const x0 = Math.round(x);
    const y0 = Math.round(y);
    for (let j = 0; j < Math.round(h); j++) for (let i = 0; i < Math.round(w); i++) this.set(x0 + i, y0 + j, c);
  }

  /** 굵기가 있는 선. 양끝은 네모나게 끝난다. */
  line(x0: number, y0: number, x1: number, y1: number, c: Ink, thick = 1): void {
    if (thick > 1.2) {
      const len = Math.hypot(x1 - x0, y1 - y0) || 1;
      const nx = (-(y1 - y0) / len) * thick * 0.5;
      const ny = ((x1 - x0) / len) * thick * 0.5;
      this.poly([[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], c);
      return;
    }
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    for (let i = 0; i <= steps; i++) this.set(x0 + ((x1 - x0) * i) / steps, y0 + ((y1 - y0) * i) / steps, c);
  }

  /** 픽셀 중심이 안에 들어오는 칸만 채운다. */
  poly(pts: readonly Pt[], c: Ink): void {
    let top = Infinity;
    let bottom = -Infinity;
    for (const [, y] of pts) {
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    const n = pts.length;
    for (let y = Math.max(0, Math.floor(top)); y <= Math.min(this.h - 1, Math.ceil(bottom)); y++) {
      const xs: number[] = [];
      for (let i = 0; i < n; i++) {
        const [ax, ay] = pts[i] as Pt;
        const [bx, by] = pts[(i + 1) % n] as Pt;
        if (ay <= y !== by <= y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.ceil((xs[i] ?? 0) - 0.5); x < (xs[i + 1] ?? 0) + 0.5; x++) this.set(x, y, c);
      }
    }
  }

  ellipse(cx: number, cy: number, rx: number, ry: number, c: Ink): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const u = (x - cx) / (rx + 0.35);
        const v = (y - cy) / (ry + 0.35);
        if (u * u + v * v <= 1) this.set(x, y, c);
      }
    }
  }

  /** 글자로 그린 도트. 빈칸과 점은 투명, 팔레트에 없는 글자도 건너뛴다. */
  stamp(x: number, y: number, rows: readonly string[], pal: Readonly<Record<string, Ink>>): void {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const c = pal[row[i] ?? '.'];
        if (c !== undefined) this.set(x + i, y + j, c);
      }
    });
  }

  draw(src: Grid, dx: number, dy: number, flip = false): void {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const c = src.d[y * src.w + x] ?? 0;
        if (c) this.set(dx + (flip ? src.w - 1 - x : x), dy + y, c);
      }
    }
  }

  /**
   * 재질의 기본색만 골라 왼쪽 위에서 빛을 받는 3단 명암으로 바꾼다.
   * 같은 재질이 끝나는 곳에서 a픽셀까지 밝게, 반대쪽 b픽셀까지 어둡게.
   */
  shade(r: Ramp, a = 1, b = 2): this {
    const { w, h } = this;
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < mask.length; i++) mask[i] = this.d[i] === r.base ? 1 : 0;
    const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        if (!on(x + b, y + b) || (b > 1 && !on(x, y + b))) this.d[y * w + x] = r.lo;
        else if (a > 0 && (!on(x - a, y - a) || !on(x, y - a))) this.d[y * w + x] = r.hi;
      }
    }
    return this;
  }

  /** 바깥 1픽셀 외곽선. 닿은 색을 어둡게 낮춘 색으로 두르면 새까만 선보다 덜 답답하다. */
  outline(c?: Ink): this {
    const { w, h } = this;
    const src = this.d.slice();
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (src[y * w + x]) continue;
        const near = (y > 0 && src[(y - 1) * w + x]) || (x > 0 && src[y * w + x - 1]) || (x < w - 1 && src[y * w + x + 1]) || (y < h - 1 && src[(y + 1) * w + x]) || 0;
        if (near) this.d[y * w + x] = c ?? blend(near, NIGHT, 0.8);
      }
    }
    return this;
  }

  /** 발밑(fx, fy)을 붙잡고 늘이거나 눌러 다시 찍는다. shear는 한 줄 올라갈 때마다 옆으로 미는 양 */
  resample(sx: number, sy: number, shear: number, fx: number, fy: number): Grid {
    const out = new Grid(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const v = (y + 0.5 - fy) / sy;
        const u = (x + 0.5 - fx + shear * (y + 0.5 - fy)) / sx;
        const c = this.get(Math.floor(u + fx), Math.floor(v + fy));
        if (c) out.d[y * this.w + x] = c;
      }
    }
    return out;
  }

  /** 색을 모두 한 가지로 바꾼 실루엣. density를 주면 디더링으로 성기게 만든다. */
  silhouette(c: Ink, density = 1): Grid {
    const out = new Grid(this.w, this.h);
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (this.get(x, y) && (density >= 1 || dither(x, y, density))) out.d[y * this.w + x] = c;
    return out;
  }

  /** 도트 전용 두 배 확대(EPX). 계단을 다듬어 큰 초상에서도 윤곽이 깨끗하다. */
  epx(): Grid {
    const out = new Grid(this.w * 2, this.h * 2);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const p = this.get(x, y);
        const a = this.get(x, y - 1);
        const b = this.get(x + 1, y);
        const c = this.get(x - 1, y);
        const d = this.get(x, y + 1);
        const o = (y * 2) * out.w + x * 2;
        out.d[o] = c === a && c !== d && a !== b ? a : p;
        out.d[o + 1] = a === b && a !== c && b !== d ? b : p;
        out.d[o + out.w] = d === c && d !== b && c !== a ? c : p;
        out.d[o + out.w + 1] = b === d && b !== a && d !== c ? d : p;
      }
    }
    return out;
  }
}

export function toCanvas(g: Grid): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = g.w;
  canvas.height = g.h;
  canvas.getContext('2d')?.putImageData(new ImageData(new Uint8ClampedArray(g.d.buffer as ArrayBuffer), g.w, g.h), 0, 0);
  return canvas;
}

/** 크기만 정한 빈 도트 캔버스. 확대할 때 번지지 않게 보간을 끈다. */
export function pixelBuffer(w: number, h: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D를 사용할 수 없습니다.');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}
