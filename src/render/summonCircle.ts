import { alpha } from '../lib/color';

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

export type ChargeEvent = 'rise' | 'bluff' | 'burst' | 'done';

/** 전체 화면 소환진. frame()이 매 프레임 그리고, 단계가 바뀌는 순간을 알려 준다. */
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

  constructor(private readonly plan: ChargePlan, private readonly calm: boolean) {
    this.motes = Array.from({ length: calm ? 14 : 70 }, () => ({
      a: Math.random() * Math.PI * 2, r: Math.random(), speed: 0.5 + Math.random() * 0.9, size: 1 + Math.random() * 2.2,
    }));
  }

  frame(ctx: CanvasRenderingContext2D, w: number, h: number, dt: number): ChargeEvent | null {
    let event: ChargeEvent | null = null;
    this.t += dt;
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
            this.shake = this.calm ? 0 : 3 + next.tier * 3.5;
            this.scatter(w / 2, h * 0.44, CHARGE_COLORS[next.tier] ?? '#fff', 16 + next.tier * 12, 260);
          }
        } else {
          event = 'burst';
          this.bursting = 0;
          this.flash = 1;
          this.shake = this.calm ? 0 : 6 + this.plan.best * 5;
          this.scatter(w / 2, h * 0.44, CHARGE_COLORS[this.plan.best] ?? '#fff', 50 + this.plan.best * 45, 520);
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
    const cx = w / 2;
    const cy = h * 0.44;
    const R = Math.min(w * 0.36, h * 0.22);
    // 꺼지는 척할 때는 빛이 사그라들고, 끝에서 금빛이 새어 나온다.
    const fade = bluff ? Math.max(0.16, 1 - this.inStep / 0.45) : 1;
    const crack = bluff && this.inStep > 0.5 ? (this.inStep - 0.5) / 0.25 : 0;
    const power = (0.55 + tier * 0.16) * fade;

    this.spin += dt * (0.7 + tier * 0.65) * (bluff ? 0.25 : 1);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.shake = Math.max(0, this.shake - dt * 22);

    ctx.fillStyle = '#0b070c';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake * 2, (Math.random() - 0.5) * this.shake * 2);

    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, R * (2.1 + tier * 0.25));
    glow.addColorStop(0, alpha(color, 0.62 * power));
    glow.addColorStop(0.45, alpha(color, 0.2 * power));
    glow.addColorStop(1, alpha(color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-20, -20, w + 40, h + 40);
    if (tier >= 4) {
      // 진홍빛은 화면 가장자리까지 물든다.
      const edge = ctx.createRadialGradient(cx, cy, R, cx, cy, h * 0.62);
      edge.addColorStop(0, 'rgba(90,0,12,0)');
      edge.addColorStop(1, `rgba(150,8,28,${0.4 + 0.15 * Math.sin(this.t * 9)})`);
      ctx.fillStyle = edge;
      ctx.fillRect(-20, -20, w + 40, h + 40);
    }

    ctx.globalCompositeOperation = 'lighter';
    this.drawMotes(ctx, cx, cy, R, color, dt, fade);
    this.drawCircle(ctx, cx, cy, R, color, tier, fade);
    if (crack > 0) {
      const gold = CHARGE_COLORS[3];
      for (let i = 0; i < 6; i++) this.bolt(ctx, cx, cy, cx + Math.cos(i * 1.05 + 0.4) * R * 1.1 * crack, cy + Math.sin(i * 1.05 + 0.4) * R * 1.1 * crack, gold, 2);
    }
    if (tier >= 3 && !this.calm) {
      for (let i = 0; i < tier - 1; i++) {
        if (Math.random() < 0.55) {
          const a = Math.random() * Math.PI * 2;
          this.bolt(ctx, cx + Math.cos(a) * R * 0.2, cy + Math.sin(a) * R * 0.2, cx + Math.cos(a) * R * (1.3 + Math.random() * 0.9), cy + Math.sin(a) * R * (1.3 + Math.random() * 0.9), color, 3);
        }
      }
    }
    this.drawCore(ctx, cx, cy, R, color, fade);
    this.drawShards(ctx, dt);
    ctx.restore();

    const white = this.bursting >= 0 ? Math.min(1, this.bursting / 0.4) : this.flash * 0.7;
    if (white > 0) {
      ctx.fillStyle = alpha(this.bursting >= 0 ? '#fff6e4' : color, this.calm ? white * 0.5 : white);
      ctx.fillRect(0, 0, w, h);
    }
    return event;
  }

  private drawMotes(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, color: string, dt: number, fade: number): void {
    ctx.fillStyle = color;
    for (const m of this.motes) {
      m.r -= dt * m.speed * 0.55;
      if (m.r <= 0) {
        m.r = 1;
        m.a = Math.random() * Math.PI * 2;
      }
      const d = R * (0.2 + m.r * 2.1);
      const a = m.a + (1 - m.r) * 1.6;
      ctx.globalAlpha = (1 - m.r) * 0.85 * fade;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, m.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawCircle(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, color: string, tier: number, fade: number): void {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.strokeStyle = alpha(color, 0.9 * fade);
    ctx.lineWidth = 2;
    for (const k of [1, 0.9, 0.52]) {
      ctx.beginPath();
      ctx.arc(0, 0, R * k, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 바깥 고리의 눈금
    ctx.save();
    ctx.rotate(this.spin * 0.5);
    for (let i = 0; i < 48; i++) {
      ctx.rotate((Math.PI * 2) / 48);
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.9);
      ctx.lineTo(0, -R * (i % 4 === 0 ? 0.99 : 0.94));
      ctx.stroke();
    }
    ctx.restore();
    // 단계가 오를 때마다 별의 꼭짓점이 늘어난다.
    const points = 5 + tier;
    const hop = points === 8 ? 3 : 2; // 꼭짓점 여덟 개는 셋씩 건너야 끊기지 않는 별이 된다
    for (const dir of [1, -1]) {
      ctx.save();
      ctx.rotate(this.spin * dir);
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const a = ((i * hop) % points) * ((Math.PI * 2) / points) - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88);
        else ctx.lineTo(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88);
      }
      ctx.lineWidth = dir > 0 ? 2.2 : 1.1;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  private drawCore(ctx: CanvasRenderingContext2D, cx: number, cy: number, R: number, color: string, fade: number): void {
    const s = (R / 34) * (1 + 0.06 * Math.sin(this.t * 11)) * (0.6 + fade * 0.4);
    ctx.save();
    ctx.translate(cx, cy + R * 0.06);
    ctx.scale(s, s);
    ctx.translate(-12, -13);
    ctx.globalAlpha = 0.35 + 0.65 * fade;
    ctx.fillStyle = color;
    ctx.fill(new Path2D('M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-2-1-5 2-9.500Z'));
    ctx.fillStyle = '#fff6e0';
    ctx.fill(new Path2D('M12 9c1 2 3 3 3 5.500a3 3 0 0 1-6 0c0-1.200.6-2 1.200-2.600.2 1 .7 1.400 1.200 1.400.4-1.200-.4-2.600.6-4.300Z'));
    ctx.restore();
  }

  private bolt(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, color: string, width: number): void {
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < 6; i++) {
      const q = i / 6;
      ctx.lineTo(x0 + (x1 - x0) * q + (Math.random() - 0.5) * 22, y0 + (y1 - y0) * q + (Math.random() - 0.5) * 22);
    }
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = alpha(color, 0.5);
    ctx.lineWidth = width * 2.6;
    ctx.stroke();
    ctx.strokeStyle = '#fffbe8';
    ctx.lineWidth = width * 0.6;
    ctx.stroke();
  }

  private scatter(x: number, y: number, color: string, count: number, speed: number): void {
    const n = this.calm ? Math.ceil(count / 6) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random());
      this.shards.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, dur: 0.4 + Math.random() * 0.6, size: 1.5 + Math.random() * 3.5, color: i % 4 ? color : '#fff4d6' });
    }
  }

  private drawShards(ctx: CanvasRenderingContext2D, dt: number): void {
    this.shards = this.shards.filter((s) => (s.t += dt) < s.dur);
    for (const s of this.shards) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 1 - dt * 1.6;
      s.vy = s.vy * (1 - dt * 1.6) + 160 * dt;
      ctx.globalAlpha = 1 - s.t / s.dur;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }
}
