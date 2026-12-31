import { alpha, mix } from '../lib/color';
import { dither, Grid, ink, toCanvas } from './pixel';
import { dot, pixelBolt, pixelFlame, pixelLine, pixelRing } from './vfx';

/** 소환진이 품을 수 있는 빛의 단계: 흰빛 → 파랑 → 보라 → 금빛 번개 → 진홍 */
export const CHARGE_COLORS = ['#efe6d8', '#5fb0ff', '#b377ff', '#ffc94a', '#ff3a52'] as const;

export interface ChargePlan {
  /** 시간순 단계. fake는 끝난 척 어두워졌다가 다음 단계로 치솟는 구간이다. */
  steps: { tier: number; dur: number; fake?: boolean }[];
  best: number;
}

/** 최고 등급까지 차례로 색이 오른다. 금빛 이상은 가끔 보라에서 끝난 척한다. */
export function planCharge(best: number, rng: () => number = Math.random): ChargePlan {
  const steps: ChargePlan['steps'] = [];
  for (let tier = 0; tier <= best; tier++) {
    const bluff = tier === 2 && best >= 3 && rng() < 0.6;
    steps.push({ tier, dur: tier === best ? 0.75 : 0.52 });
    if (bluff) steps.push({ tier, dur: 0.75, fake: true });
  }
  return { steps, best };
}

interface Mote {
  a: number;
  r: number;
  speed: number;
  size: number;
}

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dur: number;
  size: number;
  color: string;
}

type Ctx = CanvasRenderingContext2D;
export type ChargeEvent = 'rise' | 'bluff' | 'burst' | 'done';

/** 전체 화면 도트 소환진. 좌표는 모두 도트 단위이고, 단계가 바뀌는 순간을 알려 준다. */
export class SummonCircle {
  private t = 0;
  private index = 0;
  private inStep = 0;
  private flash = 0;
  private shake = 0;
  private spin = 0;
  private motes: Mote[] = [];
  private shards: Shard[] = [];
  private bursting = -1;
  private readonly glows = new Map<string, HTMLCanvasElement>();

  constructor(private readonly plan: ChargePlan, private readonly calm: boolean) {
    this.motes = Array.from({ length: calm ? 14 : 70 }, () => ({
      a: Math.random() * Math.PI * 2, r: Math.random(), speed: 0.5 + Math.random() * 0.9, size: Math.random() < 0.3 ? 2 : 1,
    }));
  }

  get offset(): { x: number; y: number } {
    if (this.shake <= 0) return { x: 0, y: 0 };
    return { x: (Math.random() - 0.5) * this.shake * 0.8, y: (Math.random() - 0.5) * this.shake * 0.8 };
  }

  /** 디더링으로 번지는 후광. 단계와 세기마다 한 번만 찍는다. */
  private glow(w: number, h: number, cx: number, cy: number, R: number, tier: number, level: number): HTMLCanvasElement {
    const key = `${tier}:${level}`;
    const hit = this.glows.get(key);
    if (hit) return hit;
    const g = new Grid(w, h);
    const color = CHARGE_COLORS[tier] ?? '#fff';
    const tones = [ink(mix(color, '#0b070c', 0.35)), ink(mix(color, '#0b070c', 0.6)), ink(mix(color, '#0b070c', 0.8))];
    const reach = R * (2 + tier * 0.28) * (0.45 + level * 0.14);
    const red = ink('#6a0716');
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const d = Math.hypot(x - cx, y - cy) / reach;
        const lit = (1 - d) * 3;
        const band = Math.floor(lit);
        if (lit > 0) {
          const c = tones[Math.max(0, 2 - band)];
          if (c !== undefined && (band > 0 || dither(x, y, lit))) g.d[y * w + x] = band > 0 && dither(x, y, lit - band) ? (tones[Math.max(0, 1 - band)] ?? c) : c;
        }
        // 진홍빛은 화면 가장자리까지 물든다.
        if (tier >= 4 && level === 4) {
          const edge = Math.hypot(x - cx, (y - cy) * 0.8) / (h * 0.55) - 0.35;
          if (edge > 0 && dither(x, y, edge)) g.d[y * w + x] = red;
        }
      }
    }
    const made = toCanvas(g);
    this.glows.set(key, made);
    return made;
  }

  frame(ctx: Ctx, w: number, h: number, dt: number): ChargeEvent | null {
    let event: ChargeEvent | null = null;
    this.t += dt;
    const cx = Math.round(w / 2);
    const cy = Math.round(h * 0.44);
    const step = this.plan.steps[this.index];
    if (this.bursting < 0 && step) {
      this.inStep += dt;
      if (this.inStep >= step.dur) {
        this.inStep = 0;
        const next = this.plan.steps[this.index + 1];
        if (next) {
          this.index += 1;
          if (next.fake) event = 'bluff';
          else {
            event = 'rise';
            this.flash = 0.5 + next.tier * 0.12;
            this.shake = this.calm ? 0 : 2 + next.tier * 1.4;
            this.scatter(cx, cy, CHARGE_COLORS[next.tier] ?? '#fff', 16 + next.tier * 12, 85);
          }
        } else {
          event = 'burst';
          this.bursting = 0;
          this.flash = 1;
          this.shake = this.calm ? 0 : 3 + this.plan.best * 1.8;
          this.scatter(cx, cy, CHARGE_COLORS[this.plan.best] ?? '#fff', 50 + this.plan.best * 45, 170);
        }
      }
    } else if (this.bursting >= 0) {
      this.bursting += dt;
      if (this.bursting > 0.55) event = 'done';
    }

    const now = this.plan.steps[this.index] ?? { tier: 0, dur: 1 };
    const bluff = now.fake === true;
    const tier = now.tier;
    const color = CHARGE_COLORS[tier] ?? '#fff';
    const R = Math.round(Math.min(w * 0.36, h * 0.22));
    // 꺼지는 척할 때는 빛이 사그라들고, 끝에서 금빛이 새어 나온다.
    const fade = bluff ? Math.max(0.16, 1 - this.inStep / 0.45) : 1;
    const crack = bluff && this.inStep > 0.5 ? (this.inStep - 0.5) / 0.25 : 0;

    this.spin += dt * (0.7 + tier * 0.65) * (bluff ? 0.25 : 1);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.shake = Math.max(0, this.shake - dt * 8);

    ctx.fillStyle = '#0b070c';
    ctx.fillRect(0, 0, w, h);
    const pulse = Math.sin(this.t * 9) > 0 ? 1 : 0;
    ctx.drawImage(this.glow(w, h, cx, cy, R, tier, Math.max(0, Math.round(fade * 4) - (fade >= 1 && !this.calm ? pulse : 0))), 0, 0);

    this.drawMotes(ctx, cx, cy, R, color, dt, fade);
    const dim = fade < 0.5 ? mix(color, '#0b070c', 0.55) : color;
    this.drawCircle(ctx, cx, cy, R, dim, tier);
    if (crack > 0) {
      for (let i = 0; i < 6; i++) pixelBolt(ctx, cx, cy, cx + Math.cos(i * 1.05 + 0.4) * R * 1.1 * crack, cy + Math.sin(i * 1.05 + 0.4) * R * 1.1 * crack, CHARGE_COLORS[3], 1, i + Math.floor(this.t * 20));
    }
    if (tier >= 3 && !this.calm) {
      for (let i = 0; i < tier - 1; i++) {
        const seed = Math.floor(this.t * 14) * 7 + i * 3;
        if (seed % 5 > 2) continue;
        const a = seed * 2.4;
        const far = 1.3 + ((seed * 37) % 90) / 100;
        pixelBolt(ctx, cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2, cx + Math.cos(a) * R * far, cy + Math.sin(a) * R * far, color, 1, seed);
      }
    }
    // 가운데에서 타오르는 불씨
    pixelFlame(ctx, cx, cy + R * 0.42, R * 0.52, R * 0.95, this.t * 0.8, 0.45 + fade * 0.55);
    this.drawShards(ctx, dt);

    const white = this.bursting >= 0 ? Math.min(1, this.bursting / 0.4) : this.flash * 0.7;
    if (white > 0) {
      ctx.fillStyle = alpha(this.bursting >= 0 ? '#fff6e4' : color, Math.round((this.calm ? white * 0.5 : white) * 6) / 6);
      ctx.fillRect(0, 0, w, h);
    }
    return event;
  }

  private drawMotes(ctx: Ctx, cx: number, cy: number, R: number, color: string, dt: number, fade: number): void {
    const lite = mix(color, '#ffffff', 0.5);
    this.motes.forEach((m, i) => {
      m.r -= dt * m.speed * 0.55;
      if (m.r <= 0) {
        m.r = 1;
        m.a = Math.random() * Math.PI * 2;
      }
      if (i / this.motes.length > fade) return;
      const d = R * (0.2 + m.r * 2.1);
      const a = m.a + (1 - m.r) * 1.6;
      ctx.fillStyle = m.r < 0.35 ? lite : color;
      dot(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d, m.size, m.size);
    });
  }

  private drawCircle(ctx: Ctx, cx: number, cy: number, R: number, color: string, tier: number): void {
    ctx.fillStyle = color;
    pixelRing(ctx, cx, cy, R, R, 0, 0, 2);
    pixelRing(ctx, cx, cy, R * 0.86, R * 0.86);
    pixelRing(ctx, cx, cy, R * 0.5, R * 0.5);
    // 바깥 고리의 눈금
    for (let i = 0; i < 32; i++) {
      const a = this.spin * 0.5 + (i * Math.PI) / 16;
      const inner = i % 4 === 0 ? 0.88 : 0.93;
      pixelLine(ctx, cx + Math.cos(a) * R * inner, cy + Math.sin(a) * R * inner, cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98);
    }
    // 단계가 오를 때마다 별의 꼭짓점이 늘어난다.
    const points = 5 + tier;
    const hop = points === 8 ? 3 : 2; // 꼭짓점 여덟 개는 셋씩 건너야 끊기지 않는 별이 된다
    for (const dir of [-1, 1]) {
      ctx.fillStyle = dir > 0 ? mix(color, '#ffffff', 0.45) : mix(color, '#0b070c', 0.3);
      for (let i = 0; i < points; i++) {
        const at = (k: number) => ((k * hop) % points) * ((Math.PI * 2) / points) - Math.PI / 2 + this.spin * dir;
        const a = at(i);
        const b = at(i + 1);
        pixelLine(ctx, cx + Math.cos(a) * R * 0.84, cy + Math.sin(a) * R * 0.84, cx + Math.cos(b) * R * 0.84, cy + Math.sin(b) * R * 0.84);
      }
    }
  }

  private scatter(x: number, y: number, color: string, count: number, speed: number): void {
    const n = this.calm ? Math.ceil(count / 6) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random());
      this.shards.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, dur: 0.4 + Math.random() * 0.6, size: 1 + Math.floor(Math.random() * 2.3), color: i % 4 ? color : '#fff4d6' });
    }
  }

  private drawShards(ctx: Ctx, dt: number): void {
    this.shards = this.shards.filter((s) => (s.t += dt) < s.dur);
    for (const s of this.shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 1 - dt * 1.6;
      s.vy = s.vy * (1 - dt * 1.6) + 52 * dt;
      ctx.fillStyle = s.color;
      const r = s.t > s.dur * 0.6 ? 1 : s.size;
      dot(ctx, s.x, s.y, r, r);
    }
  }
}
