import type { SkillVfx } from '../data/heroes';
import { dither } from './pixel';

/** 기술 이펙트. 모두 도트 버퍼에 정수 좌표의 네모만 찍는다. p는 0~1 진행도 */
type Ctx = CanvasRenderingContext2D;

export function dot(ctx: Ctx, x: number, y: number, w = 1, h = 1): void {
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

export function pixelLine(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, t = 1): void {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / Math.max(1, t * 0.7)));
  const o = (t - 1) / 2;
  for (let i = 0; i <= n; i++) dot(ctx, x0 + ((x1 - x0) * i) / n - o, y0 + ((y1 - y0) * i) / n - o, t, t);
}

/** 도트로 찍은 타원 고리. gap을 주면 점선이 돌아간다. */
export function pixelRing(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, gap = 0, spin = 0, t = 1): void {
  const n = Math.max(8, Math.ceil(Math.max(rx, ry) * 6.6));
  for (let i = 0; i < n; i++) {
    if (gap > 0 && (i + Math.floor(spin)) % (gap * 2) >= gap) continue;
    const a = (i / n) * Math.PI * 2;
    dot(ctx, cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, t, t);
  }
}

/**
 * 도트 하나를 1/k 크기로 줄여 그린다. 시트 그림 곁에 놓이는 이펙트는 이렇게 가늘게 찍어야 굵기가 어울린다.
 * draw 안의 좌표는 (x, y)가 원점이고 길이는 모두 k배로 넘긴다.
 */
export function fine(ctx: Ctx, x: number, y: number, k: number, draw: () => void): void {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(1 / k, 1 / k);
  draw();
  ctx.restore();
}

/** 채운 원. density가 1보다 작으면 성긴 디더링 */
export function pixelDisc(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, density = 1): void {
  const x0 = Math.round(cx);
  const y0 = Math.round(cy);
  for (let y = -Math.ceil(ry); y <= ry; y++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.4)) ** 2)));
    if (density >= 1) ctx.fillRect(x0 - half, y0 + y, half * 2 + 1, 1);
    else for (let x = -half; x <= half; x++) if (dither(x0 + x, y0 + y, density)) ctx.fillRect(x0 + x, y0 + y, 1, 1);
  }
}

/** 마디마다 꺾이는 번개. 흰 심 바깥에 색을 한 겹 두른다. */
export function pixelBolt(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, t: number, seed: number, amp = 1): void {
  const steps = 6;
  const pts: [number, number][] = [[x0, y0]];
  for (let i = 1; i < steps; i++) {
    const q = i / steps;
    const n = Math.sin(seed * 12.9 + i * 78.2) * 43758.5;
    const k = n - Math.floor(n) - 0.5;
    const m = Math.sin(seed * 3.7 + i * 31.4) * 9631.3;
    pts.push([x0 + (x1 - x0) * q + k * 11 * amp, y0 + (y1 - y0) * q + (m - Math.floor(m) - 0.5) * 8 * amp]);
  }
  pts.push([x1, y1]);
  for (const [w, c] of [[t + 2 * amp, color], [t, '#fffdf0']] as const) {
    ctx.fillStyle = c;
    for (let i = 0; i + 1 < pts.length; i++) {
      const [ax, ay] = pts[i] as [number, number];
      const [bx, by] = pts[i + 1] as [number, number];
      pixelLine(ctx, ax, ay, bx, by, w);
    }
  }
}

/** 관통 빔. 흰 심 → 밝은 색 → 속성색 → 디더링 가장자리. 머리부터 뻗고 꼬리부터 사라진다. */
export function pixelBeam(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, lite: string, thick: number, p: number): void {
  const dir = Math.sign(x1 - x0) || 1;
  const n = Math.round(Math.abs(x1 - x0));
  const head = Math.min(1, p / 0.3);
  const tail = Math.max(0, (p - 0.45) / 0.55);
  const slim = p < 0.3 ? 0.6 + p * 1.6 : 1 - tail * 0.65;
  for (let i = Math.floor(n * tail * 0.7); i < n * head; i++) {
    const u = i / n;
    const x = Math.round(x0) + i * dir;
    const y = Math.round(y0 + (y1 - y0) * u);
    const w = thick * slim * Math.min(1, 0.45 + u * 1.4) * (u > 0.94 ? (1 - u) / 0.06 : 1);
    const a = Math.max(0, Math.round(w));
    const b = Math.max(0, Math.round(w * 0.66));
    const c = Math.max(0, Math.round(w * 0.32));
    ctx.fillStyle = color;
    for (const e of [-a - 1, a + 1]) if (dither(x, y + e, 0.45)) ctx.fillRect(x, y + e, 1, 1);
    ctx.fillRect(x, y - a, 1, a * 2 + 1);
    ctx.fillStyle = lite;
    ctx.fillRect(x, y - b, 1, b * 2 + 1);
    if (tail < 0.6) {
      ctx.fillStyle = '#fffdf2';
      ctx.fillRect(x, y - c, 1, c * 2 + 1);
    }
  }
}

const FLAMES = ['#c8301a', '#ff7a22', '#ffc94a', '#fff6cc'] as const;

/** 바닥에서 솟는 불기둥. x는 가운데, y는 바닥 */
export function pixelFlame(ctx: Ctx, x: number, y: number, w: number, h: number, time: number, k = 1): void {
  const half = Math.round(w / 2);
  for (let i = -half; i <= half; i++) {
    const edge = 1 - Math.abs(i) / (half + 1);
    const wave = 0.72 + 0.28 * Math.sin(time * 19 + i * 1.9) * Math.sin(time * 11 + i * 0.7);
    const top = h * Math.sqrt(edge) * wave * k;
    FLAMES.forEach((c, j) => {
      const part = Math.round(top * (1 - j * 0.26));
      if (part <= 0 || edge < j * 0.17) return;
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x) + i, Math.round(y) - part, 1, part);
    });
  }
}

function spike(ctx: Ctx, x: number, base: number, h: number, w: number, lean: number, light: string, dark: string): void {
  for (let j = 0; j < h; j++) {
    const half = w * (1 - j / h);
    const cx = Math.round(x + lean * (j / h));
    const a = Math.round(half);
    ctx.fillStyle = dark;
    ctx.fillRect(cx - a, base - j, a * 2 + 1, 1);
    ctx.fillStyle = light;
    ctx.fillRect(cx - a, base - j, Math.max(1, a), 1);
  }
}

export const VFX_COLOR: Record<SkillVfx, string> = {
  slash: '#d8f08a', flame: '#ff8a3d', ice: '#8fdcff', root: '#9fd85a', beam: '#ffe07a',
  void: '#b06aff', quake: '#e8a85a', lightning: '#ffe45a', wave: '#58c8f0', blood: '#ff4a6a',
};

/** 대상 하나에 얹는 기술 이펙트. 베기 계열은 렌더러가 스미어로 그리므로 여기에는 없다. sky는 화면 맨 위의 y */
export function drawVfx(ctx: Ctx, vfx: SkillVfx, x: number, y: number, size: number, p: number, time: number, sky = 0): void {
  // 크기에 견준 굵기. 기준 키(22)에서 1이다
  const u = Math.max(1, size / 22);
  const wide = (n: number) => Math.max(1, Math.round(n * u));
  const base = Math.round(y + size * 0.5);
  switch (vfx) {
    case 'flame': {
      const k = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
      pixelFlame(ctx, x, base, size * 0.8, size * 1.25, time, k);
      break;
    }
    case 'ice': {
      const k = p < 0.2 ? p / 0.2 : p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1;
      for (let i = 0; i < 5; i++) {
        const ox = (i - 2) * size * 0.2;
        spike(ctx, x + ox, base, Math.round(size * (0.55 + ((i * 37) % 10) / 16) * k), 2.6 * u, ox * 0.35, '#eefcff', i % 2 ? '#8fdcff' : '#4fa6dc');
      }
      break;
    }
    case 'root': {
      const k = Math.min(1, p * 2.6);
      for (let i = 0; i < 4; i++) {
        const dir = i % 2 ? 1 : -1;
        const knots = Math.round(14 * Math.sqrt(u));
        for (let j = 0; j <= knots * k; j++) {
          const q = j / knots;
          if (p > 0.65 && q > 1 - (p - 0.65) / 0.35) break;
          const rx = x + dir * u * (3 + i * 2.5 + 8 * Math.sin(q * Math.PI) - q * (6 + i * 2.5));
          ctx.fillStyle = i < 2 ? '#4f7a2a' : '#8fc04a';
          dot(ctx, rx, base - q * size * 0.9, wide(q < 0.6 ? 2.4 : 1.6), wide(1.8));
          if (j % 4 === 2) {
            ctx.fillStyle = '#d4f08a';
            dot(ctx, rx + dir * 2 * u, base - q * size * 0.9 - 1, wide(2), wide(1));
          }
        }
      }
      break;
    }
    case 'beam': {
      const w = size * 0.42 * (p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85);
      const half = Math.round(w);
      for (let i = -half - 2; i <= half + 2; i++) {
        const u = Math.abs(i) / Math.max(1, w);
        const cx = Math.round(x) + i;
        if (u > 1) {
          ctx.fillStyle = '#ffcf4a';
          for (let yy = Math.ceil(sky) + (cx & 1); yy < base; yy += 2) ctx.fillRect(cx, yy, 1, 1);
        } else {
          ctx.fillStyle = u < 0.4 ? '#fffdf2' : u < 0.72 ? '#fff0a8' : '#ffcf4a';
          ctx.fillRect(cx, sky, 1, base - sky);
        }
      }
      ctx.fillStyle = '#fff6cc';
      pixelRing(ctx, x, base, size * 0.7 * Math.min(1, p * 2.5), size * 0.2 * Math.min(1, p * 2.5), 0, 0, 1);
      break;
    }
    case 'void': {
      const r = size * 0.62 * Math.sin(Math.min(1, p * 1.5) * Math.PI * 0.5) * (p > 0.7 ? 1 - (p - 0.7) / 0.3 : 1);
      ctx.fillStyle = '#7a3ad0';
      pixelDisc(ctx, x, y, r + 2 * u, r + 2 * u, 0.5);
      ctx.fillStyle = '#12061f';
      pixelDisc(ctx, x, y, r, r);
      for (let i = 0; i < 26; i++) {
        const a = i * 0.42 + time * 9;
        const d = r * (1.35 - (i / 26) * 1.1);
        ctx.fillStyle = i % 5 === 0 ? '#fbeaff' : i % 2 ? '#b06aff' : '#ff7ae0';
        dot(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, wide(i < 8 ? 1.6 : 1), wide(i < 8 ? 1.6 : 1));
      }
      break;
    }
    case 'quake': {
      const k = p < 0.25 ? p / 0.25 : p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
      for (const [ox, h] of [[-9, 0.5], [-4, 0.8], [2, 1], [7, 0.65], [12, 0.4]] as const) spike(ctx, x + ox * u, base, Math.round(size * 0.75 * h * k), 2.8 * u, ox * 0.4 * u, '#f0c890', '#8a5a34');
      ctx.fillStyle = '#ffd9a0';
      pixelRing(ctx, x, base, size * (0.4 + p), size * (0.4 + p) * 0.28, 3, 0, 2);
      break;
    }
    case 'lightning': {
      const seed = Math.floor(p * 6) + Math.round(x);
      if (Math.floor(p * 12) % 3 !== 2) pixelBolt(ctx, x + 7 * u, sky, x, base, '#ffd23a', wide(1), seed, u);
      ctx.fillStyle = '#fff6b0';
      pixelRing(ctx, x, base, size * 0.6 * p + 3, (size * 0.6 * p + 3) * 0.3);
      break;
    }
    default:
  }
}
