import type { TerrainId } from '../data/terrain';
import type { Theme } from '../data/types';

/*
 * 지형 그림. 한 칸은 16×16 도트이고, 지도 전체를 한 장으로 구워 둔 뒤 화면에 정수배로 붙인다.
 * 물결과 모닥불이 움직이도록 두 장을 굽는다.
 */

export const TILE = 16;

type Tri = [string, string, string];

interface Pal {
  /** 바탕, 그늘, 밝은 면 */
  grass: Tri;
  dirt: Tri;
  sand: Tri;
  /** 나무마다 고르는 잎 색: 그늘, 바탕, 밝은 면 */
  leaf: Tri[];
  trunk: string;
  rock: Tri;
  earth: Tri;
  water: Tri;
  shallow: Tri;
  wood: Tri;
  tent: Tri;
  roof: Tri;
  cap: string;
}

const SUMMER: Pal = {
  grass: ['#5c9e4a', '#4b8a3f', '#79b85e'],
  dirt: ['#c8a56b', '#a98650', '#dcc08c'],
  sand: ['#b9b07a', '#9c935f', '#d2ca96'],
  leaf: [['#2f6b34', '#3f8640', '#5aa653'], ['#2a6238', '#3a7c46', '#52a05c']],
  trunk: '#5a3c22',
  rock: ['#5e5a66', '#85808c', '#aaa6b0'],
  earth: ['#7a5a38', '#96724a', '#b58e62'],
  water: ['#2a5f9e', '#3b78b8', '#6aa6dc'],
  shallow: ['#4d93b8', '#69aecb', '#9ed0e0'],
  wood: ['#6b4423', '#8c5c30', '#ad7a47'],
  tent: ['#a8987a', '#d0c3a8', '#efe6d0'],
  roof: ['#2c3140', '#454c60', '#666f88'],
  cap: '#f1f3f6',
};

const PALS: Record<Theme, Pal> = {
  summer: SUMMER,
  autumn: {
    ...SUMMER,
    grass: ['#9d9a50', '#868340', '#b8b468'],
    sand: ['#b5a77a', '#998b60', '#cfc296'],
    leaf: [['#9c3d1f', '#c55a25', '#e2863a'], ['#8a6a1c', '#b8912a', '#dbb84a'], ['#7a2f22', '#a8432e', '#cf6a45']],
    water: ['#2c5a8e', '#3d72a6', '#6f9ecb'],
  },
  winter: {
    ...SUMMER,
    grass: ['#e2e8ef', '#c6d1dd', '#f8fbff'],
    dirt: ['#b5ad9f', '#978d7c', '#cdc7bb'],
    sand: ['#cdd6e0', '#b0bccb', '#e6edf4'],
    leaf: [['#234a36', '#336649', '#f2f6fa'], ['#1f4433', '#2e5d44', '#e8eef4']],
    rock: ['#565c6b', '#7c8494', '#b5bcc9'],
    earth: ['#75634f', '#927c64', '#d9dfe6'],
    water: ['#26436a', '#345d8a', '#7ea4c8'],
    shallow: ['#5a86a6', '#7da6c0', '#c5dde9'],
    tent: ['#9a8c72', '#c4b89e', '#f4f6f9'],
  },
  thaw: {
    ...SUMMER,
    grass: ['#8c9460', '#77804f', '#a4ab78'],
    dirt: ['#a08862', '#84704e', '#b9a37e'],
    sand: ['#a39c78', '#89825f', '#bbb490'],
    leaf: [['#44552f', '#5b6e43', '#7a8c5d'], ['#4d4a2c', '#68643c', '#868253']],
    water: ['#30557f', '#426f9c', '#7ba0c4'],
  },
  night: {
    ...SUMMER,
    grass: ['#2a4a43', '#213c36', '#375c52'],
    dirt: ['#57514a', '#45403a', '#6b645b'],
    sand: ['#4a5350', '#3b4441', '#5d6763'],
    leaf: [['#11271e', '#1a372a', '#27503c'], ['#0f2420', '#17332c', '#23493f']],
    trunk: '#2b1d12',
    rock: ['#33333f', '#4b4b5a', '#666678'],
    earth: ['#4a3a28', '#5e4a34', '#766046'],
    water: ['#152f52', '#1f4472', '#3d6ba0'],
    shallow: ['#28506b', '#386883', '#5d8fa8'],
    wood: ['#4a3019', '#634122', '#7d5632'],
    tent: ['#665e50', '#8a8170', '#b0a691'],
    roof: ['#1b1f2a', '#2b3040', '#40475c'],
    cap: '#8d97a8',
  },
};

/** 좌표에서 나오는 고정 난수(0~1). 같은 지도는 언제나 같은 그림이 된다. */
function rnd(x: number, y: number, s: number): number {
  let n = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  n ^= n >>> 16;
  return ((n >>> 0) % 10000) / 10000;
}

const WET: TerrainId[] = ['river', 'ford', 'bridge'];
const TRACK: TerrainId[] = ['road', 'bridge', 'gate', 'breach'];

interface Brush {
  px: (x: number, y: number, c: string) => void;
  box: (x: number, y: number, w: number, h: number, c: string) => void;
}

function brush(ctx: CanvasRenderingContext2D, ox: number, oy: number): Brush {
  return {
    px: (x, y, c) => {
      if (x < 0 || y < 0 || x >= TILE || y >= TILE) return;
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    },
    box: (x, y, w, h, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(ox + x, oy + y, w, h);
    },
  };
}

function ground(b: Brush, tri: Tri, tx: number, ty: number, busy = 1): void {
  b.box(0, 0, TILE, TILE, tri[0]);
  for (let i = 0; i < 7 * busy; i++) b.px(Math.floor(rnd(tx, ty, i) * 16), Math.floor(rnd(ty, tx, i + 40) * 16), tri[1]);
  for (let i = 0; i < 4 * busy; i++) b.px(Math.floor(rnd(tx, ty, i + 80) * 16), Math.floor(rnd(ty, tx, i + 120) * 16), tri[2]);
  // 풀포기 하나
  const gx = 2 + Math.floor(rnd(tx, ty, 200) * 12);
  const gy = 3 + Math.floor(rnd(tx, ty, 201) * 11);
  b.px(gx, gy, tri[1]);
  b.px(gx + 1, gy - 1, tri[1]);
  b.px(gx + 2, gy, tri[1]);
}

function tree(b: Brush, cx: number, cy: number, leaf: Tri, trunk: string): void {
  const rows = [
    '..LLL..',
    '.LLMMM.',
    'LLMMMMD',
    'LMMMMDD',
    '.MMDDD.',
    '..DDD..',
  ];
  b.px(cx, cy + 3, trunk);
  b.px(cx, cy + 4, trunk);
  b.px(cx + 1, cy + 4, '#00000030');
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.') continue;
      b.px(cx - 3 + x, cy - 3 + y, ch === 'L' ? leaf[2] : ch === 'M' ? leaf[1] : leaf[0]);
    }
  });
}

/** 이웃이 물이 아닌 쪽에 물가를 그린다. */
function banks(b: Brush, near: (dx: number, dy: number) => TerrainId, edge: string, foam: string): void {
  const dry = (dx: number, dy: number) => !WET.includes(near(dx, dy));
  if (dry(0, -1)) {
    b.box(0, 0, TILE, 1, edge);
    for (let x = 0; x < TILE; x += 3) b.px(x, 1, foam);
  }
  if (dry(0, 1)) {
    b.box(0, TILE - 1, TILE, 1, edge);
    for (let x = 1; x < TILE; x += 3) b.px(x, TILE - 2, foam);
  }
  if (dry(-1, 0)) {
    b.box(0, 0, 1, TILE, edge);
    for (let y = 1; y < TILE; y += 3) b.px(1, y, foam);
  }
  if (dry(1, 0)) {
    b.box(TILE - 1, 0, 1, TILE, edge);
    for (let y = 0; y < TILE; y += 3) b.px(TILE - 2, y, foam);
  }
}

function water(b: Brush, tri: Tri, tx: number, ty: number, frame: number): void {
  b.box(0, 0, TILE, TILE, tri[1]);
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(rnd(tx, ty, i) * 14);
    const y = 1 + Math.floor(rnd(ty, tx, i + 9) * 14);
    b.box(x, y, 2, 1, tri[0]);
  }
  for (let i = 0; i < 3; i++) {
    const x = (Math.floor(rnd(tx, ty, i + 30) * 12) + frame * 2) % 13;
    const y = 2 + Math.floor(rnd(ty, tx, i + 50) * 12);
    b.box(x, y, 3, 1, tri[2]);
  }
}

function bricks(b: Brush, y0: number, y1: number, rock: Tri): void {
  b.box(0, y0, TILE, y1 - y0, rock[1]);
  for (let y = y0; y < y1; y++) {
    const row = y - y0;
    if (row % 3 === 2) {
      b.box(0, y, TILE, 1, rock[0]);
      continue;
    }
    const shift = Math.floor(row / 3) % 2 ? 2 : 0;
    for (let x = shift; x < TILE; x += 5) b.px(x, y, rock[0]);
  }
}

function paint(
  ctx: CanvasRenderingContext2D, pal: Pal, theme: Theme, t: TerrainId, tx: number, ty: number,
  near: (dx: number, dy: number) => TerrainId, frame: number, flooded: boolean,
): void {
  const b = brush(ctx, tx * TILE, ty * TILE);
  const snowy = theme === 'winter';
  switch (t) {
    case 'plain':
      ground(b, pal.grass, tx, ty);
      break;
    case 'low': {
      ground(b, pal.sand, tx, ty);
      for (let i = 0; i < 4; i++) b.px(1 + Math.floor(rnd(tx, ty, 300 + i) * 14), 1 + Math.floor(rnd(ty, tx, 320 + i) * 14), pal.rock[1]);
      if (!snowy) {
        const rx = 2 + Math.floor(rnd(tx, ty, 340) * 11);
        const ry = 6 + Math.floor(rnd(tx, ty, 341) * 7);
        b.box(rx, ry - 3, 1, 4, pal.grass[1]);
        b.box(rx + 2, ry - 2, 1, 3, pal.grass[1]);
      }
      if (flooded) {
        b.box(0, 0, TILE, TILE, `${pal.shallow[1]}cc`);
        for (let i = 0; i < 3; i++) {
          b.box((Math.floor(rnd(tx, ty, 360 + i) * 12) + frame * 2) % 13, 2 + Math.floor(rnd(ty, tx, 370 + i) * 12), 3, 1, pal.shallow[2]);
        }
      }
      break;
    }
    case 'road': {
      ground(b, pal.grass, tx, ty);
      const joins = (dx: number, dy: number) => TRACK.includes(near(dx, dy)) || near(dx, dy) === 'fort' || near(dx, dy) === 'camp';
      const x0 = joins(-1, 0) ? 0 : 3;
      const x1 = joins(1, 0) ? TILE : 13;
      const y0 = joins(0, -1) ? 0 : 3;
      const y1 = joins(0, 1) ? TILE : 13;
      b.box(3, y0, 10, y1 - y0, pal.dirt[0]);
      b.box(x0, 3, x1 - x0, 10, pal.dirt[0]);
      // 길이 두 칸 너비로 이어지면 모서리도 메운다.
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        if (joins(dx, 0) && joins(0, dy) && joins(dx, dy)) b.box(dx < 0 ? 0 : 13, dy < 0 ? 0 : 13, 3, 3, pal.dirt[0]);
      }
      for (let i = 0; i < 6; i++) {
        const x = 3 + Math.floor(rnd(tx, ty, 400 + i) * 10);
        const y = 3 + Math.floor(rnd(ty, tx, 420 + i) * 10);
        b.px(x, y, i % 2 ? pal.dirt[1] : pal.dirt[2]);
      }
      // 바큇자국
      if (y1 - y0 >= x1 - x0) {
        for (let y = y0; y < y1; y += 2) {
          b.px(6, y, pal.dirt[1]);
          b.px(10, y + 1, pal.dirt[1]);
        }
      } else {
        for (let x = x0; x < x1; x += 2) {
          b.px(x, 6, pal.dirt[1]);
          b.px(x + 1, 10, pal.dirt[1]);
        }
      }
      break;
    }
    case 'forest': {
      ground(b, pal.grass, tx, ty);
      const spots: [number, number][] = [[4, 4], [11, 5], [7, 10]];
      spots.forEach(([x, y], i) => {
        const jx = Math.floor(rnd(tx, ty, 500 + i) * 3) - 1;
        const jy = Math.floor(rnd(ty, tx, 510 + i) * 3) - 1;
        const leaf = pal.leaf[Math.floor(rnd(tx, ty, 520 + i) * pal.leaf.length)] ?? pal.leaf[0]!;
        tree(b, x + jx, y + jy, leaf, pal.trunk);
      });
      break;
    }
    case 'hill':
    case 'mound': {
      ground(b, pal.grass, tx, ty);
      const tri = t === 'hill' ? pal.grass : pal.earth;
      const top = t === 'hill' ? 5 : 3;
      const shape: [number, number][] = [[5, 6], [3, 10], [2, 12], [1, 14], [1, 14], [0, 16], [0, 16], [0, 16], [1, 14], [2, 12]];
      shape.forEach(([x, w], i) => {
        const y = top + i;
        if (y >= TILE - 1) return;
        const c = i < 2 ? tri[2] : i < (t === 'hill' ? 6 : 7) ? tri[0] : tri[1];
        b.box(x, y, w, 1, c);
        if (i >= 2) b.box(x + w - 3, y, 3, 1, tri[1]);
      });
      if (t === 'hill') {
        b.box(4, top + 3, 3, 1, tri[2]);
        b.box(9, top + 5, 2, 1, tri[1]);
        if (snowy) b.box(5, top, 6, 1, pal.cap);
      } else {
        // 다져 쌓은 흙의 결과 버팀목
        b.box(2, top + 4, 11, 1, pal.earth[1]);
        b.box(1, top + 7, 13, 1, pal.earth[1]);
        b.box(3, top + 2, 1, 3, pal.wood[0]);
        b.box(11, top + 3, 1, 3, pal.wood[0]);
        b.box(7, top + 5, 1, 3, pal.wood[0]);
      }
      break;
    }
    case 'mountain': {
      ground(b, pal.grass, tx, ty);
      const peak = (ax: number, ay: number, half: number, base: number) => {
        for (let y = ay; y <= base; y++) {
          const w = Math.round(((y - ay) / (base - ay)) * half);
          b.box(ax - w, y, w, 1, pal.rock[2]);
          b.box(ax, y, w + 1, 1, pal.rock[0]);
          b.px(ax, y, pal.rock[1]);
        }
        b.box(ax - 1, ay, 2, 1, pal.cap);
        b.box(ax - 1, ay + 1, 3, 1, pal.cap);
        b.px(ax - 2, ay + 2, pal.cap);
      };
      peak(11, 4, 5, 14);
      peak(5, 1, 6, 14);
      break;
    }
    case 'river':
      water(b, pal.water, tx, ty, frame);
      banks(b, near, pal.water[0], pal.water[2]);
      break;
    case 'ford':
      if (flooded) {
        water(b, pal.water, tx, ty, frame);
        banks(b, near, pal.water[0], pal.water[2]);
        break;
      }
      water(b, pal.shallow, tx, ty, frame);
      for (let i = 0; i < 6; i++) {
        const x = 1 + Math.floor(rnd(tx, ty, 600 + i) * 13);
        const y = 1 + Math.floor(rnd(ty, tx, 620 + i) * 13);
        b.box(x, y, 2, 1, pal.rock[1]);
        b.px(x, y, pal.rock[2]);
      }
      banks(b, near, pal.shallow[0], pal.shallow[2]);
      break;
    case 'bridge': {
      water(b, pal.water, tx, ty, frame);
      banks(b, near, pal.water[0], pal.water[2]);
      const upright = !WET.includes(near(0, -1)) || !WET.includes(near(0, 1));
      if (upright) {
        b.box(3, 0, 10, TILE, pal.wood[1]);
        for (let y = 2; y < TILE; y += 3) b.box(3, y, 10, 1, pal.wood[0]);
        b.box(2, 0, 1, TILE, pal.wood[0]);
        b.box(13, 0, 1, TILE, pal.wood[0]);
        for (let y = 1; y < TILE; y += 5) {
          b.px(2, y, pal.wood[2]);
          b.px(13, y, pal.wood[2]);
        }
      } else {
        b.box(0, 3, TILE, 10, pal.wood[1]);
        for (let x = 2; x < TILE; x += 3) b.box(x, 3, 1, 10, pal.wood[0]);
        b.box(0, 2, TILE, 1, pal.wood[0]);
        b.box(0, 13, TILE, 1, pal.wood[0]);
      }
      break;
    }
    case 'wall': {
      ground(b, pal.grass, tx, ty);
      // 여장(성가퀴)
      b.box(0, 1, TILE, 5, pal.rock[2]);
      for (let x = 0; x < TILE; x += 4) b.box(x + 3, 1, 1, 2, pal.rock[0]);
      b.box(0, 5, TILE, 1, pal.rock[1]);
      bricks(b, 6, 14, pal.rock);
      b.box(0, 14, TILE, 1, '#00000055');
      if (snowy) b.box(0, 0, TILE, 1, pal.cap);
      break;
    }
    case 'breach': {
      ground(b, pal.dirt, tx, ty);
      for (let i = 0; i < 7; i++) {
        const x = Math.floor(rnd(tx, ty, 700 + i) * 13);
        const y = 2 + Math.floor(rnd(ty, tx, 720 + i) * 12);
        b.box(x, y, 3, 2, pal.rock[1]);
        b.box(x, y, 2, 1, pal.rock[2]);
        b.px(x + 2, y + 1, pal.rock[0]);
      }
      break;
    }
    case 'gate': {
      ground(b, pal.dirt, tx, ty);
      bricks(b, 5, 14, pal.rock);
      // 기와지붕
      b.box(0, 0, TILE, 5, pal.roof[1]);
      for (let x = 0; x < TILE; x += 2) b.box(x, 1, 1, 3, pal.roof[0]);
      b.box(0, 0, TILE, 1, snowy ? pal.cap : pal.roof[2]);
      b.box(0, 4, TILE, 1, pal.roof[0]);
      // 문짝
      b.box(3, 6, 10, 9, pal.wood[1]);
      b.box(7, 6, 2, 9, pal.wood[0]);
      b.box(3, 6, 10, 1, pal.wood[0]);
      for (const [x, y] of [[4, 8], [5, 11], [10, 8], [11, 11]] as const) b.px(x, y, '#d4a24c');
      break;
    }
    case 'fort': {
      ground(b, pal.grass, tx, ty);
      b.box(3, 4, 10, 9, pal.dirt[0]);
      for (let x = 2; x <= 13; x++) {
        b.box(x, 3 - (x % 2), 1, 2 + (x % 2), pal.wood[x % 2 ? 1 : 2]);
        b.box(x, 12, 1, 2, pal.wood[x % 2 ? 0 : 1]);
      }
      for (let y = 4; y <= 12; y++) {
        b.px(2, y, pal.wood[0]);
        b.px(13, y, pal.wood[1]);
      }
      if (snowy) for (let x = 2; x <= 13; x += 2) b.px(x, 2, pal.cap);
      break;
    }
    case 'camp': {
      ground(b, pal.grass, tx, ty);
      for (let y = 3; y <= 12; y++) {
        const w = Math.round(((y - 3) / 9) * 6);
        b.box(7 - w, y, w, 1, pal.tent[2]);
        b.box(7, y, w + 1, 1, pal.tent[1]);
      }
      b.box(7, 8, 1, 5, pal.tent[0]);
      b.box(6, 10, 3, 3, '#2a2028');
      b.px(7, 2, pal.wood[0]);
      b.px(7, 1, pal.wood[0]);
      b.box(8, 1, 2, 1, '#c0392b');
      b.box(0, 13, 15, 1, '#00000030');
      if (theme === 'night') {
        // 모닥불
        b.box(12, 12, 3, 1, pal.wood[0]);
        b.px(13, 11, '#ff8a2b');
        b.px(12 + frame, 10, '#ffd257');
        b.px(13, 10, '#ffb13b');
        b.px(13 + (frame ? -1 : 1), 9, '#ffe9a6');
      }
      break;
    }
  }
}

export interface MapArt {
  frames: [HTMLCanvasElement, HTMLCanvasElement];
  /** 밤의 어둠. 모닥불 둘레만 밝다. 낮이면 null. */
  dark: [HTMLCanvasElement, HTMLCanvasElement] | null;
}

function darkness(tiles: TerrainId[], w: number, h: number, frame: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = w * TILE;
  canvas.height = h * TILE;
  const ctx = canvas.getContext('2d')!;
  const fires: [number, number][] = [];
  tiles.forEach((t, i) => {
    if (t === 'camp') fires.push([(i % w) * TILE + 13, Math.floor(i / w) * TILE + 11]);
  });
  const reach = 30 + frame * 2;
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      let d = Infinity;
      for (const [fx, fy] of fires) d = Math.min(d, Math.hypot(x - fx, y - fy));
      // 불빛은 띠를 지어 어두워지고, 띠의 경계는 체크무늬로 섞는다.
      const band = d / reach;
      const checker = (x + y) % 2 === 0;
      let a = 0.58;
      if (band < 0.45) a = 0;
      else if (band < 0.6) a = checker ? 0 : 0.22;
      else if (band < 0.85) a = 0.22;
      else if (band < 1) a = checker ? 0.22 : 0.42;
      else if (band < 1.3) a = 0.42;
      else if (band < 1.45) a = checker ? 0.42 : 0.58;
      if (a) {
        ctx.fillStyle = `rgba(8, 10, 34, ${a})`;
        ctx.fillRect(x, y, 1, 1);
      } else if (band < 0.3) {
        ctx.fillStyle = 'rgba(255, 170, 70, 0.10)';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  return canvas;
}

export function bakeMap(tiles: TerrainId[], w: number, h: number, theme: Theme, flooded: boolean): MapArt {
  const pal = PALS[theme];
  const make = (frame: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = w * TILE;
    canvas.height = h * TILE;
    const ctx = canvas.getContext('2d')!;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const near = (dx: number, dy: number): TerrainId => {
          const nx = x + dx;
          const ny = y + dy;
          // 지도 밖은 같은 지형이 이어지는 것으로 본다.
          if (nx < 0 || ny < 0 || nx >= w || ny >= h) return tiles[y * w + x] ?? 'plain';
          return tiles[ny * w + nx] ?? 'plain';
        };
        paint(ctx, pal, theme, tiles[y * w + x] ?? 'plain', x, y, near, frame, flooded);
      }
    }
    return canvas;
  };
  return {
    frames: [make(0), make(1)],
    dark: theme === 'night' ? [darkness(tiles, w, h, 0), darkness(tiles, w, h, 1)] : null,
  };
}

/** 지형 한 칸만 그린 작은 그림(도움말과 정보 칸에 쓴다). */
export function bakeTile(t: TerrainId, theme: Theme): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = TILE;
  canvas.height = TILE;
  paint(canvas.getContext('2d')!, PALS[theme], theme, t, 0, 0, () => t, 0, false);
  return canvas;
}

export const themeInk = (theme: Theme): string => (theme === 'winter' ? '#3d4a5c' : '#12161f');
