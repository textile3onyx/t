import type { Cutscene, SceneryId } from '../data/cutscenes';
import { getHero } from '../data/heroes';
import { mix } from '../lib/color';
import { drawSmear, newParticle, newSmear, Pool } from './fx';
import type { PoseId } from './heroSprite';
import { blend, dither, Grid, ink, toCanvas } from './pixel';
import { ELEMENT_PALETTES } from './pixelArtKit';
import { backgroundImage } from './spriteAssets';
import { drawFrame, eyesOf, heroFigure, KIT, shade, wispFrames, type KitElement } from './sprites';
import { dot, pixelBolt, pixelDisc, pixelFlame, pixelLine } from './vfx';

type Ctx = CanvasRenderingContext2D;

/** 장면의 박자(초). 암전 → 섬광 → 실루엣 → 일격과 함께 본색 → 이름과 대사 */
export const SCENE = { slash: 0.18, shape: 0.55, wind: 1.05, strike: 1.45, title: 1.75, line: 2.05, end: 3.6 } as const;

/** 도트 영웅을 키우는 배수. 장면의 도트 하나가 3픽셀이라 화면에서는 여섯 배가 된다. */
const ZOOM = 2;
/** 발밑에서 가슴까지의 높이 */
const CHEST = 24;

export type SceneEvent = 'slash' | 'strike' | 'end';

interface Mote {
  x: number;
  y: number;
  s: number;
  p: number;
}

const wrap = (v: number, n: number) => ((v % n) + n) % n;
const easeOut = (p: number) => 1 - (1 - p) ** 3;

/** 처음 만난 고등급 영웅의 등장 장면. 도트 버퍼에 그리고, 소리를 낼 순간을 알려 준다. */
export class CutsceneShow {
  t = 0;
  private shake = 0;
  private readonly smears = new Pool(10, newSmear);
  private readonly motes: Mote[];
  private readonly sparks = new Pool(90, newParticle);
  private readonly el: KitElement;
  private back: { dark: HTMLCanvasElement; lit: HTMLCanvasElement } | null = null;
  private readonly lite: string;

  constructor(private readonly id: string, private readonly scene: Cutscene, private readonly calm: boolean) {
    this.motes = Array.from({ length: calm ? 16 : 64 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), p: Math.random() * 6.28 }));
    this.lite = mix(scene.color, '#ffffff', 0.55);
    this.el = KIT[getHero(id).element];
  }

  get offset(): { x: number; y: number } {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return { x: (Math.random() - 0.5) * this.shake, y: (Math.random() - 0.5) * this.shake };
  }

  frame(ctx: Ctx, w: number, h: number, dt: number): SceneEvent | null {
    const was = this.t;
    this.t += dt;
    const t = this.t;
    const passed = (at: number) => was < at && t >= at;
    let event: SceneEvent | null = null;
    if (passed(SCENE.slash)) event = 'slash';
    if (passed(SCENE.strike)) {
      event = 'strike';
      this.shake = this.calm ? 0 : 8;
      this.explode(Math.round(w * 0.46), Math.round(h * 0.56) - CHEST);
    }
    if (passed(SCENE.end)) event = 'end';
    this.shake = Math.max(0, this.shake - dt * 9);

    const cx = Math.round(w * 0.46);
    const foot = Math.round(h * 0.56);
    const lit = t >= SCENE.strike;
    ctx.fillStyle = '#04060f';
    ctx.fillRect(0, 0, w, h);
    if (t >= SCENE.shape) {
      const back = (this.back ??= this.nightBack(w, h, cx, foot, ctx.getTransform().a) ?? this.paintBack(w, h, cx, foot - CHEST));
      ctx.drawImage(lit ? back.lit : back.dark, 0, 0, w, h);
      const power = lit ? 1 : 0.35 * ((t - SCENE.shape) / (SCENE.strike - SCENE.shape));
      this.scenery(ctx, this.scene.scenery, w, h, foot, power, false);
      // 발밑의 어두운 땅
      ctx.fillStyle = '#060a18';
      for (let y = foot + 1; y < h; y++) {
        const q = (y - foot) / 16;
        if (q >= 1) {
          ctx.fillRect(0, y, w, h - y);
          break;
        }
        for (let x = 0; x < w; x++) if (dither(x, y, q)) ctx.fillRect(x, y, 1, 1);
      }
      this.drawHero(ctx, cx, foot, lit);
      this.spawn(cx, foot - CHEST, was, t);
      for (const s of this.smears.items) {
        if (!s.on) continue;
        s.t += dt;
        if (s.t >= s.dur) s.on = false;
        else if (s.t >= 0) {
          // 전투의 참격을 두 배로 키워 화면을 가른다.
          ctx.save();
          ctx.translate(s.x, s.y);
          ctx.scale(ZOOM, ZOOM);
          drawSmear(ctx, { ...s, x: 0, y: 0 });
          ctx.restore();
        }
      }
      this.drawSparks(ctx, dt);
      if (lit) this.scenery(ctx, this.scene.scenery, w, h, foot, power, true);
    }
    this.drawSlash(ctx, w, h);
    const flash = 1 - (t - SCENE.strike) / 0.22;
    if (lit && flash > 0) {
      ctx.fillStyle = flash > 0.6 && !this.calm ? '#FFFFFF' : this.lite;
      if (flash > 0.6 && !this.calm) ctx.fillRect(0, 0, w, h);
      else for (let y = 0; y < h; y++) for (let x = y & 1; x < w; x += 2) if (dither(x, y, flash)) ctx.fillRect(x, y, 1, 1);
    }
    return event;
  }

  /** 암전을 가르는 사선 섬광 */
  private drawSlash(ctx: Ctx, w: number, h: number): void {
    const p = (this.t - SCENE.slash) / 0.5;
    if (p < 0 || p > 1) return;
    const head = easeOut(Math.min(1, p / 0.45));
    const tail = Math.max(0, (p - 0.35) / 0.65);
    const n = w + 20;
    for (let i = Math.floor(n * tail); i < n * head; i++) {
      const u = i / n;
      const x = i - 10;
      const y = Math.round(h * 0.66 - u * h * 0.34);
      const thick = 7 * Math.sin(Math.min(1, u * 1.15) * Math.PI) * (1 - tail * 0.8);
      const a = Math.round(thick);
      ctx.fillStyle = this.scene.color;
      for (let k = 1; k <= 4; k++) for (const s of [-1, 1]) if (dither(x, y + s * (a + k), 0.6 - k * 0.13)) ctx.fillRect(x, y + s * (a + k), 1, 1);
      ctx.fillRect(x, y - a, 1, a * 2 + 1);
      ctx.fillStyle = this.lite;
      ctx.fillRect(x, y - Math.round(thick * 0.6), 1, Math.round(thick * 0.6) * 2 + 1);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(x, y - Math.round(thick * 0.3), 1, Math.round(thick * 0.3) * 2 + 1);
    }
  }

  private spawn(x: number, y: number, was: number, now: number): void {
    for (const m of this.scene.smears) {
      const at = SCENE.strike - 0.04 + m.at;
      if (was >= at || now < at) continue;
      const s = this.smears.take();
      const blast = m.cut === 'blast';
      Object.assign(s, {
        kind: blast ? 'pillar' : 'arc', el: this.el, cut: m.cut === 'rise' || m.cut === 'slam' ? m.cut : 'slash', stab: m.cut === 'stab',
        x: x + (m.x ?? 0), y: y + (m.y ?? 0) + (blast ? CHEST : 0), big: m.cut !== 'stab', flip: 1, t: 0, dur: blast ? 0.6 : 0.36,
      });
    }
  }

  private pose(): PoseId {
    const { t } = this;
    if (t < SCENE.wind) return (['idle0', 'idle1', 'idle2', 'idle3'] as const)[Math.floor(t * 4) % 4] ?? 'idle0';
    if (t < SCENE.strike - 0.04) return t < SCENE.wind + 0.16 ? 'wind0' : 'wind1';
    const after = t - SCENE.strike;
    if (after < 0.34) return Math.floor((after + 0.04) / 0.09) % 2 ? 'smear1' : 'smear0';
    if (after < 0.8) return 'follow';
    return (['idle0', 'idle1', 'idle2', 'idle3'] as const)[Math.floor(t * 4) % 4] ?? 'idle0';
  }

  private explode(x: number, y: number): void {
    const { L, M } = ELEMENT_PALETTES[this.el];
    for (let i = 0; i < (this.calm ? 10 : 80); i++) {
      const p = this.sparks.take();
      const a = Math.random() * Math.PI * 2;
      const v = 40 + Math.random() * 130;
      Object.assign(p, { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 20, g: 70, t: 0, dur: 0.5 + Math.random() * 0.7, r: 4, color: i % 4 === 0 ? '#FFFFFF' : i % 2 ? L : M });
    }
  }

  private drawSparks(ctx: Ctx, dt: number): void {
    for (const p of this.sparks.items) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.dur) {
        p.on = false;
        continue;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const r = Math.max(1, Math.ceil(p.r * (1 - p.t / p.dur)));
      ctx.fillStyle = p.color;
      dot(ctx, p.x, p.y, r, r);
    }
  }

  private drawHero(ctx: Ctx, x: number, y: number, lit: boolean): void {
    const pose = this.pose();
    const rise = this.t < SCENE.wind ? Math.round((1 - easeOut(Math.min(1, (this.t - SCENE.shape) / 0.35))) * 12) : 0;
    const at = x + (pose === 'smear0' || pose === 'smear1' ? 7 : pose === 'wind1' ? -4 : 0);
    const f = heroFigure(this.id, pose, ZOOM, ctx.getTransform().a);
    if (lit) this.drawWisps(ctx, x, y);
    // 뒤에서 비치는 속성색 테두리
    const rim = shade(f, lit ? this.lite : this.scene.color);
    for (const [ox, oy] of [[-1, 0], [1, 0], [0, -1]] as const) drawFrame(ctx, rim, f, at + ox, y + rise + oy, 1);
    drawFrame(ctx, lit ? f.img : shade(f, '#04060f'), f, at, y + rise, 1);
    if (lit || pose.startsWith('wind')) return;
    // 어둠 속에서 먼저 눈만 켜진다.
    const glare = Math.min(1, (this.t - SCENE.shape) / 0.25);
    for (const e of eyesOf(this.id, f)) {
      ctx.fillStyle = this.scene.color;
      dot(ctx, at + e.x - 1, y + rise + e.y - 1, e.w + 2, 4 * glare);
      ctx.fillStyle = '#FFFFFF';
      dot(ctx, at + e.x, y + rise + e.y, e.w, 2);
    }
  }

  /** 본색이 드러나면 도깨비불이 튀어나와 둘레를 맴돈다. */
  private drawWisps(ctx: Ctx, x: number, y: number): void {
    const art = wispFrames(this.el);
    const open = easeOut(Math.min(1, (this.t - SCENE.strike) / 0.5));
    for (let i = 0; i < 6; i++) {
      const a = this.t * 1.3 + (i * Math.PI) / 3;
      const img = art[Math.floor(this.t * 8 + i) % 2];
      if (img) ctx.drawImage(img, Math.round(x + Math.cos(a) * 42 * open) - 4, Math.round(y - 26 + Math.sin(a * 1.4) * 22 * open) - 4, 8, 8);
    }
  }

  /** bg_night의 밤거리를 속성색으로 물들인 배경. 돌마당의 뒤쪽 모서리를 발밑에 맞춘다. 시트가 없으면 null */
  private nightBack(w: number, h: number, cx: number, foot: number, px: number): { dark: HTMLCanvasElement; lit: HTMLCanvasElement } | null {
    const src = backgroundImage();
    if (!src) return null;
    const { color, deep } = this.scene;
    const paint = (wash: string, glow: string, reach: number, veil: number) => {
      const out = document.createElement('canvas');
      out.width = Math.round(w * px);
      out.height = Math.round(h * px);
      const g = out.getContext('2d');
      if (!g) return out;
      const [W, H, y0] = [out.width, out.height, foot * px];
      const k = Math.max(y0 / (src.naturalHeight * 0.788), W / src.naturalWidth);
      g.imageSmoothingEnabled = k < 1;
      g.drawImage(src, W * 0.5 - src.naturalWidth * k * 0.57, y0 - src.naturalHeight * k * 0.788, src.naturalWidth * k, src.naturalHeight * k);
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = wash;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'screen';
      const halo = g.createRadialGradient(cx * px, (foot - CHEST) * px, 0, cx * px, (foot - CHEST) * px, W * reach);
      halo.addColorStop(0, glow);
      halo.addColorStop(1, `${glow.slice(0, 7)}00`);
      g.fillStyle = halo;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = `rgba(4,6,15,${veil})`;
      g.fillRect(0, 0, W, H);
      return out;
    };
    return { dark: paint(deep, `${color}40`, 0.6, 0.45), lit: paint(mix(color, '#ffffff', 0.42), `${color}c0`, 0.95, 0) };
  }

  private paintBack(w: number, h: number, cx: number, cy: number): { dark: HTMLCanvasElement; lit: HTMLCanvasElement } {
    const night = ink('#04060f');
    const deep = ink(this.scene.deep);
    const color = ink(this.scene.color);
    const paint = (reach: number, tones: readonly number[]) => {
      const g = new Grid(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const v = Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 0.8) / reach) * (tones.length - 1);
          const i = Math.min(tones.length - 2, Math.floor(v));
          g.d[y * w + x] = (dither(x, y, v - i) ? tones[i + 1] : tones[i]) ?? night;
        }
      }
      return toCanvas(g);
    };
    return {
      dark: paint(w * 0.75, [night, blend(night, deep, 0.6), deep, blend(deep, color, 0.35)]),
      lit: paint(w * 1.35, [night, blend(night, deep, 0.7), deep, blend(deep, color, 0.35), blend(deep, color, 0.7), color]),
    };
  }

  // ── 영웅마다 다른 배경 ────────────────────────────────────────
  private scenery(ctx: Ctx, kind: SceneryId, w: number, h: number, foot: number, k: number, front: boolean): void {
    const { t, scene, lite } = this;
    const c = scene.color;
    const each = (fn: (m: Mote, i: number) => void) => this.motes.forEach((m, i) => {
      if (i / this.motes.length < k && (i % 3 === 0) === front) fn(m, i);
    });
    const bolt = (x: number, y0: number, y1: number, seed: number, thick = 1) => pixelBolt(ctx, x, y0, x + ((seed * 17) % 23) - 11, y1, c, thick, seed);
    const beat = Math.floor(t * 9);
    switch (kind) {
      case 'flame':
        if (!front) for (let i = 0; i < 6; i++) pixelFlame(ctx, (i + 0.5) * (w / 6), foot + 3, 17, (46 + ((i * 53) % 44)) * k, t + i * 0.9);
        each((m, i) => {
          // 불티와 함께 떠오르는 깃털
          ctx.fillStyle = i % 4 ? c : lite;
          const y = wrap(m.y * h - t * 46 * m.s, foot);
          dot(ctx, m.x * w + Math.sin(t * 2 + m.p) * 5, y, i % 4 ? 1 : 3, i % 5 ? 1 : 2);
        });
        break;
      case 'judgment':
        if (!front) for (let i = 0; i < 5; i++) if ((beat + i * 2) % 5 < 2 && k >= 1) bolt(((i * 41 + beat * 13) % 100) / 100 * w, -2, foot - ((i * 7) % 12), beat + i, i % 2 ? 1 : 2);
        each((m, i) => {
          ctx.fillStyle = i % 3 ? '#fff6d0' : c;
          const x = m.x * w + Math.sin(t * 1.6 + m.p) * 7;
          const y = wrap(m.y * h + t * 13 * m.s, foot + 6);
          dot(ctx, x, y, 3, 1);
          dot(ctx, x + 1, y + 1, 2, 1);
        });
        break;
      case 'tide':
        for (let layer = front ? 2 : 0; layer < (front ? 3 : 2); layer++) {
          const base = foot - (front ? -8 : (30 - layer * 15) * k);
          for (let x = 0; x < w; x++) {
            const y = Math.round(base + Math.sin(x * 0.11 + t * (2.4 + layer) + layer * 2) * 5 + Math.sin(x * 0.23 - t * 1.7) * 2);
            ctx.fillStyle = mix(scene.deep, c, 0.25 + layer * 0.22);
            if (front) {
              // 앞 물결은 아래로 갈수록 성글어져 이름과 대사를 가리지 않는다.
              for (let j = 0; j < 13; j++) if (dither(x, y + j, 1.15 - j / 12)) ctx.fillRect(x, y + j, 1, 1);
            } else ctx.fillRect(x, y, 1, foot - y + 2);
            ctx.fillStyle = '#eafcff';
            ctx.fillRect(x, y, 1, x % 7 < 4 ? 2 : 1);
          }
        }
        each((m) => {
          ctx.fillStyle = lite;
          dot(ctx, m.x * w, wrap(m.y * h - t * 26 * m.s, foot), 1, m.s > 1 ? 2 : 1);
        });
        break;
      case 'void':
        if (!front) {
          ctx.fillStyle = '#0a0414';
          pixelDisc(ctx, w * 0.46, foot - 34, 38 * k, 38 * k);
          for (let i = 0; i < 90 * k; i++) {
            const a = i * 0.37 + t * 2.6;
            const d = 40 * k * (1.25 - (i / 90) * 0.95);
            ctx.fillStyle = i % 6 === 0 ? '#fbeaff' : i % 2 ? c : '#6a34c0';
            dot(ctx, w * 0.46 + Math.cos(a) * d, foot - 34 + Math.sin(a) * d * 0.9, i % 4 ? 1 : 2, 1);
          }
          if (k >= 1 && beat % 4 < 2) bolt(beat % 8 < 4 ? w * 0.12 : w * 0.88, -2, foot, beat, 1);
        }
        each((m) => {
          ctx.fillStyle = c;
          dot(ctx, m.x * w, wrap(m.y * h - t * 18 * m.s, foot + 12), 1, 2);
        });
        break;
      case 'roots':
        if (!front) {
          for (let i = 0; i < 7; i++) {
            const x0 = ((i + 0.5) / 7) * w;
            const top = (52 + ((i * 31) % 40)) * k;
            for (let j = 0; j < top; j++) {
              const x = x0 + Math.sin(j * 0.09 + i * 2) * 7;
              ctx.fillStyle = i % 2 ? '#3c5a22' : '#5a4326';
              dot(ctx, x, foot + 3 - j, j < top * 0.6 ? 4 : 2, 1);
              ctx.fillStyle = i % 2 ? '#6a9438' : '#8a6a3c';
              dot(ctx, x, foot + 3 - j, 1, 1);
              if (j % 13 === 6) {
                ctx.fillStyle = c;
                dot(ctx, x + (j % 2 ? 4 : -3), foot + 2 - j, 3, 2);
              }
            }
          }
        }
        each((m, i) => {
          ctx.fillStyle = i % 2 ? c : lite;
          dot(ctx, m.x * w + Math.sin(t * 1.8 + m.p) * 9, wrap(m.y * h + t * 15 * m.s, foot + 8), 2, 1);
        });
        break;
      case 'beams':
        if (!front) {
          for (let i = 0; i < 5; i++) {
            const x0 = w * (0.05 + i * 0.24) + Math.sin(t * 0.8 + i) * 4;
            const wide = 4 + (i % 3) * 3;
            for (let y = 0; y < foot; y++) {
              const x = Math.round(x0 + (w * 0.46 - x0) * (y / foot) * 0.35);
              for (let j = -wide; j <= wide; j++) if (dither(x + j, y, (0.62 - Math.abs(j) / wide / 2) * k)) {
                ctx.fillStyle = Math.abs(j) < wide * 0.35 ? '#fffdf0' : c;
                ctx.fillRect(x + j, y, 1, 1);
              }
            }
          }
        }
        each((m) => {
          ctx.fillStyle = Math.sin(t * 5 + m.p) > 0 ? '#fffdf0' : c;
          dot(ctx, m.x * w, wrap(m.y * h - t * 11 * m.s, foot), 1, 1);
        });
        break;
      case 'gate':
        if (!front) {
          // 위에서 떨어지는 쇠창살
          const drop = Math.round((foot + 2) * Math.min(1, k >= 1 ? 1 : k * 1.6));
          for (let i = 0; i < 8; i++) {
            const x = Math.round((i + 0.5) * (w / 8)) - 2;
            ctx.fillStyle = '#17121d';
            ctx.fillRect(x, 0, 5, drop);
            ctx.fillStyle = '#4a4258';
            ctx.fillRect(x + 1, 0, 1, drop);
            ctx.fillStyle = '#17121d';
            for (let j = 0; j < 4; j++) ctx.fillRect(x + (j >> 1), drop + j, 5 - j, 1);
          }
          for (let y = 14; y < drop; y += 26) {
            ctx.fillStyle = '#17121d';
            ctx.fillRect(0, y, w, 4);
            ctx.fillStyle = '#4a4258';
            ctx.fillRect(0, y, w, 1);
          }
        }
        each((m, i) => {
          ctx.fillStyle = i % 3 ? c : lite;
          dot(ctx, m.x * w, wrap(m.y * h - t * 30 * m.s, foot + 4), 1, 2);
        });
        break;
      case 'petals':
        each((m, i) => {
          const a = m.p + t * (1.5 + m.s * 0.5);
          const d = (14 + m.x * 46) * (0.4 + k * 0.6);
          const x = w * 0.46 + Math.cos(a) * d;
          const y = foot - 30 + Math.sin(a) * d * 0.75 - m.y * 12;
          ctx.fillStyle = i % 3 === 0 ? '#ffd0dc' : i % 3 === 1 ? c : '#b01e4c';
          const flat = Math.sin(t * 7 + m.p) > 0;
          dot(ctx, x, y, flat ? 3 : 2, flat ? 1 : 2);
          dot(ctx, x + 1, y - 1, 1, 1);
        });
        break;
      case 'magma':
        if (!front) {
          for (let i = 0; i < 3; i++) pixelFlame(ctx, w * (0.14 + i * 0.36), foot + 4, 13, (70 + ((i * 29) % 34)) * k, t * 0.7 + i);
          for (let i = 0; i < 7; i++) {
            // 갈라진 땅에서 솟은 바위
            const x = Math.round(((i + 0.3) / 7) * w);
            const top = Math.round((9 + ((i * 23) % 17)) * k);
            for (let j = 0; j < top; j++) {
              const half = Math.round(5 * (1 - j / top));
              ctx.fillStyle = '#2a1012';
              ctx.fillRect(x - half, foot + 2 - j, half * 2 + 1, 1);
              ctx.fillStyle = '#8a3a20';
              ctx.fillRect(x - half, foot + 2 - j, 1, 1);
            }
          }
        } else {
          for (let i = 0; i < 5; i++) {
            ctx.fillStyle = i % 2 ? '#ffc94a' : c;
            pixelLine(ctx, w * 0.46 + (i - 2) * 5, foot + 2, w * (i / 4), foot + 12 + ((i * 11) % 9), 2);
          }
        }
        each((m, i) => {
          ctx.fillStyle = i % 4 ? c : '#ffe07a';
          dot(ctx, m.x * w, wrap(m.y * h - t * 52 * m.s, foot + 4), m.s > 1.1 ? 2 : 1, m.s > 1.1 ? 2 : 1);
        });
        break;
      case 'storm':
        if (!front && k >= 1) for (let i = 0; i < 4; i++) if ((beat + i * 3) % 6 < 3) pixelBolt(ctx, w * (i % 2 ? 1.05 : -0.05), ((i * 47 + beat * 19) % 100) / 100 * foot, w * (0.3 + ((i * 29) % 40) / 100), foot - 4, i % 2 ? c : '#8ab8ff', 1, beat * 3 + i);
        each((m) => {
          ctx.fillStyle = '#8ab8ff';
          const y = wrap(m.y * h + t * 150 * m.s, foot + 4);
          const x = wrap(m.x * w - t * 52 * m.s, w);
          dot(ctx, x, y, 1, 3);
          dot(ctx, x + 1, y - 3, 1, 3);
        });
        break;
      case 'blizzard':
        if (!front) {
          for (let i = 0; i < 9; i++) {
            const x = Math.round(((i + 0.5) / 9) * w);
            const top = Math.round((24 + ((i * 41) % 48)) * k);
            const lean = (x - w * 0.46) * 0.18;
            for (let j = 0; j < top; j++) {
              const half = Math.round(5 * (1 - j / top));
              const at = Math.round(x + (lean * j) / top);
              ctx.fillStyle = i % 2 ? '#4f8fd0' : '#3568ac';
              ctx.fillRect(at - half, foot + 3 - j, half * 2 + 1, 1);
              ctx.fillStyle = '#d8f6ff';
              ctx.fillRect(at - half, foot + 3 - j, Math.max(1, half >> 1), 1);
            }
          }
        }
        each((m) => {
          ctx.fillStyle = '#f2fcff';
          dot(ctx, wrap(m.x * w - t * 34 * m.s, w), wrap(m.y * h + t * 24 * m.s + Math.sin(t * 2 + m.p) * 3, foot + 12), m.s > 1.1 ? 2 : 1, m.s > 1.1 ? 2 : 1);
        });
        break;
    }
  }
}
