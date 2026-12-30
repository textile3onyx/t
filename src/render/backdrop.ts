import type { ThemeId } from '../data/stages';
import { alpha, darken, lighten, mix } from '../lib/color';
import { mulberry32 } from '../lib/math';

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
  ash: { skyTop: '#1c1218', skyLow: '#7a3320', glow: '#ff9a4a', far: '#46232a', mid: '#271620', ground: '#33222a', tile: '#5b3b3a', mote: '#ff9a52', drift: -1 },
  frost: { skyTop: '#101b2c', skyLow: '#456f8c', glow: '#d9f3ff', far: '#33506c', mid: '#182a40', ground: '#27394c', tile: '#4b6a80', mote: '#e8f8ff', drift: 1 },
  fungal: { skyTop: '#131c18', skyLow: '#4d6538', glow: '#d8ee8a', far: '#2f4632', mid: '#17271f', ground: '#25331f', tile: '#4a5f36', mote: '#cdea7c', drift: -0.5 },
  cathedral: { skyTop: '#1b1620', skyLow: '#806641', glow: '#ffe6a0', far: '#4b3d3f', mid: '#262029', ground: '#352d31', tile: '#675845', mote: '#ffe3a0', drift: 0.35 },
  abyss: { skyTop: '#0e0a1a', skyLow: '#4a2a6e', glow: '#d79bff', far: '#2f1f4c', mid: '#150e26', ground: '#211733', tile: '#46316a', mote: '#c98aff', drift: -0.8 },
};

export interface Backdrop {
  theme: ThemeId;
  w: number;
  h: number;
  sky: HTMLCanvasElement;
  far: HTMLCanvasElement;
  mid: HTMLCanvasElement;
  ground: HTMLCanvasElement;
}

/** 지평선 높이 비율 */
export const HORIZON = 0.5;

function layer(w: number, h: number, dpr: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w * dpr);
  c.height = Math.ceil(h * dpr);
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.scale(dpr, dpr);
    draw(ctx);
  }
  return c;
}

/** 가로로 이어 붙여도 끊기지 않는 능선 */
function ridge(ctx: CanvasRenderingContext2D, w: number, base: number, amp: number, seed: number, color: string, bottom: number): void {
  const rng = mulberry32(seed);
  const waves = [2, 3, 5, 9, 14].map((f, i) => ({ f, a: amp / (i + 1.4), p: rng() * Math.PI * 2 }));
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  for (let x = 0; x <= w; x += 4) {
    const y = waves.reduce((sum, o) => sum + Math.sin((x / w) * Math.PI * 2 * o.f + o.p) * o.a, base);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, bottom);
  ctx.closePath();
  ctx.fill();
}

function drawProps(ctx: CanvasRenderingContext2D, theme: ThemeId, p: Palette, w: number, base: number, scale: number): void {
  const rng = mulberry32(theme.length * 977 + 11);
  const count = 9;
  for (let i = 0; i < count; i++) {
    const x = ((i + 0.2 + rng() * 0.6) / count) * w;
    const s = scale * (0.75 + rng() * 0.6);
    ctx.save();
    ctx.translate(x, base + 4);
    ctx.scale(rng() > 0.5 ? s : -s, s);
    ctx.fillStyle = p.mid;
    ctx.strokeStyle = p.mid;
    ctx.lineCap = 'round';
    ctx.beginPath();
    switch (theme) {
      case 'ash':
        if (i % 3 === 0) {
          // 무너진 탑
          ctx.fill(new Path2D('M-14 0 L-12 -58 L-15 -58 L-15 -68 L-9 -68 L-9 -63 L-4 -63 L-4 -70 L1 -66 L4 -52 L12 -44 L14 0 Z'));
          ctx.fillStyle = alpha(p.glow, 0.5);
          ctx.fillRect(-5, -44, 4, 8);
        } else {
          // 불탄 나무
          ctx.lineWidth = 5;
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(-3, -24, 2, -48);
          ctx.stroke();
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, -24);
          ctx.lineTo(-15, -42);
          ctx.moveTo(1, -32);
          ctx.lineTo(14, -50);
          ctx.moveTo(2, -44);
          ctx.lineTo(-6, -62);
          ctx.moveTo(-9, -35);
          ctx.lineTo(-19, -36);
          ctx.stroke();
        }
        break;
      case 'frost':
        if (i % 2 === 0) ctx.fill(new Path2D('M-16 0 L-9 -46 L-4 -30 L3 -72 L9 -28 L13 -40 L18 0 Z'));
        else ctx.fill(new Path2D('M0 -66 L10 -44 L6 -44 L15 -24 L9 -24 L18 0 L-18 0 L-9 -24 L-15 -24 L-6 -44 L-10 -44 Z'));
        break;
      case 'fungal':
        ctx.fill(new Path2D('M-4 0 Q-6 -28 -3 -46 L4 -46 Q6 -28 5 0 Z'));
        ctx.fill(new Path2D('M-26 -40 Q-22 -68 0 -68 Q24 -68 27 -40 Q0 -50 -26 -40 Z'));
        ctx.fillStyle = alpha(p.glow, 0.35);
        ctx.fill(new Path2D('M-14 -52 a3 3 0 1 0 6 0 a3 3 0 1 0 -6 0 M4 -57 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0'));
        break;
      case 'cathedral':
        if (i % 2 === 0) {
          ctx.fill(new Path2D('M-9 0 L-8 -62 L-12 -66 L-12 -72 L12 -72 L12 -66 L8 -62 L9 0 Z'));
        } else {
          ctx.fill(new Path2D('M-22 0 L-22 -52 Q-20 -80 0 -88 Q20 -80 22 -52 L22 0 L15 0 L15 -50 Q13 -70 0 -77 Q-13 -70 -15 -50 L-15 0 Z'));
          ctx.fillStyle = alpha(p.glow, 0.13);
          ctx.fill(new Path2D('M-15 0 L-15 -50 Q-13 -70 0 -77 Q13 -70 15 -50 L15 0 Z'));
        }
        break;
      case 'abyss':
        ctx.fill(new Path2D('M-12 0 L-16 -30 L-6 -58 L2 -34 L8 -76 L17 -32 L14 0 Z'));
        ctx.fillStyle = alpha(p.glow, 0.28);
        ctx.fill(new Path2D('M8 -76 L4 -34 L10 -20 L17 -32 Z'));
        break;
    }
    ctx.restore();
  }
}

export function buildBackdrop(theme: ThemeId, w: number, h: number, dpr: number): Backdrop {
  const p = PALETTES[theme];
  const horizon = h * HORIZON;
  const wide = w * 2;
  const res = Math.min(dpr, 2);
  return {
    theme, w, h,
    sky: layer(w, h, res, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 0, horizon + 12);
      g.addColorStop(0, p.skyTop);
      g.addColorStop(0.55, mix(p.skyTop, p.skyLow, 0.45));
      g.addColorStop(1, p.skyLow);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      const cx = w * 0.62;
      const cy = horizon * 0.62;
      const r = Math.max(16, h * 0.085);
      const halo = ctx.createRadialGradient(cx, cy, r * 0.6, cx, cy, r * 5);
      halo.addColorStop(0, alpha(p.glow, 0.5));
      halo.addColorStop(0.35, alpha(p.glow, 0.16));
      halo.addColorStop(1, alpha(p.glow, 0));
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = lighten(p.glow, 0.35);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      if (theme === 'ash' || theme === 'abyss') {
        // 가려진 해
        ctx.fillStyle = mix(p.skyTop, p.skyLow, 0.42);
        ctx.beginPath();
        ctx.arc(cx - r * 0.42, cy - r * 0.2, r * 0.94, 0, Math.PI * 2);
        ctx.fill();
      }
    }),
    far: layer(wide, h, res, (ctx) => {
      ridge(ctx, wide, horizon - h * 0.13, h * 0.09, 71, alpha(p.far, 0.75), horizon + 14);
      ridge(ctx, wide, horizon - h * 0.055, h * 0.06, 137, p.far, horizon + 14);
    }),
    mid: layer(wide, h, res, (ctx) => {
      drawProps(ctx, theme, p, wide, horizon + 4, h / 250);
      ctx.fillStyle = p.mid;
      ctx.fillRect(0, horizon + 2, wide, 14);
    }),
    ground: layer(wide, h, res, (ctx) => {
      const g = ctx.createLinearGradient(0, horizon, 0, h);
      g.addColorStop(0, darken(p.ground, 0.35));
      g.addColorStop(0.3, p.ground);
      g.addColorStop(1, darken(p.ground, 0.5));
      ctx.fillStyle = g;
      ctx.fillRect(0, horizon + 6, wide, h - horizon);
      const rng = mulberry32(theme.length * 31 + 5);
      for (let i = 0; i < 90; i++) {
        const y = horizon + 10 + rng() * rng() * (h - horizon - 10) + rng() * 18;
        const depth = (y - horizon) / (h - horizon);
        ctx.fillStyle = rng() > 0.5 ? alpha(lighten(p.ground, 0.25), 0.35) : alpha(darken(p.ground, 0.6), 0.5);
        ctx.beginPath();
        ctx.ellipse(rng() * wide, y, 2 + depth * 8 * rng(), 0.8 + depth * 1.8, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }),
  };
}

/** 가로로 반복되는 레이어를 scroll만큼 밀어 그린다. */
export function drawLoop(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, w: number, h: number, scroll: number): void {
  const wide = w * 2;
  const x = -(((scroll % wide) + wide) % wide);
  ctx.drawImage(img, x, 0, wide, h);
  if (x + wide < w) ctx.drawImage(img, x + wide, 0, wide, h);
}
