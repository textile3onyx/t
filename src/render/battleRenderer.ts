import { ELEMENTS } from '../data/elements';
import { LEADER_ID, type SkillVfx, type StatusKind } from '../data/heroes';
import { rankOf } from '../data/ranks';
import type { ThemeId } from '../data/stages';
import { BRAZIER, type Battle, type BattleEvent, type TextTone, type Unit } from '../engine/battle';
import { alpha } from '../lib/color';
import { formatNumber } from '../lib/format';
import { clamp } from '../lib/math';
import type { DamageTextMode } from '../store/types';
import { buildBackdrop, drawLoop, HORIZON, PALETTES, type Backdrop } from './backdrop';
import { BOX, unitSprite } from './sprites';

type Ctx = CanvasRenderingContext2D;

interface View {
  x: number;
  y: number;
  /** 넉백 오프셋과 속도 */
  kx: number;
  kv: number;
  flash: number;
  lunge: { t: number; dur: number; dx: number; dy: number } | null;
  swing: number;
  hp: number;
  shield: number;
  dying: number;
  born: number;
  phase: number;
}

interface FloatText {
  x: number;
  y: number;
  vx: number;
  vy: number;
  t: number;
  dur: number;
  text: string;
  size: number;
  color: string;
  display: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  t: number;
  dur: number;
  r: number;
  color: string;
  square: boolean;
}

interface Effect {
  t: number;
  dur: number;
  draw: (ctx: Ctx, p: number) => void;
}

const TONES: Record<TextTone, string> = {
  stun: '#ffe06a', silence: '#c79bff', bleed: '#ff6b6b', burn: '#ff9a4a',
  counter: '#8ff0dc', block: '#ffffff', buff: '#a9e88a', break: '#ffd257',
};

const VFX_COLOR: Record<SkillVfx, string> = {
  slash: '#eaf6d8', flame: '#ff8a3d', ice: '#bfeaff', root: '#a8d65a', beam: '#ffe79a',
  void: '#b983ff', quake: '#e0b070', lightning: '#fff0a0', wave: '#6fd0f0', blood: '#ff5a78',
};

/** 체력바 옆의 점. 기절은 머리 위 별로 따로 그린다. */
const STATUS_DOT: Partial<Record<StatusKind, string>> = {
  bleed: '#ff5a5a', burn: '#ff9a3d', silence: '#c79bff', defDown: '#8fa2b8', atkDown: '#8fa2b8', slow: '#7ad4ff', mark: '#ff5aa0',
  atkUp: '#a9e88a', defUp: '#a9e88a', haste: '#a9e88a', sureCrit: '#ffd257', taunt: '#ffb35c', undying: '#ffffff', thorns: '#c9a27a', counterUp: '#8ff0dc',
};

const isLeader = (u: Unit): boolean => u.side === 0 && u.init.sprite.type === 'hero' && u.init.sprite.id === LEADER_ID;

const UI_FONT = '"Pretendard Variable", Pretendard, sans-serif';
const DISPLAY_FONT = '"Hahmlet Variable", serif';

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);

export class BattleRenderer {
  private ctx: Ctx;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private views = new Map<number, View>();
  private texts: FloatText[] = [];
  private particles: Particle[] = [];
  private effects: Effect[] = [];
  private motes: { x: number; y: number; s: number; p: number }[] = [];
  private backdrop: Backdrop | null = null;
  private scroll = 0;
  private shake = 0;
  private time = 0;
  private banner: { text: string; sub: string; t: number; color: string } | null = null;
  private readonly calm: boolean;
  /** 끄면 파티클·투사체·스킬 이펙트·흔들림을 만들지 않는다 */
  effectsOn = true;
  textMode: DamageTextMode = 'all';
  /** 주인공 계급. 오라의 색과 크기를 정한다. */
  rank = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D를 사용할 수 없습니다.');
    this.ctx = ctx;
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  resize(w: number, h: number, dpr: number): void {
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.backdrop = null;
    this.views.clear();
    this.motes = Array.from({ length: this.calm ? 8 : 26 }, () => ({
      x: Math.random() * w, y: Math.random() * h, s: 0.5 + Math.random(), p: Math.random() * 6,
    }));
  }

  /** 새 전투로 바뀔 때 이전 연출을 지운다. */
  reset(): void {
    this.views.clear();
    this.texts = [];
    this.effects = [];
    this.particles = [];
  }

  showBanner(text: string, sub: string, color = '#ffb35c'): void {
    this.banner = { text, sub, t: 0, color };
  }

  // ── 좌표 ────────────────────────────────────────────────
  private get unitScale(): number {
    return clamp(this.h / 262, 0.72, 1.16);
  }

  private get rowGap(): number {
    return (this.h * (1 - HORIZON) - 20) / 3;
  }

  private get colGap(): number {
    return Math.min(this.w * 0.112, 56);
  }

  private cellPos(side: 0 | 1, cell: number): { x: number; y: number } {
    const row = Math.floor(cell / 3);
    const col = cell % 3;
    // 양쪽 가장자리의 아이콘 열과 겹치지 않게 안쪽으로 들인다.
    const dx = this.colGap;
    const x = this.w * 0.05 + 46 + col * dx + (2 - row) * 5;
    const y = this.h * HORIZON + 14 + (row + 0.74) * this.rowGap;
    return { x: side === 0 ? x : this.w - x, y };
  }

  private unitHeight(u: Unit): number {
    return 58 * this.unitScale * (u.init.size ?? 1);
  }

  private view(u: Unit): View {
    let v = this.views.get(u.uid);
    if (!v) {
      const pos = this.cellPos(u.side, u.init.cell);
      v = {
        x: pos.x, y: pos.y, kx: 0, kv: 0, flash: 0, lunge: null, swing: 0,
        hp: u.hp / u.maxHp, shield: 0, dying: 0, born: 0, phase: Math.random() * 6,
      };
      if (u.side === 0) v.born = 1;
      this.views.set(u.uid, v);
    }
    return v;
  }

  private center(b: Battle, uid: number): { x: number; y: number; u: Unit } | null {
    const u = b.units.find((q) => q.uid === uid);
    if (!u) return null;
    const v = this.view(u);
    return { x: v.x + v.kx, y: v.y - this.unitHeight(u) * 0.48, u };
  }

  // ── 이벤트 → 연출 ───────────────────────────────────────────
  consume(b: Battle, events: readonly BattleEvent[]): void {
    for (const e of events) {
      switch (e.t) {
        case 'attack':
          this.onAttack(b, e.src, e.dst, e.style);
          break;
        case 'skill':
          this.onSkill(b, e.src, e.dst, e.name, e.vfx);
          break;
        case 'hit':
          this.onHit(b, e);
          break;
        case 'text': {
          const c = this.center(b, e.dst);
          if (c) this.addText(c.x, c.y - this.unitHeight(c.u) * 0.46, e.text, e.tone === 'counter' || e.tone === 'break' ? 15 : 12.5, TONES[e.tone], true, 0.95);
          break;
        }
        case 'heal': {
          const c = this.center(b, e.dst);
          if (c) this.addText(c.x, c.y, `+${formatNumber(e.amount)}`, 11.5, '#a2ee8c', false, 0.8);
          break;
        }
        case 'shield': {
          const c = this.center(b, e.dst);
          if (c) this.ring(c.x, c.y, this.unitHeight(c.u) * 0.52, '#ffffff', 0.4);
          break;
        }
        case 'chain':
          this.onChain(b, e.path);
          break;
        case 'dagger':
          this.projectile(b, e.src, e.dst, '#e8edf4', 0.14);
          break;
        case 'judgment':
          for (const uid of e.dst) {
            const c = this.center(b, uid);
            if (c) this.bolt(c.x, -10, c.x, c.y + 20, '#fff0a0', 0.4, 5);
          }
          this.addShake(7);
          break;
        case 'inferno':
          this.onInferno();
          break;
        case 'death': {
          const c = this.center(b, e.dst);
          if (c) {
            const color = c.u.init.sprite.type === 'monster' ? c.u.init.sprite.color : ELEMENTS[c.u.init.element].color;
            this.burst(c.x, c.y, color, c.u.init.boss ? 40 : 12, c.u.init.boss ? 190 : 110);
            if (c.u.init.boss) this.addShake(10);
          }
          break;
        }
        case 'revive': {
          const c = this.center(b, e.dst);
          if (c) {
            this.addText(c.x, c.y - 26, '부활!', 15, '#ffb35c', true, 1.2);
            this.burst(c.x, c.y, '#ff9a4a', 22, 150);
          }
          break;
        }
        default:
      }
    }
  }

  private onAttack(b: Battle, src: number, dst: number[], style: 'melee' | 'magic' | 'heavy'): void {
    const a = this.center(b, src);
    const t = this.center(b, dst[0] ?? 0);
    if (!a || !t) return;
    const v = this.view(a.u);
    if (style === 'magic') {
      v.lunge = { t: 0, dur: 0.36, dx: a.u.side === 0 ? 5 : -5, dy: -4 };
      const color = ELEMENTS[a.u.init.element].color;
      for (const uid of dst) this.projectile(b, src, uid, color, 0.28);
      return;
    }
    const reach = style === 'heavy' ? 0.2 : 0.42;
    v.lunge = { t: 0, dur: style === 'heavy' ? 0.5 : 0.38, dx: (t.x - a.x) * reach, dy: (t.y - a.y) * reach };
  }

  private onSkill(b: Battle, src: number, dst: number[], name: string, vfx: SkillVfx): void {
    const a = this.center(b, src);
    if (!a) return;
    const v = this.view(a.u);
    v.lunge = { t: 0, dur: 0.5, dx: a.u.side === 0 ? 12 : -12, dy: -7 };
    this.addText(a.x, a.y - this.unitHeight(a.u) * 0.62, name, a.u.init.boss ? 16 : 13, VFX_COLOR[vfx], true, 1.1);
    this.ring(a.x, a.y + this.unitHeight(a.u) * 0.4, 26 * (a.u.init.size ?? 1), VFX_COLOR[vfx], 0.45);
    const targets = dst.map((uid) => this.center(b, uid)).filter((c) => c !== null);
    // 피해는 0.4초 뒤에 들어가므로 이펙트도 그 시점에 맞춘다.
    for (const c of targets) this.skillEffect(vfx, c.x, c.y, this.unitHeight(c.u));
    if (vfx === 'quake' || targets.length >= 3) this.addShake(3.5);
  }

  private skillEffect(vfx: SkillVfx, x: number, y: number, size: number): void {
    if (!this.effectsOn) return;
    const color = VFX_COLOR[vfx];
    const after = (delay: number, dur: number, draw: Effect['draw']) => this.effects.push({ t: -delay, dur, draw });
    switch (vfx) {
      case 'slash':
      case 'blood':
      case 'wave':
        for (let i = 0; i < 3; i++) {
          const a = -0.9 + i * 0.75;
          after(0.32 + i * 0.09, 0.26, (ctx, p) => this.arc(ctx, x, y, size * (0.5 + i * 0.08), a, p, color));
        }
        break;
      case 'flame':
        after(0.3, 0.55, (ctx, p) => {
          const r = size * 0.75 * easeOut(p);
          const g = ctx.createRadialGradient(x, y, r * 0.1, x, y, r);
          g.addColorStop(0, alpha('#fff2b0', 0.85 * (1 - p)));
          g.addColorStop(0.45, alpha('#ff8a3d', 0.6 * (1 - p)));
          g.addColorStop(1, alpha('#c22a12', 0));
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        });
        this.burst(x, y + 8, color, 10, 90, -140);
        break;
      case 'ice':
        for (let i = 0; i < 5; i++) {
          const ox = (i - 2) * size * 0.17;
          const hgt = size * (0.45 + ((i * 37) % 10) / 22);
          after(0.28 + i * 0.03, 0.6, (ctx, p) => {
            const k = p < 0.25 ? easeOut(p / 0.25) : 1;
            const base = y + size * 0.48;
            ctx.globalAlpha = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
            ctx.fillStyle = i % 2 ? '#e9faff' : '#8fd2f4';
            ctx.beginPath();
            ctx.moveTo(x + ox - 5, base);
            ctx.lineTo(x + ox + ox * 0.15, base - hgt * k);
            ctx.lineTo(x + ox + 5, base);
            ctx.fill();
            ctx.globalAlpha = 1;
          });
        }
        break;
      case 'root':
        for (let i = 0; i < 4; i++) {
          const dir = i % 2 ? 1 : -1;
          after(0.28 + i * 0.04, 0.6, (ctx, p) => {
            const k = easeOut(Math.min(1, p * 2.5));
            const base = y + size * 0.48;
            ctx.globalAlpha = p > 0.65 ? 1 - (p - 0.65) / 0.35 : 1;
            ctx.strokeStyle = i < 2 ? '#7da63c' : '#c4e57a';
            ctx.lineWidth = 4 - i * 0.6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(x + dir * (6 + i * 5), base);
            ctx.quadraticCurveTo(x + dir * (18 + i * 3), base - size * 0.4 * k, x - dir * 5, base - size * 0.75 * k);
            ctx.stroke();
            ctx.globalAlpha = 1;
          });
        }
        break;
      case 'beam':
        after(0.3, 0.5, (ctx, p) => {
          const w = size * 0.34 * (1 - p * 0.7);
          const g = ctx.createLinearGradient(x - w, 0, x + w, 0);
          g.addColorStop(0, alpha(color, 0));
          g.addColorStop(0.5, alpha('#fffbe0', 0.9 * (1 - p)));
          g.addColorStop(1, alpha(color, 0));
          ctx.fillStyle = g;
          ctx.fillRect(x - w, 0, w * 2, y + size * 0.5);
        });
        break;
      case 'void':
        after(0.25, 0.65, (ctx, p) => {
          const r = size * 0.55 * Math.sin(Math.min(1, p * 1.4) * Math.PI * 0.5);
          ctx.globalAlpha = p > 0.6 ? 1 - (p - 0.6) / 0.4 : 1;
          ctx.fillStyle = alpha('#12061f', 0.75);
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2.5;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.arc(x, y, r * (0.5 + k * 0.25), p * 9 + k * 2, p * 9 + k * 2 + 1.7);
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        });
        break;
      case 'quake':
        after(0.3, 0.45, (ctx, p) => {
          ctx.strokeStyle = alpha(color, 1 - p);
          ctx.lineWidth = 5 * (1 - p) + 1;
          ctx.beginPath();
          ctx.ellipse(x, y + size * 0.45, size * 0.9 * easeOut(p), size * 0.26 * easeOut(p), 0, 0, Math.PI * 2);
          ctx.stroke();
        });
        this.burst(x, y + size * 0.4, color, 8, 110, 320);
        break;
      case 'lightning':
        after(0.3, 0.34, (ctx, p) => this.drawBolt(ctx, x + 14, -8, x, y + size * 0.4, color, p, 4));
        break;
    }
  }

  private onHit(b: Battle, e: Extract<BattleEvent, { t: 'hit' }>): void {
    const c = this.center(b, e.dst);
    if (!c) return;
    const v = this.view(c.u);
    const jitter = (Math.random() - 0.5) * 22;
    if (e.fixed) {
      this.addText(c.x + jitter, c.y - 6, '1', 13, '#ffe9ad', false, 0.55);
      this.burst(c.x + jitter, c.y, '#f0c05a', 3, 90, 260);
      v.flash = 0.07;
      return;
    }
    if (e.kind === 'dot') {
      this.addText(c.x + jitter, c.y + 4, formatNumber(e.amount), 10.5, '#ff8f7a', false, 0.6);
      return;
    }
    v.flash = e.crit ? 0.16 : 0.1;
    const push = (c.u.side === 0 ? -1 : 1) * (e.crit ? 150 : 85) * (c.u.init.boss ? 0.3 : 1);
    v.kv += push;
    if (e.blocked) {
      this.addText(c.x + jitter, c.y - 8, formatNumber(e.amount), 11, '#dfe8f2', false, 0.6);
      return;
    }
    if (e.crit) {
      this.addText(c.x + jitter, c.y - 14, `${formatNumber(e.amount)}!`, 19, '#ffc94a', true, 0.95, true);
      this.burst(c.x, c.y, '#ffd873', 6, 130);
      if (c.u.side === 1) this.addShake(1.6);
    } else {
      this.addText(c.x + jitter, c.y - 6, formatNumber(e.amount), 12.5, c.u.side === 0 ? '#ff9c8f' : '#fff6e8', false, 0.7);
      this.burst(c.x, c.y, e.kind === 'counter' ? '#8ff0dc' : '#fff1d6', 2, 90);
    }
  }

  private onChain(b: Battle, path: number[]): void {
    for (let i = 0; i < path.length - 1; i++) {
      const p0 = this.center(b, path[i] ?? 0);
      const p1 = this.center(b, path[i + 1] ?? 0);
      if (p0 && p1) this.bolt(p0.x, p0.y, p1.x, p1.y, '#a9dcff', 0.26, 3, i * 0.04);
    }
  }

  private onInferno(): void {
    if (!this.effectsOn) return;
    this.addShake(9);
    this.effects.push({
      t: 0, dur: 0.8,
      draw: (ctx, p) => {
        const x = this.w * (0.8 - easeOut(p) * 0.9);
        const g = ctx.createLinearGradient(x - 60, 0, x + 170, 0);
        g.addColorStop(0, alpha('#ff5a1a', 0));
        g.addColorStop(0.3, alpha('#ffd36a', 0.85 * (1 - p)));
        g.addColorStop(1, alpha('#c8280c', 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - 60, this.h * 0.28, 230, this.h);
      },
    });
    for (let i = 0; i < 24; i++) this.burst(Math.random() * this.w * 0.5, this.h * (0.6 + Math.random() * 0.4), '#ff8a3d', 1, 80, -160);
  }

  // ── 연출 부품 ───────────────────────────────────────────────
  private addShake(n: number): void {
    if (!this.calm && this.effectsOn) this.shake = Math.min(12, this.shake + n);
  }

  private addText(x: number, y: number, text: string, size: number, color: string, display: boolean, dur: number, crit = false): void {
    if (this.textMode === 'off' || (this.textMode === 'crit' && !crit)) return;
    if (this.texts.length > 46) this.texts.shift();
    // 긴 문구는 화면 밖으로 잘리지 않게 폭만큼 안쪽으로 당긴다. 한글은 글자당 대략 글자 크기만큼 차지한다.
    const half = display ? (text.length * size) / 2 : 14;
    const cx = clamp(x, half + 4, Math.max(half + 4, this.w - half - 4));
    let cy = Math.max(48, y);
    if (display) {
      // 방금 뜬 문구와 겹치면 한 줄 위로 올린다. 위쪽이 막히면 아래로 내린다.
      for (const other of this.texts) {
        if (!other.display || other.t > 0.45) continue;
        if (Math.abs(other.x - cx) < half + (other.text.length * other.size) / 2 && Math.abs(other.y - cy) < size + 2) {
          cy = other.y - size - 3 >= 48 ? other.y - size - 3 : other.y + size + 3;
        }
      }
    }
    this.texts.push({ x: cx, y: cy, vx: display ? 0 : (Math.random() - 0.5) * 14, vy: -46, t: 0, dur, text, size, color, display });
  }

  private burst(x: number, y: number, color: string, count: number, speed: number, gravity = 220): void {
    if (!this.effectsOn) return;
    const n = this.calm ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n && this.particles.length < 280; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.35 + Math.random() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * 0.25, g: gravity,
        t: 0, dur: 0.35 + Math.random() * 0.4, r: 1.4 + Math.random() * 2.2, color, square: i % 2 === 0,
      });
    }
  }

  private ring(x: number, y: number, r: number, color: string, dur: number): void {
    if (!this.effectsOn) return;
    this.effects.push({
      t: 0, dur,
      draw: (ctx, p) => {
        ctx.strokeStyle = alpha(color, 0.75 * (1 - p));
        ctx.lineWidth = 2.5 * (1 - p) + 0.5;
        ctx.beginPath();
        ctx.arc(x, y, r * (0.7 + 0.4 * easeOut(p)), 0, Math.PI * 2);
        ctx.stroke();
      },
    });
  }

  private arc(ctx: Ctx, x: number, y: number, r: number, angle: number, p: number, color: string): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle + p * 0.5);
    ctx.globalAlpha = 1 - p;
    ctx.fillStyle = color;
    ctx.beginPath();
    const sweep = Math.PI * (0.35 + 0.6 * easeOut(p));
    ctx.arc(0, 0, r, -sweep / 2, sweep / 2);
    ctx.arc(-r * 0.22, 0, r * 0.92, sweep / 2.1, -sweep / 2.1, true);
    ctx.fill();
    ctx.restore();
  }

  private projectile(b: Battle, src: number, dst: number, color: string, dur: number): void {
    if (!this.effectsOn) return;
    const a = this.center(b, src);
    const c = this.center(b, dst);
    if (!a || !c) return;
    this.effects.push({
      t: 0, dur,
      draw: (ctx, p) => {
        const lift = Math.sin(p * Math.PI) * 24;
        const at = (q: number) => ({ x: a.x + (c.x - a.x) * q, y: a.y + (c.y - a.y) * q - Math.sin(q * Math.PI) * 24 });
        const tail = at(Math.max(0, p - 0.2));
        const x = a.x + (c.x - a.x) * p;
        const y = a.y + (c.y - a.y) * p - lift;
        ctx.strokeStyle = alpha(color, 0.5);
        ctx.lineWidth = 4;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(x, y);
        ctx.stroke();
        ctx.fillStyle = '#fffaf0';
        ctx.beginPath();
        ctx.arc(x, y, 3.4, 0, Math.PI * 2);
        ctx.fill();
      },
    });
  }

  private bolt(x0: number, y0: number, x1: number, y1: number, color: string, dur: number, width: number, delay = 0): void {
    if (!this.effectsOn) return;
    this.effects.push({ t: -delay, dur, draw: (ctx, p) => this.drawBolt(ctx, x0, y0, x1, y1, color, p, width) });
  }

  private drawBolt(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, color: string, p: number, width: number): void {
    const steps = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    for (let i = 1; i < steps; i++) {
      const q = i / steps;
      // 매 프레임 살짝 흔들려야 번개처럼 보인다.
      ctx.lineTo(x0 + (x1 - x0) * q + (Math.random() - 0.5) * 16, y0 + (y1 - y0) * q + (Math.random() - 0.5) * 12);
    }
    ctx.lineTo(x1, y1);
    ctx.strokeStyle = alpha(color, 0.45 * (1 - p));
    ctx.lineWidth = width * 2.6;
    ctx.stroke();
    ctx.strokeStyle = alpha('#ffffff', 1 - p);
    ctx.lineWidth = width * 0.7;
    ctx.stroke();
  }

  // ── 프레임 ───────────────────────────────────────────────
  frame(b: Battle | null, theme: ThemeId, dt: number, speed: number): void {
    const { ctx, w, h } = this;
    if (w === 0 || h === 0) return;
    this.time += dt;
    const step = dt * speed;
    if (!this.backdrop || this.backdrop.theme !== theme) this.backdrop = buildBackdrop(theme, w, h, this.dpr);

    const walking = b !== null && b.pause > 0;
    if (walking) this.scroll += step * 130;
    this.shake = Math.max(0, this.shake - dt * 26);

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.drawImage(this.backdrop.sky, 0, 0, w, h);
    drawLoop(ctx, this.backdrop.far, w, h, this.scroll * 0.25);
    drawLoop(ctx, this.backdrop.mid, w, h, this.scroll * 0.6);
    drawLoop(ctx, this.backdrop.ground, w, h, this.scroll);
    if (this.shake > 0) ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake * 0.7);

    this.drawTiles(theme);
    this.drawMotes(theme, dt);

    if (b) {
      const alive = new Set(b.units.map((u) => u.uid));
      for (const uid of this.views.keys()) if (!alive.has(uid)) this.views.delete(uid);
      const order = [...b.units].sort((p, q) => this.view(p).y - this.view(q).y || p.uid - q.uid);
      for (const u of order) this.drawUnit(u, step, walking);
      for (const u of order) if (u.alive) this.drawBars(u);
    }
    this.drawEffects(step);
    this.drawParticles(step);
    if (b?.cast) this.drawCast(b.cast);
    this.drawTexts(step);
    this.drawBanner(dt);
  }

  private drawTiles(theme: ThemeId): void {
    const { ctx } = this;
    const p = PALETTES[theme];
    const hw = this.colGap * 0.47;
    const hh = this.rowGap * 0.42;
    for (const side of [0, 1] as const) {
      for (let cell = 0; cell < 9; cell++) {
        const { x, y } = this.cellPos(side, cell);
        const lean = side === 0 ? 3 : -3;
        ctx.beginPath();
        ctx.moveTo(x - hw + lean, y - hh);
        ctx.lineTo(x + hw + lean, y - hh);
        ctx.lineTo(x + hw - lean, y + hh);
        ctx.lineTo(x - hw - lean, y + hh);
        ctx.closePath();
        const front = cell % 3 === 2;
        ctx.fillStyle = alpha(p.tile, side === 0 ? (front ? 0.5 : 0.36) : 0.22);
        ctx.fill();
        ctx.strokeStyle = alpha(side === 0 ? '#ffe9cf' : '#ff9a86', 0.16);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }

  private drawMotes(theme: ThemeId, dt: number): void {
    const { ctx, w, h } = this;
    const p = PALETTES[theme];
    ctx.fillStyle = p.mote;
    for (const m of this.motes) {
      m.y += p.drift * m.s * 16 * dt;
      m.x += Math.sin(this.time * 0.8 + m.p) * 7 * dt;
      if (m.y < 0) m.y = h;
      if (m.y > h) m.y = 0;
      ctx.globalAlpha = 0.18 + 0.3 * Math.abs(Math.sin(this.time + m.p));
      ctx.fillRect(((m.x % w) + w) % w, m.y, 1.4 * m.s + 0.6, 1.4 * m.s + 0.6);
    }
    ctx.globalAlpha = 1;
  }

  private drawUnit(u: Unit, dt: number, walking: boolean): void {
    const { ctx } = this;
    const v = this.view(u);
    v.phase += dt * (walking && u.side === 0 ? 13 : 3.2);
    v.born = Math.min(1, v.born + dt * 3.4);
    v.flash = Math.max(0, v.flash - dt);
    // 용수철로 되돌아오는 넉백
    v.kv += (-v.kx * 190 - v.kv * 17) * dt;
    v.kx = clamp(v.kx + v.kv * dt, -24, 24);
    const home = this.cellPos(u.side, u.init.cell);
    v.x += (home.x - v.x) * Math.min(1, dt * 9);
    v.y += (home.y - v.y) * Math.min(1, dt * 9);
    v.hp += (u.hp / u.maxHp - v.hp) * Math.min(1, dt * 12);
    v.shield += (Math.min(1, u.shield / u.maxHp) - v.shield) * Math.min(1, dt * 14);
    if (!u.alive) {
      v.dying += dt * 2.6;
      if (v.dying >= 1) return;
    } else v.dying = 0;

    let ox = v.kx;
    let oy = 0;
    let swing = 0;
    if (v.lunge) {
      v.lunge.t += dt;
      const p = v.lunge.t / v.lunge.dur;
      if (p >= 1) v.lunge = null;
      else {
        const k = p < 0.5 ? easeOut(p * 2) : 1 - easeOut((p - 0.5) * 2);
        ox += v.lunge.dx * k;
        oy += v.lunge.dy * k - Math.sin(p * Math.PI) * 6;
        swing = p < 0.42 ? -0.9 * easeOut(p / 0.42) : -0.9 + 2.7 * easeOut(Math.min(1, (p - 0.42) / 0.3)) - Math.max(0, (p - 0.72) / 0.28) * 1.8;
      }
    }
    const stunned = u.statuses.some((s) => s.kind === 'stun');
    const bob = u.alive && !stunned ? Math.sin(v.phase) : 0;
    const enter = u.side === 1 ? (1 - easeOut(v.born)) * 70 : 0;
    const size = this.unitScale * (u.init.size ?? 1);
    const x = v.x + ox + enter;
    const y = v.y + oy + (walking && u.side === 0 ? -Math.abs(Math.sin(v.phase * 0.5)) * 5 : 0);

    // 그림자
    ctx.fillStyle = `rgba(8,4,10,${0.42 * (1 - v.dying)})`;
    ctx.beginPath();
    ctx.ellipse(v.x + ox + enter, v.y + 2, 17 * size, 5 * size, 0, 0, Math.PI * 2);
    ctx.fill();

    if (u.alive && isLeader(u)) this.drawAura(x, y, size);

    const sprite = unitSprite(u.init, Math.ceil(this.dpr * 1.2));
    ctx.save();
    ctx.translate(x, y);
    if (u.side === 1) ctx.scale(-1, 1);
    if (!u.alive) {
      ctx.globalAlpha = 1 - v.dying;
      ctx.rotate(-v.dying * 0.9);
      ctx.translate(0, v.dying * 8);
    } else ctx.globalAlpha = v.born;
    ctx.scale(size * (1 - bob * 0.018), size * (1 + bob * 0.026));
    ctx.drawImage(sprite.body, -BOX.footX, -BOX.footY, BOX.size, BOX.size);
    if (v.flash > 0) {
      ctx.globalAlpha = Math.min(0.85, v.flash * 9);
      ctx.drawImage(sprite.flash, -BOX.footX, -BOX.footY, BOX.size, BOX.size);
      ctx.globalAlpha = 1;
    }
    if (sprite.weapon) {
      ctx.translate(sprite.hand.x, sprite.hand.y + bob * 0.8);
      ctx.rotate(sprite.rest + swing);
      ctx.drawImage(sprite.weapon, -BOX.footX, -BOX.footY, BOX.size, BOX.size);
    }
    ctx.restore();

    if (!u.alive) return;
    const top = y - this.unitHeight(u);
    if (u.shield > 0) {
      ctx.strokeStyle = `rgba(255,255,255,${0.28 + 0.12 * Math.sin(this.time * 4)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(x, y - this.unitHeight(u) * 0.46, 21 * size, 31 * size, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (stunned) {
      for (let i = 0; i < 3; i++) {
        const a = this.time * 5 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#ffe06a';
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 11 * size, top + 3 + Math.sin(a) * 3.5, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** 주인공 계급 오라. 계급이 오를수록 고리와 불티가 하나씩 늘고 빛기둥이 높아진다. */
  private drawAura(x: number, y: number, size: number): void {
    const color = rankOf(this.rank).aura;
    if (!color) return;
    const { ctx } = this;
    const n = this.rank;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.6);
    const rx = (20 + n * 1.6) * size;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    if (this.effectsOn) {
      const height = (34 + n * 7) * size;
      const g = ctx.createLinearGradient(0, y + 4, 0, y - height);
      g.addColorStop(0, alpha(color, 0.34 + 0.1 * pulse));
      g.addColorStop(1, alpha(color, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x - rx, y);
      ctx.quadraticCurveTo(x - rx * 0.7, y - height * 0.6, x - rx * 0.35, y - height);
      ctx.lineTo(x + rx * 0.35, y - height);
      ctx.quadraticCurveTo(x + rx * 0.7, y - height * 0.6, x + rx, y);
      ctx.ellipse(x, y, rx, rx * 0.3, 0, 0, Math.PI);
      ctx.fill();
    }
    ctx.lineWidth = 1.6;
    for (let i = 0; i < Math.min(3, 1 + Math.floor(n / 2)); i++) {
      ctx.strokeStyle = alpha(color, 0.75 - i * 0.2);
      ctx.beginPath();
      ctx.ellipse(x, y + 1, rx * (1 + i * 0.22 + pulse * 0.05), rx * (0.3 + i * 0.07), 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    if (this.effectsOn && !this.calm) {
      ctx.fillStyle = color;
      for (let i = 0; i < 3 + n * 2; i++) {
        const life = (this.time * (0.5 + (i % 3) * 0.12) + i * 0.37) % 1;
        const angle = i * 2.4 + this.time * 0.8;
        ctx.globalAlpha = Math.sin(life * Math.PI) * 0.9;
        ctx.beginPath();
        ctx.arc(x + Math.cos(angle) * rx * (1 - life * 0.4), y - life * (36 + n * 6) * size, 1.6 - life * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  private drawBars(u: Unit): void {
    const { ctx } = this;
    const v = this.view(u);
    if (v.born < 0.6) return;
    const width = u.init.boss ? 78 : 34 * clamp(u.init.size ?? 1, 1, 1.5);
    const x = v.x + v.kx * 0.4 - width / 2;
    const y = Math.max(44, v.y - this.unitHeight(u) - (u.init.boss ? 8 : 6));
    const bar = (yy: number, hh: number, ratio: number, color: string, back = 'rgba(10,6,12,0.82)') => {
      ctx.fillStyle = back;
      ctx.fillRect(x - 1, yy - 1, width + 2, hh + 2);
      ctx.fillStyle = color;
      ctx.fillRect(x, yy, width * clamp(ratio, 0, 1), hh);
    };
    if (isLeader(u)) this.label(v.x + v.kx * 0.4, y - 7, u.init.name, 11, '#ffedcf', UI_FONT, 800);
    // 보호막(흰색) → 체력 → 스킬 쿨타임 순서로 쌓는다.
    if (v.shield > 0.005) bar(y - 4, 2.5, v.shield, '#ffffff');
    bar(y, u.init.boss ? 5 : 3.6, v.hp, u.side === 0 ? (v.hp < 0.3 ? '#ffb03d' : '#7ed36b') : '#ea5440');
    const below = y + (u.init.boss ? 7 : 5.4);
    if (u.guard) {
      const open = u.guard.openLeft > 0;
      bar(below, 4, open ? u.guard.openLeft / 6 : u.guard.hits / u.guard.max, open ? '#ff7a4a' : '#f0c05a');
      this.label(v.x, below + 13, open ? `붕괴 ${u.guard.openLeft.toFixed(1)}초` : `성벽 ${u.guard.hits}타`, 11, '#ffe9ad');
    } else if (u.init.skill) {
      const silenced = u.statuses.some((s) => s.kind === 'silence');
      bar(below, 2, 1 - u.skillIn / u.skillCd, silenced ? '#7a6a86' : '#5cc8ee');
    }
    // 상태이상 점
    const dots = [...new Set(u.statuses.map((s) => STATUS_DOT[s.kind]))].filter((c) => c !== undefined);
    dots.slice(0, 5).forEach((color, i) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x + width + 5, y + 1 + i * 5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  private label(x: number, y: number, text: string, size: number, color: string, font = UI_FONT, weight = 700): void {
    const { ctx } = this;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(14,7,14,0.9)';
    ctx.lineWidth = Math.max(2.4, size * 0.22);
    ctx.strokeText(text, x, y);
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  private drawEffects(dt: number): void {
    const live: Effect[] = [];
    for (const e of this.effects) {
      e.t += dt;
      if (e.t >= e.dur) continue;
      if (e.t >= 0) {
        this.ctx.save();
        e.draw(this.ctx, e.t / e.dur);
        this.ctx.restore();
      }
      live.push(e);
    }
    this.effects = live;
  }

  private drawParticles(dt: number): void {
    const { ctx } = this;
    const live: Particle[] = [];
    for (const p of this.particles) {
      p.t += dt;
      if (p.t >= p.dur) continue;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const k = 1 - p.t / p.dur;
      ctx.globalAlpha = k;
      ctx.fillStyle = p.color;
      const r = p.r * (0.5 + k * 0.5);
      if (p.square) ctx.fillRect(p.x - r, p.y - r, r * 2, r * 2);
      else {
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      }
      live.push(p);
    }
    ctx.globalAlpha = 1;
    this.particles = live;
  }

  private drawTexts(dt: number): void {
    const { ctx } = this;
    const live: FloatText[] = [];
    for (const t of this.texts) {
      t.t += dt;
      if (t.t >= t.dur) continue;
      t.vy += 56 * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      const p = t.t / t.dur;
      const pop = p < 0.16 ? 0.7 + (p / 0.16) * 0.5 : p < 0.3 ? 1.2 - ((p - 0.16) / 0.14) * 0.2 : 1;
      ctx.globalAlpha = p > 0.65 ? 1 - (p - 0.65) / 0.35 : 1;
      this.label(t.x, t.y, t.text, t.size * pop, t.color, t.display ? DISPLAY_FONT : UI_FONT, t.display ? 800 : 700);
      live.push(t);
    }
    ctx.globalAlpha = 1;
    this.texts = live;
  }

  private drawCast(cast: { name: string; left: number; total: number }): void {
    const { ctx, w, h } = this;
    const p = 1 - cast.left / cast.total;
    const width = w * 0.46;
    const x = (w - width) / 2;
    const y = h * 0.3;
    ctx.fillStyle = 'rgba(14,6,8,0.84)';
    ctx.fillRect(x - 2, y - 2, width + 4, 11);
    ctx.fillStyle = p > 0.7 ? '#ff4a2a' : '#ff8a3d';
    ctx.fillRect(x, y, width * p, 7);
    this.label(w / 2, y - 7, `${cast.name} ${Math.max(0, cast.left).toFixed(1)}초 뒤`, 13, '#ffd0a0', DISPLAY_FONT, 800);
    ctx.fillStyle = alpha('#ff4a1a', 0.1 + 0.08 * Math.sin(this.time * 10));
    ctx.fillRect(0, 0, w * BRAZIER.damage, h);
  }

  /** 캐릭터 머리 위, 상단 HUD 아래의 하늘에 한 줄로 떠올랐다 사라진다. */
  private drawBanner(dt: number): void {
    const bn = this.banner;
    if (!bn) return;
    bn.t += dt;
    const dur = 1.9;
    if (bn.t >= dur) {
      this.banner = null;
      return;
    }
    const { ctx, w } = this;
    const inP = easeOut(Math.min(1, bn.t / 0.4));
    ctx.globalAlpha = inP * Math.min(1, (dur - bn.t) / 0.5);
    // 첫 줄 전투원의 명패와 HUD 사이에 놓는다.
    const heads = this.cellPos(0, 0).y - 58 * this.unitScale - 20;
    const y = Math.max(63, 50 + (heads - 50) * 0.42) + (1 - inP) * 5;
    const main = `800 14px ${DISPLAY_FONT}`;
    const small = `600 11px ${UI_FONT}`;
    ctx.font = main;
    const mainW = ctx.measureText(bn.text).width;
    ctx.font = small;
    const subW = bn.sub ? ctx.measureText(bn.sub).width + 9 : 0;
    const total = mainW + subW;
    const left = w / 2 - total / 2;
    // 양옆의 가는 금실
    const thread = 26 * inP;
    for (const dir of [-1, 1]) {
      const x0 = w / 2 + dir * (total / 2 + 9);
      const g = ctx.createLinearGradient(x0, 0, x0 + dir * thread, 0);
      g.addColorStop(0, alpha(bn.color, 0.9));
      g.addColorStop(1, alpha(bn.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(Math.min(x0, x0 + dir * thread), y - 5.5, thread, 1.2);
    }
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(14,7,14,0.85)';
    ctx.lineWidth = 3;
    ctx.font = main;
    ctx.strokeText(bn.text, left, y);
    ctx.fillStyle = bn.color;
    ctx.fillText(bn.text, left, y);
    if (bn.sub) {
      ctx.font = small;
      ctx.strokeText(bn.sub, left + mainW + 9, y);
      ctx.fillStyle = '#eadfd2';
      ctx.fillText(bn.sub, left + mainW + 9, y);
    }
    ctx.globalAlpha = 1;
  }
}
