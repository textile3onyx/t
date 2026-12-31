import { mix } from '../lib/color';
import { bakePixelSprite, type Palette } from './pixelArtKit';

/**
 * pixelArtKit 위에 얹은 합성판. 여러 ASCII 매트릭스를 한 장으로 겹친 뒤 다시 ASCII 행과 팔레트로 풀어
 * `bakePixelSprite`에 넘긴다. 겹친 다음에 굽기 때문에 외곽선은 언제나 실루엣 바깥에 1픽셀로 한 번만 둘린다.
 */
export type Rows = readonly string[];

export const OUTLINE = '#07090F';
const EMPTY = '.';

/** 재질 하나의 3단 셀 명암. 빛은 한지색으로, 그림자는 밤하늘 남색으로 기운다. */
export function tones(hex: string): { L: string; M: string; D: string } {
  return { L: mix(hex, '#fff1d8', 0.4), M: hex, D: mix(hex, '#0b1030', 0.42) };
}

export const wide = (rows: Rows): number => rows.reduce((w, r) => Math.max(w, r.length), 0);

/** 왼쪽 절반만 적은 매트릭스를 좌우로 펼친다. */
export function mirror(half: Rows): string[] {
  const w = wide(half);
  return half.map((r) => {
    const left = r.padEnd(w, EMPTY);
    return left + [...left].reverse().join('');
  });
}

export const flipX = (rows: Rows): string[] => {
  const w = wide(rows);
  return rows.map((r) => [...r.padEnd(w, EMPTY)].reverse().join(''));
};

/** Scale2x. 글자 비교만으로 모서리를 살려 두 배로 키운다. */
export function scale2(rows: Rows): string[] {
  const at = (x: number, y: number) => rows[y]?.[x] ?? EMPTY;
  const w = wide(rows);
  const out: string[] = [];
  for (let y = 0; y < rows.length; y++) {
    let top = '';
    let low = '';
    for (let x = 0; x < w; x++) {
      const c = at(x, y);
      const [up, down, left, right] = [at(x, y - 1), at(x, y + 1), at(x - 1, y), at(x + 1, y)];
      const edge = up !== down && left !== right;
      top += edge && left === up ? left : c;
      top += edge && right === up ? right : c;
      low += edge && left === down ? left : c;
      low += edge && right === down ? right : c;
    }
    out.push(top, low);
  }
  return out;
}

export interface Piece {
  rows: string[];
  /** 돌린 뒤의 손잡이 위치 */
  x: number;
  y: number;
}

const turned = new Map<string, Piece>();

/**
 * 무기를 손잡이(gx, gy) 둘레로 deg만큼 돌린다. 네 배로 키워 돌린 뒤 다시 줄이므로(RotSprite)
 * 비스듬한 날도 계단이 고르게 남는다.
 */
export function turn(key: string, rows: Rows, gx: number, gy: number, deg: number): Piece {
  const id = `${key}@${deg}`;
  const hit = turned.get(id);
  if (hit) return hit;
  const w = wide(rows);
  const h = rows.length;
  const big = scale2(scale2(rows));
  const a = (deg * Math.PI) / 180;
  const [cos, sin] = [Math.cos(a), Math.sin(a)];
  const reach = Math.ceil(Math.hypot(Math.max(gx, w - gx), Math.max(gy, h - gy))) + 1;
  const out: string[] = [];
  for (let y = -reach; y <= reach; y++) {
    let line = '';
    for (let x = -reach; x <= reach; x++) {
      const u = x * cos + y * sin + gx + 0.5;
      const v = -x * sin + y * cos + gy + 0.5;
      line += u < 0 || v < 0 || u >= w || v >= h ? EMPTY : (big[Math.floor(v * 4)]?.[Math.floor(u * 4)] ?? EMPTY);
    }
    out.push(line);
  }
  const piece = { rows: out, x: reach, y: reach };
  turned.set(id, piece);
  return piece;
}

export interface Stamp {
  /** 여기 적은 글자는 이웃을 보고 밝음·그림자를 스스로 고른다 */
  cel?: string;
  /** 이미 찍힌 그림과 맞닿는 자리에 외곽선을 넣는다. 무기처럼 몸 앞에 드는 것에 쓴다 */
  edge?: boolean;
  flip?: boolean;
}

/** 사용자 영역 문자. 색 하나에 글자 하나를 짝지어 ASCII 행으로 되돌릴 때 쓴다. */
const GLYPH = 0xe000;

export class Sheet {
  private readonly cells: string[];

  constructor(readonly w: number, readonly h: number) {
    this.cells = Array.from({ length: w * h }, () => '');
  }

  get(x: number, y: number): string {
    return x < 0 || y < 0 || x >= this.w || y >= this.h ? '' : (this.cells[y * this.w + x] ?? '');
  }

  set(x: number, y: number, color: string): this {
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.cells[y * this.w + x] = color;
    return this;
  }

  stamp(source: Rows, pal: Palette, x0: number, y0: number, { cel = '', edge = false, flip = false }: Stamp = {}): this {
    const rows = flip ? flipX(source) : source;
    const at = (x: number, y: number) => rows[y]?.[x] ?? EMPTY;
    const solid = (x: number, y: number) => at(x, y) !== EMPTY && at(x, y) !== ' ';
    if (edge) {
      for (let y = 0; y < rows.length; y++) {
        for (let x = 0; x < (rows[y]?.length ?? 0); x++) {
          if (!solid(x, y)) continue;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
            if (!solid(x + dx, y + dy) && this.get(x0 + x + dx, y0 + y + dy)) this.set(x0 + x + dx, y0 + y + dy, OUTLINE);
          }
        }
      }
    }
    for (let y = 0; y < rows.length; y++) {
      for (let x = 0; x < (rows[y]?.length ?? 0); x++) {
        if (!solid(x, y)) continue;
        const ch = at(x, y);
        const color = pal[ch];
        if (!color) continue;
        if (!cel.includes(ch)) {
          this.set(x0 + x, y0 + y, color);
          continue;
        }
        // 왼쪽 위에서 드는 빛. 한 칸짜리 선은 기본색으로 둔다.
        const [up, down] = [at(x, y - 1) === ch, at(x, y + 1) === ch];
        const [left, right] = [at(x - 1, y) === ch, at(x + 1, y) === ch];
        const light = (down && !up ? 1 : up && !down ? -1 : 0) + (right && !left ? 0.5 : left && !right ? -0.7 : 0);
        const t = tones(color);
        this.set(x0 + x, y0 + y, light >= 1 ? t.L : light <= -0.7 ? t.D : t.M);
      }
    }
    return this;
  }

  /** 칸마다 다시 읽어 새 판을 만든다. 기울이기·늘이기·흩기에 쓴다. */
  warp(from: (x: number, y: number) => readonly [number, number]): Sheet {
    const out = new Sheet(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const [u, v] = from(x, y);
        out.set(x, y, this.get(Math.round(u), Math.round(v)));
      }
    }
    return out;
  }

  each(paint: (color: string, x: number, y: number) => string | undefined): this {
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const next = paint(this.get(x, y), x, y);
        if (next !== undefined) this.set(x, y, next);
      }
    }
    return this;
  }

  /** pixelArtKit이 읽는 모양으로 되돌린다. */
  toArt(): { rows: string[]; palette: Palette } {
    const palette: Palette = {};
    const glyphs = new Map<string, string>();
    const rows: string[] = [];
    for (let y = 0; y < this.h; y++) {
      let line = '';
      for (let x = 0; x < this.w; x++) {
        const color = this.get(x, y);
        if (!color) {
          line += EMPTY;
          continue;
        }
        let g = glyphs.get(color);
        if (!g) {
          g = String.fromCharCode(GLYPH + glyphs.size);
          glyphs.set(color, g);
          palette[g] = color;
        }
        line += g;
      }
      rows.push(line);
    }
    return { rows, palette };
  }

  bake(key: string, outline = true): HTMLCanvasElement {
    const { rows, palette } = this.toArt();
    return bakePixelSprite(key, rows, palette, outline);
  }
}
