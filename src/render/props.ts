/** 전투 밖 화면에 놓이는 도트 소품. 모루와 던전 삽화 */
import type { DungeonId } from '../store/types';
import { dither, Grid, ink, ramp } from './pixel';

const EDGE = ink('#120b14');
export const ANVIL = { w: 44, h: 40 } as const;

/** 망치가 지나는 자리. 머리의 가운데와 자루 끝, 모루가 눌린 정도 */
const SWING: readonly { hx: number; hy: number; gx: number; gy: number; dent: number }[] = [
  { hx: 26, hy: 9, gx: 40, gy: 15, dent: 0 },
  { hx: 32, hy: 4, gx: 42, gy: 15, dent: 0 },
  { hx: 34, hy: 4, gx: 43, gy: 16, dent: 0 },
  { hx: 23, hy: 14, gx: 40, gy: 15, dent: 1 },
  { hx: 23, hy: 13, gx: 40, gy: 14, dent: 0 },
  { hx: 25, hy: 10, gx: 40, gy: 15, dent: 0 },
];
export const ANVIL_FRAMES = SWING.length;
const SPARKS = [[-9, -6], [-6, -11], [-2, -8], [3, -12], [7, -7], [10, -10], [-12, -3], [12, -3]] as const;

/** frame 0은 쉬는 자세, 3이 내려친 순간이다. heat는 달군 쇠의 등급 색 */
export function anvilGrid(frame: number, heat: string): Grid {
  const g = new Grid(ANVIL.w, ANVIL.h);
  const s = SWING[frame] ?? SWING[0]!;
  const dy = s.dent;
  const steel = ramp('#7d7788');
  const base = ramp('#4a3f4d');
  g.poly([[14, 37], [15, 34], [19, 31], [19, 27], [29, 27], [29, 31], [33, 34], [34, 37]], base.base);
  g.shade(base, 1, 1);
  const top = new Grid(ANVIL.w, ANVIL.h);
  top.poly([[4, 19 + dy], [13, 20 + dy], [36, 20 + dy], [36, 25 + dy], [30, 27 + dy], [29, 29 + dy], [18, 29 + dy], [16, 26 + dy], [9, 23 + dy]], steel.base);
  top.shade(steel, 1, 2);
  g.draw(top, 0, 0);
  // 모루 위의 달군 쇠. 가운데가 하얗게 익는다.
  const hot = ramp(heat);
  g.rect(17, 17 + dy, 13, 3, ink('#ff7a35'));
  g.rect(19, 17 + dy, 9, 2, hot.hi);
  g.rect(21, 17 + dy, 5, 1, ink('#fff6d8'));
  const hammer = new Grid(ANVIL.w, ANVIL.h);
  const wood = ramp('#9a6236');
  hammer.line(s.hx, s.hy, s.gx, s.gy, wood.base, 2.6);
  hammer.shade(wood, 1, 1);
  const len = Math.hypot(s.gx - s.hx, s.gy - s.hy);
  const ux = (s.gx - s.hx) / len;
  const uy = (s.gy - s.hy) / len;
  const head = ramp('#9b95a8');
  // 머리는 자루와 직각이다. 긴 쪽이 위아래로 향한다.
  const at = (a: number, b: number): [number, number] => [s.hx + ux * a - uy * b, s.hy + uy * a + ux * b];
  hammer.poly([at(-3.6, -5), at(3.6, -5), at(3.6, 5), at(-3.6, 5)], head.base);
  hammer.shade(head, 1, 2);
  hammer.outline(EDGE);
  g.outline(EDGE);
  g.draw(hammer, 0, 0);
  if (frame >= 3) {
    const k = (frame - 2) / 3;
    const colors = [ink('#fff6d8'), ink('#ffd27a'), ink('#ff8a3d')];
    SPARKS.forEach(([x, y], i) => {
      const size = frame === 3 ? 2 : 1;
      g.rect(23 + x * (0.5 + k), 17 + y * (0.4 + k) + k * k * 6, size, size, colors[(i + frame) % 3] ?? EDGE);
    });
    if (frame === 3) {
      g.rect(13, 18, 20, 1, ink('#fff6d8'));
      g.rect(22, 11, 2, 12, ink('#fff6d8'));
    }
  }
  return g;
}

const ART = 36;

/** 던전 카드의 삽화. 36×36 도트 */
export function dungeonGrid(id: DungeonId): Grid {
  const g = new Grid(ART, ART);
  const fill = (top: string, low: string) => {
    for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) g.set(x, y, dither(x, y, y / 30) ? ink(low) : ink(top));
  };
  const layer = (paint: (l: Grid) => void, hex: string, a = 1, b = 2) => {
    const l = new Grid(ART, ART);
    paint(l);
    l.shade(ramp(hex), a, b);
    l.outline(EDGE);
    g.draw(l, 0, 0);
  };
  if (id === 'golem') {
    fill('#2a1c22', '#5a3a1c');
    const gold = ramp('#e0a83e');
    layer((l) => {
      l.rect(11, 5, 14, 11, gold.base);
      l.rect(7, 12, 22, 9, gold.base);
      l.rect(4, 13, 5, 12, gold.base);
      l.rect(27, 13, 5, 12, gold.base);
    }, '#e0a83e');
    g.rect(14, 9, 3, 2, ink('#ff5a2c'));
    g.rect(19, 9, 3, 2, ink('#ff5a2c'));
    g.rect(15, 9, 1, 1, ink('#fff0b0'));
    g.rect(20, 9, 1, 1, ink('#fff0b0'));
    g.rect(15, 13, 6, 1, gold.deep);
    for (let row = 0; row < 3; row++) {
      for (let c = -1; c < 5; c++) {
        const x = c * 9 + (row % 2) * 4;
        const y = 21 + row * 5;
        const stone = ramp(row % 2 ? '#8f6a34' : '#a67e40');
        g.rect(x, y, 9, 5, EDGE);
        g.rect(x + 1, y + 1, 8, 4, stone.base);
        g.rect(x + 1, y + 1, 8, 1, stone.hi);
        g.rect(x + 1, y + 4, 8, 1, stone.lo);
      }
    }
  } else if (id === 'brazier') {
    fill('#1c1018', '#5a1c14');
    const flame = (cx: number, top: number, w: number, foot: number, c: string) => {
      for (let y = top; y <= foot; y++) {
        const k = (y - top) / (foot - top);
        const half = w * Math.sin(Math.min(1, k * 1.25) * Math.PI * 0.62) + 0.4;
        const lean = Math.sin(k * 5 + cx) * 1.4 * (1 - k);
        g.rect(Math.round(cx + lean - half), y, Math.round(half * 2), 1, ink(c));
      }
    };
    flame(18, 2, 9, 23, '#c8321c');
    flame(10, 10, 4, 23, '#c8321c');
    flame(26, 9, 4, 23, '#c8321c');
    flame(18, 6, 7, 23, '#ff7a2e');
    flame(18, 11, 5, 23, '#ffc04a');
    flame(18, 16, 3, 23, '#fff0b8');
    const iron = ramp('#5f5364');
    layer((l) => {
      l.poly([[5, 22], [31, 22], [27, 29], [9, 29]], iron.base);
      l.rect(14, 29, 8, 3, iron.base);
      l.rect(10, 32, 16, 2, iron.base);
    }, '#5f5364');
    g.rect(6, 22, 24, 1, ink('#ffb04a'));
    for (const x of [11, 17, 23]) g.rect(x, 25, 2, 2, ink('#c8502a'));
  } else {
    fill('#132126', '#2f5a44');
    g.ellipse(25, 8, 4, 4, ink('#dcefc8'));
    const pillar = (x: number, y: number, w: number, hex: string) => {
      layer((l) => {
        l.rect(x, y + 3, w, 31 - y, ramp(hex).base);
        l.rect(x - 1, y, w + 2, 3, ramp(hex).base);
      }, hex);
      for (let j = y + 6; j < 30; j += 2) g.rect(x + Math.floor(w / 2), j, 1, 1, ramp(hex).lo);
    };
    pillar(5, 12, 5, '#7f9e8a');
    pillar(26, 17, 5, '#7f9e8a');
    pillar(14, 6, 7, '#a9c6b2');
    const moss = ramp('#4f9a5c');
    for (let x = 0; x < ART; x++) {
      const h = 3 + Math.round(Math.sin(x * 0.7) + Math.sin(x * 1.9));
      g.rect(x, ART - h, 1, h, moss.base);
      g.rect(x, ART - h, 1, 1, moss.hi);
      if (dither(x, 0, 0.4)) g.rect(x, ART - h + 1, 1, h, moss.lo);
    }
    for (const [x, y] of [[13, 9], [14, 13], [21, 10], [5, 16], [30, 21], [20, 18]] as const) g.rect(x, y, 2, 3, moss.base);
  }
  return g;
}
