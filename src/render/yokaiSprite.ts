import type { MonsterShape } from '../data/monsters';
import { mix } from '../lib/color';
import type { PoseId } from './heroSprite';
import { BASE_PALETTE, type Palette } from './pixelArtKit';
import { scale2, Sheet, tones, wide, type Rows } from './sheet';
import { YOKAI, type YokaiArt } from './yokaiParts';

/** 요괴마다 글자가 가리키는 재질. 적지 않은 글자는 아래 공통 색을 쓴다. */
function paletteOf(shape: MonsterShape, color: string, accent: string): Palette {
  const dark = tones(color).D;
  const common: Palette = {
    ...BASE_PALETTE,
    A: color, B: dark, S: '#e8dcc0', T: '#7a4c2a', L: '#6f9a3a', G: '#FFD24C', R: '#D93829', X: accent, Y: '#fff0a0', W: '#FFFDF7', K: '#120e1a', M: '#CFD8E8', m: '#7A8BA8',
  };
  switch (shape) {
    case 'oneeye': return { ...common, B: '#e8dcc0' };
    case 'skullgat': return { ...common, B: accent };
    case 'imp': return { ...common, B: '#e8a83a' };
    case 'wraith': return { ...common, B: '#c8324a', S: mix(accent, '#f4f1ea', 0.5) };
    case 'shroom': return { ...common, B: '#fff4dc', S: accent };
    case 'jar': return { ...common, B: mix(color, '#f4e2b8', 0.5) };
    case 'mirror': return { ...common, B: mix(color, accent, 0.45) };
    case 'duoksini':
    case 'gatekeeper': return { ...common, B: mix(color, '#0b0a1e', 0.72), T: '#d8923a', G: '#e8dcc0' };
    case 'imugi': return { ...common, S: mix(accent, '#f4e8c8', 0.45), G: mix(accent, '#ffffff', 0.25) };
    case 'tree': return { ...common, T: color, L: mix(accent, '#2c4a1c', 0.45), S: '#ecdca8' };
    case 'monk': return { ...common, B: '#c8402c' };
    case 'totem': return { ...common, B: mix(color, '#3a1c0c', 0.5) };
    default: return common;
  }
}

const CEL = 'ABSTLRG';

interface Move {
  /** 허리 위가 내려앉는 칸 */
  sink: number;
  /** 날개를 올리고(-) 내린(+) 정도 */
  flap: number;
  lean?: number;
  sx?: number;
  sy?: number;
}

const MOVES: Record<PoseId, Move> = {
  idle0: { sink: 0, flap: -1 },
  idle1: { sink: 1, flap: 0 },
  idle2: { sink: 1, flap: 1 },
  idle3: { sink: 0, flap: 0 },
  walk0: { sink: 0, flap: -1, lean: 0.05 },
  walk1: { sink: 1, flap: 0, lean: 0.08 },
  walk2: { sink: 0, flap: 1, lean: 0.05 },
  walk3: { sink: 1, flap: 0, lean: 0.02 },
  wind0: { sink: 1, flap: -1, lean: -0.07, sx: 1.08, sy: 0.92 },
  wind1: { sink: 1, flap: -1, lean: -0.13, sx: 1.15, sy: 0.85 },
  smear0: { sink: 0, flap: 1, lean: 0.24, sx: 1.2, sy: 0.9 },
  smear1: { sink: 1, flap: 1, lean: 0.17, sx: 1.2, sy: 0.9 },
  follow: { sink: 1, flap: 0, lean: 0.08 },
  hit: { sink: 1, flap: 1, lean: -0.16, sx: 0.95 },
};

export interface YokaiBox {
  w: number;
  h: number;
  x: number;
  y: number;
  /** 몸의 키(떠 있는 높이 포함)와 폭 */
  tall: number;
  wide: number;
}

/** 보스 자리에 선 작은 요괴는 Scale2x로 도트를 다시 찍어 키운다. 화면의 도트 크기는 그대로다. */
const isGrown = (art: YokaiArt, size: number): boolean => size >= 1.8 && art.rows.length < 30;

export function yokaiBox(shape: MonsterShape, size: number): YokaiBox {
  const art = YOKAI[shape];
  const k = isGrown(art, size) ? 2 : 1;
  const w = wide(art.rows) * k;
  const h = art.rows.length * k;
  const lift = (art.float ?? 0) * k;
  return { w: Math.ceil(w * 1.3) + 16, h: h + 12 + lift, x: Math.ceil(w * 0.65) + 8, y: h + 9 + lift, tall: h + lift, wide: w };
}

export function drawYokai(shape: MonsterShape, color: string, accent: string, size: number, pose: PoseId): Sheet {
  const art = YOKAI[shape];
  const grown = isGrown(art, size);
  const k = grown ? 2 : 1;
  const rows: Rows = grown ? scale2(art.rows) : art.rows;
  const box = yokaiBox(shape, size);
  const sheet = new Sheet(box.w, box.h);
  const pal = paletteOf(shape, color, accent);
  const move = MOVES[pose];
  const w = wide(rows);
  const left = box.x - Math.floor(w / 2);
  const foot = box.y - (art.float ?? 0) * k;
  const top = foot - rows.length;
  sheet.stamp(rows, pal, left, top, { cel: CEL });

  if (art.scales) {
    // 비늘: 몸통 안쪽에만 엇갈린 점을 찍는다.
    const { M, L, D } = tones(color);
    sheet.each((c, x, y) => (c !== M ? undefined : (x + (y % 4 < 2 ? 0 : 2)) % 4 === 0 && y % 2 === 0 ? D : (x + (y % 4 < 2 ? 1 : 3)) % 4 === 0 && y % 2 === 0 ? L : undefined));
  }

  const waist = foot - art.waist * k;
  const half = w / 2;
  const { lean = 0, sx = 1, sy = 1 } = move;
  const sink = art.waist > 0 ? move.sink : 0;
  return sheet.warp((x, y) => {
    const up = box.y - 1 - y;
    let u = x;
    let v = y;
    if (lean !== 0 || sx !== 1 || sy !== 1) {
      u = box.x + (x - box.x - up * lean) / sx;
      v = box.y - 1 - up / sy;
    }
    if (art.flap) {
      const out = Math.max(0, Math.abs(u - box.x) - half * 0.25);
      return [u, v - Math.round(out * art.flap * move.flap)];
    }
    // 떠 있는 것은 통째로, 선 것은 허리 위만 내려앉는다.
    if (art.float) return [u, v - sink];
    return [u, v < waist + sink ? v - sink : v];
  });
}
