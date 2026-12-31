import { ELEMENTS } from '../data/elements';
import { FEVER } from '../data/fever';
import { LEADER_ID, type SkillVfx, type StatusKind } from '../data/heroes';
import { rankOf } from '../data/ranks';
import type { ThemeId } from '../data/stages';
import { auraTier } from '../data/tiers';
import { BRAZIER, type Battle, type BattleEvent, type TextTone, type Unit } from '../engine/battle';
import { mix } from '../lib/color';
import { formatNumber } from '../lib/format';
import { clamp } from '../lib/math';
import type { DamageTextMode } from '../store/types';
import { buildBackdrop, HORIZON, PALETTES, stoneTile } from './backdrop';
import { drawLoot, drawSmear, moveLoot, newLoot, newParticle, newSmear, Pool, type LootKind, type SmearKind } from './fx';
import type { PoseId } from './heroSprite';
import { dither, Grid, ink, pixelBuffer, toCanvas } from './pixel';
import { loadPixelFont, pixelText, textWidth, type TextColor } from './pixelText';
import { dissolve, ghost, lookOf, motionOf, POSES, unitFrame, weaponGlow } from './sprites';
import { dot, drawVfx, pixelBeam, pixelBolt, pixelDisc, pixelFlame, pixelRing, VFX_COLOR } from './vfx';

type Ctx = CanvasRenderingContext2D;

/** 공격 한 번. 준비(wind) → 스미어(strike) → 잔심(follow) → 복귀 순서로 흐른다. */
interface Act {
  t: number;
  wind: number;
  /** 스미어가 끝나는 때 */
  strike: number;
  end: number;
  dx: number;
  dy: number;
  /** 연타 횟수. 타격마다 스미어 그림 두 장을 번갈아 쓴다 */
  hits: number;
  color: string;
}

interface View {
  x: number;
  y: number;
  /** 넉백 오프셋과 속도 */
  kx: number;
  kv: number;
  flash: number;
  /** 연타에 하얗게 굳어 보이지 않도록 다음 점멸까지 쉬는 시간 */
  flashRest: number;
  /** 맞은 순간 둘만 멈추는 짧은 역경직과 다음까지의 쉬는 시간 */
  hold: number;
  holdRest: number;
  act: Act | null;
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
  /** 글꼴 원래 크기의 몇 배로 찍을지 */
  size: number;
  color: TextColor;
  /** 겹치지 않게 자리를 비키는 문구(기술 이름, 상태이상) */
  display: boolean;
  /** 튀어나오는 순간 한 단계 크게 찍는다 */
  pop: boolean;
}

interface Label {
  text: string;
  x: number;
  y: number;
  color: TextColor;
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

/** 체력바 옆의 점. 기절은 머리 위 별로 따로 그린다. */
const STATUS_DOT: Partial<Record<StatusKind, string>> = {
  bleed: '#ff5a5a', burn: '#ff9a3d', silence: '#c79bff', defDown: '#8fa2b8', atkDown: '#8fa2b8', slow: '#7ad4ff', mark: '#ff5aa0',
  atkUp: '#a9e88a', defUp: '#a9e88a', haste: '#a9e88a', sureCrit: '#ffd257', taunt: '#ffb35c', undying: '#ffffff', thorns: '#c9a27a', counterUp: '#8ff0dc',
};

const CRIT: readonly string[] = ['#fff6cc', '#ffe27a', '#ffc13a', '#ff8a2a'];
const SLAIN: readonly string[] = ['#fffbe6', '#ffe58a', '#ffc13a', '#ff8a2a', '#d8401e'];

const isLeader = (u: Unit): boolean => u.side === 0 && u.init.sprite.type === 'hero' && u.init.sprite.id === LEADER_ID;

/** 처치가 이 시간(초) 안에 이어지면 콤보가 끊기지 않는다. */
const COMBO_WINDOW = 3.4;
const SUB_INK = '#eadfd2';
const COMBO_SHOW = 5;
const HITSTOP = 0.035;
/** 영웅 한 명의 키(도트) */
const TALL = 29;

const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);

/**
 * 전투를 저해상도 도트 버퍼에 그린 뒤 정수 배율로 한 번에 키워 붙인다.
 * 버퍼 안의 좌표는 모두 도트 단위이고, 글자만 화면에 붙인 다음 기기 픽셀에 맞춰 따로 찍는다.
 */
export class BattleRenderer {
  private readonly screen: Ctx;
  private art: Ctx;
  private cssW = 0;
  private cssH = 0;
  private dpr = 1;
  /** 도트 하나의 크기(기기 픽셀)와 글꼴 도트 하나의 크기 */
  private px = 2;
  private tp = 1;
  /** 버퍼 크기(도트) */
  private w = 0;
  private h = 0;
  private views = new Map<number, View>();
  private texts: FloatText[] = [];
  private labels: Label[] = [];
  // 자주 나오는 연출은 미리 만들어 둔 객체를 돌려쓴다.
  private readonly particles = new Pool(260, newParticle);
  private readonly smears = new Pool(48, newSmear);
  private readonly loot = new Pool(72, newLoot);
  /** 화면 전체 역경직: 남은 시간과 다음까지의 쉬는 시간 */
  private stop = 0;
  private stopRest = 0;
  private slow = 0;
  /** 광역 기술은 맞는 순간에 한 번 멈춘다 */
  private bigCast: { at: number; wide: boolean } | null = null;
  private combo = { n: 0, left: 0, pop: 0 };
  private slain = 0;
  private effects: Effect[] = [];
  private motes: { x: number; y: number; s: number; p: number }[] = [];
  private layers: { theme: ThemeId; sky: HTMLCanvasElement; far: HTMLCanvasElement; mid: HTMLCanvasElement; ground: HTMLCanvasElement; tiles: HTMLCanvasElement[] } | null = null;
  private vignette: HTMLCanvasElement[] = [];
  private scroll = 0;
  private shake = 0;
  private time = 0;
  private swings = 0;
  private banner: { text: string; sub: string; t: number; color: string } | null = null;
  /** 아직 찍지 않은 자세. 프레임마다 조금씩 미리 만들어 첫 공격이 끊기지 않게 한다. */
  private warm: (() => void)[] = [];
  private readonly calm: boolean;
  /** 끄면 파티클·투사체·스미어·흔들림을 만들지 않는다 */
  effectsOn = true;
  textMode: DamageTextMode = 'all';
  /** 주인공 계급. 오라의 색과 크기를 정한다. */
  rank = 0;
  /** 1번 슬롯의 총 강화 단계. 마법진과 무기 빛을 정한다. */
  enhance = 0;
  /** 빨려 간 재화가 도착했을 때 */
  onCollect: ((kind: LootKind) => void) | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) throw new Error('Canvas 2D를 사용할 수 없습니다.');
    this.screen = ctx;
    this.art = pixelBuffer(1, 1).ctx;
    this.calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    loadPixelFont();
  }

  resize(w: number, h: number, dpr: number): void {
    if (w === this.cssW && h === this.cssH && dpr === this.dpr) return;
    this.cssW = w;
    this.cssH = h;
    this.dpr = dpr;
    // 화면 높이에 도트 131줄 안팎이 들어가는 정수 배율. 소수 배율을 쓰면 도트 크기가 들쭉날쭉해진다.
    this.px = Math.max(1, Math.round(dpr * clamp(h / 131, 1.5, 2.25)));
    this.tp = Math.max(1, Math.round(dpr));
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.w = Math.ceil(this.canvas.width / this.px);
    this.h = Math.ceil(this.canvas.height / this.px);
    this.art = pixelBuffer(Math.max(1, this.w), Math.max(1, this.h)).ctx;
    this.layers = null;
    this.vignette = [];
    this.views.clear();
    this.motes = Array.from({ length: this.calm ? 8 : 26 }, () => ({
      x: Math.random() * this.w, y: Math.random() * this.h, s: 0.5 + Math.random(), p: Math.random() * 6,
    }));
  }

  /** 새 전투로 바뀔 때 이전 연출을 지운다. */
  reset(): void {
    this.views.clear();
    this.texts = [];
    this.effects = [];
    this.warm = [];
    this.particles.clear();
    this.smears.clear();
    // 바닥에 떨어진 재화와 처치 배너는 다음 전투로 넘어가도 끝까지 보여 준다.
  }

  showBanner(text: string, sub: string, color = '#ffb35c'): void {
    this.banner = { text, sub, t: 0, color };
  }

  // ── 좌표(도트) ───────────────────────────────────────────
  /** CSS 픽셀 → 도트 */
  private get unit(): number {
    return this.dpr / this.px;
  }

  private get rowGap(): number {
    return (this.h * (1 - HORIZON) - 10) / 3;
  }

  private get colGap(): number {
    return Math.min(this.cssW * 0.112, 56) * this.unit;
  }

  private cellPos(side: 0 | 1, cell: number): { x: number; y: number } {
    const row = Math.floor(cell / 3);
    const col = cell % 3;
    // 양쪽 가장자리의 아이콘 열과 겹치지 않게 안쪽으로 들인다.
    const x = (this.cssW * 0.05 + 46 + (2 - row) * 5) * this.unit + col * this.colGap;
    const y = Math.round(this.h * HORIZON + 7 + (row + 0.74) * this.rowGap);
    return { x: side === 0 ? Math.round(x) : this.w - 1 - Math.round(x), y };
  }

  private tall(u: Unit): number {
    return TALL * (u.init.size ?? 1);
  }

  private view(u: Unit): View {
    let v = this.views.get(u.uid);
    if (!v) {
      const pos = this.cellPos(u.side, u.init.cell);
      v = {
        x: pos.x, y: pos.y, kx: 0, kv: 0, flash: 0, flashRest: 0, hold: 0, holdRest: 0, act: null,
        hp: u.hp / u.maxHp, shield: 0, dying: 0, born: u.side === 0 ? 1 : 0, phase: Math.random() * 6,
      };
      this.views.set(u.uid, v);
      for (const pose of POSES) this.warm.push(() => unitFrame(u.init, pose));
    }
    return v;
  }

  private center(b: Battle, uid: number): { x: number; y: number; u: Unit } | null {
    const u = b.units.find((q) => q.uid === uid);
    if (!u) return null;
    const v = this.view(u);
    return { x: v.x + v.kx, y: v.y - this.tall(u) * 0.48, u };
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
          if (c) this.addText(c.x, c.y - this.tall(c.u) * 0.46, e.text, e.tone === 'counter' || e.tone === 'break' ? 1.25 : 1, TONES[e.tone], true, 0.95);
          break;
        }
        case 'heal': {
          const c = this.center(b, e.dst);
          if (c) {
            this.addText(c.x, c.y, `+${formatNumber(e.amount)}`, 1, '#a2ee8c', false, 0.8);
            this.sparkle(c.x, c.y + 6, '#8af07a', 3);
          }
          break;
        }
        case 'shield': {
          const c = this.center(b, e.dst);
          if (c) this.ring(c.x, c.y, this.tall(c.u) * 0.5, '#ffffff', 0.35);
          break;
        }
        case 'chain':
          this.onChain(b, e.path);
          break;
        case 'judgment':
          for (const uid of e.dst) {
            const c = this.center(b, uid);
            if (c) this.bolt(c.x, -6, c.x, c.y + 10, '#ffd23a', 0.4, 2);
          }
          this.addShake(3.5);
          break;
        case 'inferno':
          this.onInferno();
          break;
        case 'splash': {
          const c = this.center(b, e.dst);
          if (c) this.boom(c.x, c.y + 2, this.tall(c.u) * 0.4);
          break;
        }
        case 'fever':
          if (e.on) this.onFever();
          break;
        case 'death': {
          const c = this.center(b, e.dst);
          if (c) this.onDeath(c.x, c.y, c.u);
          break;
        }
        case 'revive': {
          const c = this.center(b, e.dst);
          if (c) {
            this.addText(c.x, c.y - 13, '부활!', 1.25, '#ffb35c', true, 1.2);
            this.burst(c.x, c.y, '#ff9a4a', 22, 75);
          }
          break;
        }
        default:
      }
    }
  }

  private onDeath(x: number, y: number, u: Unit): void {
    const sp = u.init.sprite;
    const color = sp.type === 'monster' ? sp.color : ELEMENTS[u.init.element].color;
    this.burst(x, y, color, u.init.boss ? 40 : 12, u.init.boss ? 95 : 55);
    if (u.side === 1) this.addCombo();
    if (!u.init.boss) return;
    this.addShake(5);
    if (u.side !== 1) return;
    this.slain = 0.001;
    this.smear('sigil', x, y, 20, '#ffc94a', 0, 0.42);
    if (!this.calm && this.effectsOn) this.slow = 0.3;
  }

  private onAttack(b: Battle, src: number, dst: number[], style: 'melee' | 'magic' | 'heavy'): void {
    const a = this.center(b, src);
    const t = this.center(b, dst[0] ?? 0);
    if (!a || !t) return;
    const v = this.view(a.u);
    const dir = a.u.side === 0 ? 1 : -1;
    const color = this.edgeColor(a.u);
    this.swings += 1;
    if (style === 'magic') {
      v.act = { t: 0, wind: 0.13, strike: 0.27, end: 0.46, dx: dir * 3, dy: 0, hits: 1, color };
      if (a.u.init.sprite.type === 'monster') {
        for (const uid of dst) this.projectile(b, src, uid, color, 0.22);
        return;
      }
      const targets = dst.map((uid) => this.center(b, uid)).filter((c) => c !== null);
      for (const c of targets) this.smear('sigil', c.x, c.y, 8, color, 0.12, 0.3);
      this.beam(a.x + dir * 15, a.y - 2, targets, color, 2.6, 0.13, 0.26);
      return;
    }
    const heavy = style === 'heavy';
    // 상대 바로 앞까지 파고든다. 보스는 몸집이 커서 조금만 나선다.
    const gap = (heavy ? 30 : 13) + this.tall(t.u) * 0.22;
    const dx = dir * clamp(Math.abs(t.x - a.x) - gap, heavy ? 4 : 2, heavy ? 16 : 52);
    const dy = (t.y + this.tall(t.u) * 0.48 - (a.y + this.tall(a.u) * 0.48)) * (heavy ? 0.2 : 0.8);
    const motion = motionOf(a.u.init.cls);
    if (motion === 'thrust' && a.u.init.sprite.type === 'hero') {
      // 0.1초 간격 세 번 찌르기. 피해가 들어가는 0.2·0.3·0.4초에 맞춘다.
      v.act = { t: 0, wind: 0.14, strike: 0.44, end: 0.6, dx, dy, hits: 3, color };
      [-5, 2, -1].forEach((off, i) => this.smear('wedge', a.x + dx - dir * 2, a.y + dy + off, 30, color, 0.15 + i * 0.1, 0.17, dir));
      return;
    }
    v.act = { t: 0, wind: heavy ? 0.16 : 0.13, strike: heavy ? 0.32 : 0.27, end: heavy ? 0.6 : 0.46, dx, dy, hits: 1, color };
    const r = Math.round(a.u.init.sprite.type === 'hero' ? 21 : 13 + (a.u.init.size ?? 1) * 7);
    const tilt = ([-26, 12, 34] as const)[this.swings % 3] ?? 0;
    this.smear('crescent', a.x + dx + dir * (heavy ? 12 : 5), a.y + dy + 1, r, color, 0.13, 0.2, dir, tilt, this.swings % 3 === 1);
  }

  private onSkill(b: Battle, src: number, dst: number[], name: string, vfx: SkillVfx): void {
    const a = this.center(b, src);
    if (!a) return;
    const v = this.view(a.u);
    const dir = a.u.side === 0 ? 1 : -1;
    const color = VFX_COLOR[vfx];
    const targets = dst.map((uid) => this.center(b, uid)).filter((c) => c !== null);
    const foes = targets.filter((c) => c.u.side !== a.u.side);
    this.addText(a.x, a.y - this.tall(a.u) * 0.66, name, a.u.init.boss ? 1.25 : 1, [mix(color, '#ffffff', 0.7), color], true, 1.1);
    this.gather(a.x, a.y, color, this.tall(a.u) * 0.75);
    const hero = a.u.init.sprite.type === 'hero';
    const motion = motionOf(a.u.init.cls);
    const near = foes.reduce((best, c) => (Math.abs(c.x - a.x) < Math.abs(best - a.x) ? c.x : best), a.x + dir * 200);
    const dx = foes.length > 0 && hero && motion !== 'cast' ? dir * clamp(Math.abs(near - a.x) - 18, 4, 46) : dir * 4;
    const hits = hero && motion === 'thrust' ? 4 : 1;
    v.act = { t: 0, wind: 0.3, strike: hits > 1 ? 0.62 : 0.5, end: hits > 1 ? 0.8 : 0.72, dx, dy: 0, hits, color };
    if (foes.length > 0) {
      if (!hero) this.smear('crescent', a.x + dir * 14, a.y, Math.round(16 + (a.u.init.size ?? 1) * 10), color, 0.3, 0.26, dir, 10, false);
      else if (motion === 'slash') {
        this.smear('crescent', a.x + dx + dir * 7, a.y - 1, 32, color, 0.31, 0.22, dir, -18, false);
        this.smear('crescent', a.x + dx + dir * 10, a.y, 28, color, 0.42, 0.22, dir, 24, true);
      } else if (motion === 'thrust') {
        for (let i = 0; i < 5; i++) this.smear('wedge', a.x + dx - dir * 2, a.y - 7 + ((i * 5) % 13), 38 + (i % 2) * 6, color, 0.31 + i * 0.07, 0.17, dir);
      } else {
        this.smear('sigil', a.x + dir * 15, a.y - 3, 8, color, 0.22, 0.3);
        this.beam(a.x + dir * 17, a.y - 3, foes, color, 4.6, 0.3, 0.36);
      }
    }
    // 피해는 0.4초 뒤에 들어가므로 이펙트도 그 시점에 맞춘다.
    for (const c of targets) this.skillEffect(vfx, c.x, c.y, this.tall(c.u), dir);
    if (vfx === 'quake' || targets.length >= 3) this.addShake(1.8);
    if (a.u.side === 0) this.bigCast = { at: 0.4, wide: targets.length >= 3 };
  }

  private skillEffect(vfx: SkillVfx, x: number, y: number, size: number, dir: 1 | -1): void {
    if (!this.effectsOn) return;
    const color = VFX_COLOR[vfx];
    if (vfx === 'slash' || vfx === 'blood' || vfx === 'wave') {
      const r = Math.round(clamp(size * 0.62, 12, 34));
      [-34, 18, -6].forEach((tilt, i) => this.smear('crescent', x - dir * 3, y, r + i * 2, color, 0.33 + i * 0.08, 0.2, dir, tilt, i === 1));
      return;
    }
    const s = clamp(size, 20, 62);
    this.effects.push({ t: -0.3, dur: vfx === 'lightning' ? 0.34 : 0.6, draw: (ctx, p) => drawVfx(ctx, vfx, x, y, s, p, this.time) });
    if (vfx === 'flame' || vfx === 'quake') this.burst(x, y + size * 0.3, color, 7, 55, vfx === 'flame' ? -70 : 160);
  }

  private blink(v: View, time: number): void {
    if (v.flashRest > 0) return;
    v.flash = time;
    v.flashRest = 0.26;
  }

  private onHit(b: Battle, e: Extract<BattleEvent, { t: 'hit' }>): void {
    const c = this.center(b, e.dst);
    if (!c) return;
    const v = this.view(c.u);
    const jitter = (Math.random() - 0.5) * 11;
    if (e.fixed) {
      this.addText(c.x + jitter, c.y - 3, '1', 1, '#ffe9ad', false, 0.55);
      this.smear('spark', c.x + jitter, c.y + (Math.random() - 0.5) * 12, 4, '#f0c05a', 0, 0.12);
      this.blink(v, 0.07);
      return;
    }
    if (e.kind === 'dot') {
      this.addText(c.x + jitter, c.y + 2, formatNumber(e.amount), 1, '#ff8f7a', false, 0.6);
      return;
    }
    this.blink(v, e.crit ? 0.13 : 0.08);
    const away = c.u.side === 0 ? -1 : 1;
    v.kv += away * (e.crit ? 135 : 70) * (c.u.init.boss ? 0.3 : 1);
    this.clash(b, e.src, v);
    if (e.blocked) {
      this.addText(c.x + jitter, c.y - 4, formatNumber(e.amount), 1, '#dfe8f2', false, 0.6);
      this.smear('spark', c.x - away * 6, c.y, 4, '#ffffff', 0, 0.12);
      return;
    }
    const color = e.kind === 'counter' ? '#8ff0dc' : e.crit ? '#ffc94a' : '#ffe3b0';
    this.smear('spark', c.x - away * 3 + jitter * 0.4, c.y + (Math.random() - 0.5) * 8, e.crit ? 11 : 6, color, 0, e.crit ? 0.18 : 0.13);
    this.sparks(c.x, c.y, away, color, e.crit ? 9 : 4, e.crit ? 105 : 70);
    if (e.crit) {
      this.addText(c.x + jitter, c.y - 8, `${formatNumber(e.amount)}!`, 1.34, CRIT, false, 0.95, true);
      if (c.u.side === 1) {
        this.addShake(1.1);
        this.hitstop();
      }
    } else this.addText(c.x + jitter, c.y - 3, formatNumber(e.amount), 1, c.u.side === 0 ? '#ff9c8f' : '#fff6e8', false, 0.7);
  }

  /** 때린 쪽과 맞은 쪽만 35ms 굳는다. 연타가 겹쳐도 느려 보이지 않게 쉬는 시간을 둔다. */
  private clash(b: Battle, src: number, target: View): void {
    if (this.calm || !this.effectsOn) return;
    const u = b.units.find((q) => q.uid === src);
    for (const v of [target, u ? this.view(u) : null]) {
      if (!v || v.holdRest > 0) continue;
      v.hold = HITSTOP;
      v.holdRest = 0.12;
    }
  }

  private onChain(b: Battle, path: number[]): void {
    for (let i = 0; i < path.length - 1; i++) {
      const p0 = this.center(b, path[i] ?? 0);
      const p1 = this.center(b, path[i + 1] ?? 0);
      if (p0 && p1) this.bolt(p0.x, p0.y, p1.x, p1.y, '#6fc0ff', 0.26, 1, i * 0.04);
    }
  }

  private onInferno(): void {
    if (!this.effectsOn) return;
    this.addShake(4.5);
    // 오른쪽에서 왼쪽으로 쓸고 가는 불의 벽
    this.effects.push({
      t: 0, dur: 0.8,
      draw: (ctx, p) => {
        const x = this.w * (0.85 - easeOut(p) * 0.95);
        for (let i = 0; i < 6; i++) {
          const fx = x + i * 11;
          pixelFlame(ctx, fx, this.h, 13, this.h * 0.62 * (1 - i * 0.13), this.time + i, 1 - p * 0.75);
        }
      },
    });
    for (let i = 0; i < 24; i++) this.burst(Math.random() * this.w * 0.5, this.h * (0.6 + Math.random() * 0.4), '#ff8a3d', 1, 40, -80);
  }

  // ── 연출 부품 ───────────────────────────────────────────────
  private addShake(n: number): void {
    if (!this.calm && this.effectsOn) this.shake = Math.min(6, this.shake + n);
  }

  /** 기기 픽셀로 환산한 글꼴 배율 */
  private scale(size: number): number {
    return Math.max(1, Math.round(this.tp * size));
  }

  private addText(x: number, y: number, text: string, size: number, color: TextColor, display: boolean, dur: number, crit = false): void {
    if (this.textMode === 'off' || (this.textMode === 'crit' && !crit)) return;
    if (this.texts.length > 46) this.texts.shift();
    const s = this.scale(size);
    const half = textWidth(text, s, color) / 2 / this.px;
    const line = (13 * s) / this.px;
    // 콤보가 떠 있으면 숫자는 그 아래에서 시작한다.
    const roof = (this.combo.n >= COMBO_SHOW && !display ? 92 : 48) * this.unit;
    // 양쪽 아이콘 열에 가리지 않게 안쪽으로 당긴다. 아주 긴 문구는 화면 끝까지 쓴다.
    const rim = Math.min(48 * this.unit, Math.max(2, this.w / 2 - half));
    const cx = clamp(x, half + rim, Math.max(half + rim, this.w - half - rim));
    let cy = Math.max(roof, y);
    const near = (other: FloatText, at: number) => {
      const wide = textWidth(other.text, this.scale(other.size), other.color) / 2 / this.px;
      const tall = Math.max(line, (13 * this.scale(other.size)) / this.px);
      return Math.abs(other.x - cx) < (half + wide) * 0.8 && Math.abs(other.y - at) < tall * 0.85;
    };
    if (display) {
      // 방금 뜬 문구와 겹치면 한 줄 위로 올린다. 위쪽이 막히면 아래로 내린다.
      for (const other of this.texts) if ((other.display || other.pop) && other.t <= 0.45 && near(other, cy)) cy = other.y - line >= roof ? other.y - line : other.y + line;
      // 이미 읽을 만큼 떠 있던 글자는 새 문구에 자리를 내준다.
      this.texts = this.texts.filter((other) => other.t <= 0.45 || !near(other, cy));
    } else {
      // 숫자는 빈 줄을 찾아 앉는다. 자리가 없으면 새 숫자가 옛 숫자를 밀어내되, 일반 피해가 치명타를 지우지는 않는다.
      const base = cy;
      const free = [0, -1, 1, -2, 2].find((n) => base + n * line >= roof && !this.texts.some((other) => near(other, base + n * line)));
      if (free !== undefined) cy = base + free * line;
      else if (!crit && this.texts.some((other) => other.pop && near(other, base))) return;
      else this.texts = this.texts.filter((other) => other.display || !near(other, base));
    }
    this.texts.push({ x: cx, y: cy, vx: display ? 0 : (Math.random() - 0.5) * 7, vy: -23, t: 0, dur, text, size, color, display, pop: crit });
  }

  /** 맞는 순간 화면을 두 프레임 멈춘다. 그림만 멈추고 전투 계산은 그대로라 승패에 영향이 없다. */
  private hitstop(): void {
    if (this.calm || !this.effectsOn || this.stopRest > 0) return;
    this.stop = HITSTOP;
    this.stopRest = 0.22;
  }

  private addCombo(): void {
    this.combo.n += 1;
    // 콤보가 뜨는 자리에 있던 숫자는 치운다.
    if (this.combo.n === COMBO_SHOW) this.texts = this.texts.filter((t) => t.y > 92 * this.unit);
    this.combo.left = COMBO_WINDOW;
    this.combo.pop = 1;
  }

  private smear(kind: SmearKind, x: number, y: number, r: number, color: string, delay: number, dur: number, flip: 1 | -1 = 1, tilt = 0, up = false): void {
    if (!this.effectsOn) return;
    const s = this.smears.take();
    s.kind = kind;
    s.x = x;
    s.y = y;
    s.r = r;
    s.color = color;
    s.t = -delay;
    s.dur = dur;
    s.flip = flip;
    s.tilt = tilt;
    s.up = up;
  }

  private boom(x: number, y: number, r: number): void {
    this.smear('sigil', x + (Math.random() - 0.5) * 4, y, Math.round(clamp(r, 6, 14)), '#ff7a2a', -0.12, 0.3);
    if (!this.calm) this.burst(x, y, '#ff9a4a', 3, 60, -30);
  }

  /** 시전자의 앞에서 대상들의 한가운데를 꿰뚫고 화면 끝까지 뻗는 빔 */
  private beam(x: number, y: number, targets: readonly { x: number; y: number }[], color: string, thick: number, delay: number, dur: number): void {
    if (!this.effectsOn || targets.length === 0) return;
    const tx = targets.reduce((s, c) => s + c.x, 0) / targets.length;
    const ty = targets.reduce((s, c) => s + c.y, 0) / targets.length;
    const end = tx > x ? this.w + 4 : -4;
    const slope = (ty - y) / (Math.abs(tx - x) || 1);
    const lite = mix(color, '#ffffff', 0.55);
    this.effects.push({ t: -delay, dur, draw: (ctx, p) => pixelBeam(ctx, x, y, end, y + slope * Math.abs(end - x) * 0.8, color, lite, thick, p) });
  }

  /** 스미어의 색: 외형이 있는 주인공은 무기 빛, 나머지는 속성 */
  private edgeColor(u: Unit): string {
    const sp = u.init.sprite;
    if (sp.type === 'monster') return sp.accent;
    if (sp.look === undefined) return ELEMENTS[u.init.element].color;
    const look = lookOf(sp.id, sp.look);
    return look.glow ?? (look.bladeTier ? look.bladeMetal : undefined) ?? ELEMENTS[u.init.element].color;
  }

  private onFever(): void {
    this.addShake(4);
    for (let i = 0; i < 5; i++) this.burst(this.w * (0.1 + i * 0.2), this.h - 3, i % 2 ? '#ffd27a' : '#ff6a2a', 7, 105, -80);
    this.ring(this.w * 0.3, this.h * 0.68, this.h * 0.5, '#ff8a3d', 0.6);
  }

  /** 쓰러진 적의 자리에 전리품을 뿌린다. 잠시 뒤 재화 바와 주인공에게 빨려 든다. */
  dropLoot(b: Battle, uid: number, items: readonly LootKind[]): void {
    if (!this.effectsOn || this.calm) return;
    const c = this.center(b, uid);
    if (!c) return;
    const floor = this.view(c.u).y;
    items.forEach((kind, i) => {
      const l = this.loot.take();
      l.kind = kind;
      l.x = c.x + (Math.random() - 0.5) * 6;
      l.y = c.y;
      l.vx = (Math.random() - 0.5) * (c.u.init.boss ? 150 : 75);
      l.vy = -75 - Math.random() * (c.u.init.boss ? 105 : 55);
      l.floor = floor + 1 + Math.random() * 3.5;
      l.t = 0;
      l.wait = 0.4 + i * 0.045;
      l.fly = 0;
      l.bend = (Math.random() - 0.5) * 45;
      l.spin = Math.random() * 6;
    });
  }

  private spit(x: number, y: number, vx: number, vy: number, color: string, gravity: number, dur: number, r: number): void {
    const p = this.particles.take();
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.g = gravity;
    p.t = 0;
    p.dur = dur;
    p.r = r;
    p.color = color;
  }

  private burst(x: number, y: number, color: string, count: number, speed: number, gravity = 110): void {
    if (!this.effectsOn) return;
    const n = this.calm ? Math.ceil(count / 4) : count;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.8);
      this.spit(x, y, Math.cos(a) * sp, Math.sin(a) * sp - speed * 0.25, i % 4 === 3 ? '#fff6e0' : color, gravity, 0.35 + Math.random() * 0.4, 1 + Math.floor(Math.random() * 2.4));
    }
  }

  /** 맞은 방향으로 흩날리는 도트 불티 */
  private sparks(x: number, y: number, dir: number, color: string, count: number, speed: number): void {
    if (!this.effectsOn) return;
    for (let i = 0; i < (this.calm ? 1 : count); i++) {
      const a = (Math.random() - 0.5) * 1.7;
      const sp = speed * (0.4 + Math.random() * 0.8);
      this.spit(x, y, Math.cos(a) * sp * dir, Math.sin(a) * sp - 18, i % 3 ? color : '#fffdf2', 150, 0.22 + Math.random() * 0.26, i % 3 ? 1 : 2);
    }
  }

  private sparkle(x: number, y: number, color: string, count: number): void {
    if (!this.effectsOn) return;
    for (let i = 0; i < count; i++) this.spit(x + (Math.random() - 0.5) * 12, y + Math.random() * 6, 0, -14 - Math.random() * 12, color, -10, 0.5 + Math.random() * 0.3, 1);
  }

  /** 기술을 쓰기 전 몸으로 빨려 드는 빛 */
  private gather(x: number, y: number, color: string, r: number): void {
    if (!this.effectsOn || this.calm) return;
    this.effects.push({
      t: 0, dur: 0.3,
      draw: (ctx, p) => {
        for (let i = 0; i < 12; i++) {
          const a = i * 0.524 + p * 1.6;
          const d = r * (1 - p) * (0.8 + (i % 3) * 0.2);
          ctx.fillStyle = i % 3 ? color : '#fffdf2';
          dot(ctx, x + Math.cos(a) * d, y + Math.sin(a) * d, i % 2 ? 1 : 2, i % 2 ? 1 : 2);
        }
      },
    });
    this.smear('spark', x, y - r * 0.5, 7, color, 0.24, 0.12);
  }

  private ring(x: number, y: number, r: number, color: string, dur: number): void {
    if (!this.effectsOn) return;
    this.effects.push({
      t: 0, dur,
      draw: (ctx, p) => {
        ctx.fillStyle = color;
        const k = r * (0.7 + 0.4 * easeOut(p));
        pixelRing(ctx, x, y, k, k, p > 0.35 ? (p > 0.7 ? 1 : 2) : 0, 0, p < 0.3 ? 2 : 1);
      },
    });
  }

  /** 몬스터가 쏘는 도트 구체. 지나간 자리에 점점 작아지는 꼬리가 남는다. */
  private projectile(b: Battle, src: number, dst: number, color: string, dur: number): void {
    if (!this.effectsOn) return;
    const a = this.center(b, src);
    const c = this.center(b, dst);
    if (!a || !c) return;
    const lite = mix(color, '#ffffff', 0.6);
    this.effects.push({
      t: 0, dur,
      draw: (ctx, p) => {
        for (let i = 6; i >= 0; i--) {
          const q = Math.max(0, p - i * 0.045);
          const x = a.x + (c.x - a.x) * q;
          const y = a.y + (c.y - a.y) * q - Math.sin(q * Math.PI) * 12;
          ctx.fillStyle = i > 3 ? color : i > 0 ? lite : '#fffdf2';
          const r = i === 0 ? 3 : i < 3 ? 3 : i < 5 ? 2 : 1;
          dot(ctx, x - r / 2, y - r / 2, r, r);
          if (i === 0) {
            ctx.fillStyle = color;
            for (const [ox, oy] of [[-3, 0], [2, 0], [0, -3], [0, 2]] as const) dot(ctx, x + ox, y + oy, 1, 1);
          }
        }
      },
    });
  }

  private bolt(x0: number, y0: number, x1: number, y1: number, color: string, dur: number, width: number, delay = 0): void {
    if (!this.effectsOn) return;
    this.effects.push({
      t: -delay, dur,
      draw: (ctx, p) => {
        if (Math.floor(p * 9) % 4 !== 3) pixelBolt(ctx, x0, y0, x1, y1, color, width, Math.floor(p * 6) + Math.round(x1));
      },
    });
  }

  // ── 프레임 ───────────────────────────────────────────────
  frame(b: Battle | null, theme: ThemeId, dt: number, speed: number): void {
    const { w, h } = this;
    if (w === 0 || h === 0) return;
    this.time += dt;
    let step = dt * speed;
    // 역경직과 슬로 모션은 그림의 시간만 늦춘다.
    this.stopRest = Math.max(0, this.stopRest - dt);
    if (this.bigCast && (this.bigCast.at -= step) <= 0) {
      if (this.bigCast.wide) this.hitstop();
      this.bigCast = null;
    }
    if (this.stop > 0) {
      this.stop -= dt;
      step = 0;
    } else if (this.slow > 0) {
      this.slow -= dt;
      step = dt * 0.22;
    }
    const fever = b?.fever && b.fever.left > 0 ? b.fever.left : 0;
    const walking = b !== null && b.pause > 0;
    if (walking) this.scroll += step * 65 * (fever > 0 ? FEVER.speed : 1);
    this.shake = Math.max(0, this.shake - dt * 13);

    const ctx = this.art;
    this.labels = [];
    this.drawBackdrop(theme);
    this.drawMotes(theme, dt);
    if (b) {
      const alive = new Set(b.units.map((u) => u.uid));
      for (const uid of this.views.keys()) if (!alive.has(uid)) this.views.delete(uid);
      const order = [...b.units].sort((p, q) => this.view(p).y - this.view(q).y || p.uid - q.uid);
      for (const u of order) this.drawUnit(u, step, dt, walking);
      for (const u of order) if (u.alive) this.drawBars(u);
    }
    this.drawEffects(step);
    this.drawSmears(step);
    this.drawParticles(step);
    if (fever > 0) this.drawFever(fever);
    this.drawLoots(b, dt);
    if (b?.cast) this.drawCast(b.cast);
    this.drawSlainBand(dt);

    // 도트 버퍼를 정수 배율로 옮긴다. 흔들릴 때 드러나는 가장자리는 흔들리지 않은 그림으로 메운다.
    const s = this.screen;
    s.imageSmoothingEnabled = false;
    s.drawImage(ctx.canvas, 0, 0, w * this.px, h * this.px);
    if (this.shake > 0.4) {
      const sx = Math.round((Math.random() - 0.5) * this.shake * 1.4) * this.px;
      const sy = Math.round((Math.random() - 0.5) * this.shake) * this.px;
      if (sx || sy) s.drawImage(ctx.canvas, sx, sy, w * this.px, h * this.px);
    }
    this.drawLabels(step, dt);

    // 남는 시간에 다음 자세를 미리 찍어 둔다.
    const until = performance.now() + 3;
    while (this.warm.length > 0 && performance.now() < until) this.warm.shift()?.();
  }

  private drawBackdrop(theme: ThemeId): void {
    if (this.layers?.theme !== theme) {
      const g = buildBackdrop(theme, this.w, this.h);
      const tw = Math.max(8, Math.round(this.colGap) - 2);
      const th = Math.max(6, Math.round(this.rowGap * 0.62));
      const tiles = [false, true].flatMap((foe) => ([0, 1, 2] as const).map((col) => toCanvas(stoneTile(theme, tw, th, col, foe))));
      this.layers = { theme, sky: toCanvas(g.sky), far: toCanvas(g.far), mid: toCanvas(g.mid), ground: toCanvas(g.ground), tiles };
    }
    const { sky, far, mid, ground, tiles } = this.layers;
    const ctx = this.art;
    ctx.drawImage(sky, 0, 0);
    for (const [img, rate] of [[far, 0.25], [mid, 0.6], [ground, 1]] as const) {
      const x = -(Math.floor(this.scroll * rate) % img.width);
      ctx.drawImage(img, x, 0);
      if (x + img.width < this.w) ctx.drawImage(img, x + img.width, 0);
    }
    for (const side of [0, 1] as const) {
      for (let cell = 0; cell < 9; cell++) {
        const img = tiles[side * 3 + (cell % 3)];
        const { x, y } = this.cellPos(side, cell);
        if (img) ctx.drawImage(img, x - (img.width >> 1), y - Math.round(this.rowGap * 0.42));
      }
    }
  }

  private drawMotes(theme: ThemeId, dt: number): void {
    const { art: ctx, w, h } = this;
    const p = PALETTES[theme];
    ctx.fillStyle = p.mote;
    for (const m of this.motes) {
      m.y += p.drift * m.s * 8 * dt;
      m.x += Math.sin(this.time * 0.8 + m.p) * 3.5 * dt;
      if (m.y < 0) m.y = h;
      if (m.y > h) m.y = 0;
      // 투명도 대신 깜빡임으로 반짝인다.
      if (Math.sin(this.time * 2.2 + m.p * 3) > -0.2) dot(ctx, ((m.x % w) + w) % w, m.y, m.s > 1.2 ? 2 : 1, 1);
    }
  }

  /** 지금 자세와 자리의 이동. 준비할 때 물러났다가, 스미어와 함께 순간적으로 파고들고, 잔심 뒤에 돌아온다. */
  private pose(v: View, u: Unit, walking: boolean): { pose: PoseId; ox: number; oy: number; dash: number } {
    const a = v.act;
    if (a) {
      const back = Math.sign(a.dx) * -3;
      if (a.t < a.wind) {
        const k = a.t / a.wind;
        return { pose: k < 0.45 ? 'wind0' : 'wind1', ox: back * easeOut(k), oy: 0, dash: 0 };
      }
      if (a.t < a.strike) {
        const span = (a.strike - a.wind) / a.hits;
        const k = (a.t - a.wind) / (a.strike - a.wind);
        const go = easeOut(Math.min(1, (a.t - a.wind) / 0.055));
        const nth = Math.floor((a.t - a.wind) / span);
        const pose: PoseId = a.hits > 1 ? (nth % 2 ? 'smear1' : 'smear0') : k < 0.6 ? 'smear0' : 'smear1';
        return { pose, ox: back + (a.dx - back) * go, oy: a.dy * go, dash: a.t - a.wind < 0.09 ? 1 : 0 };
      }
      const left = a.end - a.strike;
      const k = (a.t - a.strike) / left;
      const home = k < 0.4 ? 0 : easeOut((k - 0.4) / 0.6);
      return { pose: k < 0.62 ? 'follow' : 'walk1', ox: a.dx * (1 - home), oy: a.dy * (1 - home) - (k > 0.4 ? Math.sin(((k - 0.4) / 0.6) * Math.PI) * 3 : 0), dash: 0 };
    }
    if (v.flash > 0 || Math.abs(v.kx) > 2.4) return { pose: 'hit', ox: 0, oy: 0, dash: 0 };
    const four = Math.floor(v.phase) & 3;
    if (walking && u.side === 0) return { pose: (['walk0', 'walk1', 'walk2', 'walk3'] as const)[four] ?? 'walk0', ox: 0, oy: 0, dash: 0 };
    return { pose: (['idle0', 'idle1', 'idle2', 'idle3'] as const)[four] ?? 'idle0', ox: 0, oy: 0, dash: 0 };
  }

  private drawUnit(u: Unit, step: number, real: number, walking: boolean): void {
    const ctx = this.art;
    const v = this.view(u);
    v.holdRest = Math.max(0, v.holdRest - real);
    let dt = step;
    if (v.hold > 0) {
      v.hold -= real;
      dt = 0;
    }
    const stunned = u.statuses.some((s) => s.kind === 'stun');
    v.phase += dt * (walking && u.side === 0 ? 10 : stunned ? 0 : 4.2);
    v.born = Math.min(1, v.born + dt * 3.4);
    v.flash = Math.max(0, v.flash - real);
    v.flashRest = Math.max(0, v.flashRest - real);
    // 용수철로 되돌아오는 넉백
    v.kv += (-v.kx * 190 - v.kv * 17) * dt;
    v.kx = clamp(v.kx + v.kv * dt, -16, 16);
    const home = this.cellPos(u.side, u.init.cell);
    v.x += (home.x - v.x) * Math.min(1, dt * 9);
    v.y += (home.y - v.y) * Math.min(1, dt * 9);
    v.hp += (u.hp / u.maxHp - v.hp) * Math.min(1, dt * 12);
    v.shield += (Math.min(1, u.shield / u.maxHp) - v.shield) * Math.min(1, dt * 14);
    if (v.act) {
      v.act.t += dt;
      if (v.act.t >= v.act.end || !u.alive) v.act = null;
    }
    if (!u.alive) {
      v.dying += dt * 2.6;
      if (v.dying >= 1) return;
    } else v.dying = 0;

    const { pose, ox, oy, dash } = this.pose(v, u, walking);
    const enter = u.side === 1 ? (1 - easeOut(v.born)) * 35 : 0;
    const size = u.init.size ?? 1;
    const x = Math.round(v.x + v.kx + ox + enter);
    const y = Math.round(v.y + oy);
    const dir = u.side === 0 ? 1 : -1;
    const f = unitFrame(u.init, u.alive ? pose : 'hit');
    const put = (img: HTMLCanvasElement, dx: number, dy: number) => {
      if (dir > 0) ctx.drawImage(img, dx - f.x, dy - f.y);
      else {
        ctx.save();
        ctx.translate(dx + 1, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(img, -f.x, -f.y);
        ctx.restore();
      }
    };

    ctx.fillStyle = 'rgba(8,4,10,0.45)';
    pixelDisc(ctx, x, v.y + oy, 8 * size, 2 * size);

    if (!u.alive) {
      // 투명도 대신 도트가 성글어지며 흩어진다.
      put(dissolve(f, Math.max(1, Math.ceil((1 - v.dying) * 5))), x + dir * -Math.round(v.dying * 5), y - Math.round(v.dying * 3));
      return;
    }
    const leader = isLeader(u);
    const tier = leader ? auraTier(this.enhance) : 0;
    if (leader) {
      if (tier > 0) this.drawCircle(x, y, size, tier);
      this.drawAura(x, y, size);
    }
    if (dash > 0 && this.effectsOn && v.act && Math.abs(v.act.dx) > 12) {
      // 돌진한 자리에 속성색 잔상 두 장. 뒤에 선 동료를 가리지 않게 성글게 찍는다.
      for (const [q, density] of [[0.42, 0.14], [0.72, 0.32]] as const) put(ghost(f, v.act.color, density), Math.round(v.x + v.act.dx * q), Math.round(v.y + v.act.dy * q));
    }
    if (tier > 0 && u.init.sprite.type === 'hero') put(weaponGlow(u.init.sprite.id, u.init.sprite.look, pose, Math.sin(this.time * 7) > 0.2 ? this.auraColor : mix(this.auraColor, '#ffffff', 0.45), tier), x, y);
    if (v.flash > 0) put(f.white, x, y);
    else put(v.born < 1 ? dissolve(f, Math.max(1, Math.ceil(v.born * 5))) : f.img, x, y);

    const top = y - Math.round(this.tall(u));
    if (u.shield > 0) {
      // 흰 도트가 도는 보호막 방울
      const rx = 12 * size;
      const ry = 17 * size;
      ctx.fillStyle = 'rgba(222,240,255,0.42)';
      pixelRing(ctx, x, y - this.tall(u) * 0.48, rx, ry, 3, this.time * 14);
      ctx.fillStyle = '#ffffff';
      dot(ctx, x - rx * 0.6, y - this.tall(u) * 0.48 - ry * 0.6, 2, 1);
      dot(ctx, x - rx * 0.75, y - this.tall(u) * 0.48 - ry * 0.45, 1, 2);
    }
    if (stunned) {
      for (let i = 0; i < 3; i++) {
        const a = this.time * 5 + (i * Math.PI * 2) / 3;
        const sx = Math.round(x + Math.cos(a) * 7 * size);
        const sy = Math.round(top + 1 + Math.sin(a) * 2);
        ctx.fillStyle = '#ffe06a';
        ctx.fillRect(sx - 1, sy, 3, 1);
        ctx.fillRect(sx, sy - 1, 1, 3);
        ctx.fillStyle = '#fffdf2';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
  }

  private get auraColor(): string {
    return rankOf(this.rank).aura ?? '#ffb36a';
  }

  /** 강화 단계 마법진. 단계마다 고리·문양·눈금·빛기둥·떠도는 불씨가 하나씩 더해진다. */
  private drawCircle(x: number, y: number, size: number, tier: number): void {
    const ctx = this.art;
    const color = this.auraColor;
    const rx = (10 + tier * 1.6) * size;
    const ry = rx * 0.34;
    const spin = this.calm ? 0 : this.time * 0.7;
    ctx.fillStyle = color;
    pixelRing(ctx, x, y, rx, ry, tier >= 2 ? 0 : 3, spin * 12);
    if (tier >= 2) {
      const n = tier >= 5 ? 6 : tier >= 4 ? 5 : 3;
      ctx.fillStyle = mix(color, '#ffffff', 0.4);
      for (let i = 0; i < n; i++) {
        const a = spin + (i * Math.PI * 2) / n;
        const b = a + ((n >= 5 ? 2 : 1) * Math.PI * 2) / n;
        for (let k = 0; k <= 8; k++) {
          const q = k / 8;
          dot(ctx, x + (Math.cos(a) * (1 - q) + Math.cos(b) * q) * rx * 0.94, y + (Math.sin(a) * (1 - q) + Math.sin(b) * q) * ry * 0.94);
        }
      }
    }
    if (tier >= 3) {
      ctx.fillStyle = color;
      pixelRing(ctx, x, y, rx * 1.24, ry * 1.24, 2, -spin * 16);
    }
    if (!this.effectsOn) return;
    if (tier >= 4) {
      for (let i = 0; i < 4; i++) {
        const a = spin * 1.3 + (i * Math.PI) / 2;
        const bx = Math.round(x + Math.cos(a) * rx * 1.15);
        const by = Math.round(y + Math.sin(a) * ry * 1.15);
        const top = Math.round((8 + tier * 2.5) * size);
        for (let k = 0; k < top; k++) {
          if (!dither(bx, by - k, 1.1 - k / top)) continue;
          ctx.fillStyle = k < top * 0.35 ? '#fff6dc' : color;
          ctx.fillRect(bx, by - k, k < top * 0.5 ? 2 : 1, 1);
        }
      }
    }
    if (tier >= 5) {
      for (let i = 0; i < tier - 2; i++) {
        const a = -spin * 1.9 + (i * Math.PI * 2) / (tier - 2);
        ctx.fillStyle = i % 2 ? '#fff0c8' : color;
        dot(ctx, x + Math.cos(a) * rx * 1.05, y - 13 * size + Math.sin(a) * rx * 0.4, 2, 2);
      }
    }
  }

  /** 주인공 계급 오라. 계급이 오를수록 고리와 불티가 하나씩 늘고 빛기둥이 높아진다. */
  private drawAura(x: number, y: number, size: number): void {
    const color = rankOf(this.rank).aura;
    if (!color) return;
    const ctx = this.art;
    const n = this.rank;
    const rx = (10 + n * 0.8) * size;
    if (this.effectsOn) {
      // 디더링으로 성글어지는 빛기둥
      const height = Math.round((17 + n * 3.5) * size);
      const lift = Math.floor(this.time * 9);
      ctx.fillStyle = color;
      for (let k = 0; k < height; k++) {
        const q = k / height;
        const half = Math.round(rx * (1 - q * 0.62));
        const yy = y - k;
        for (let i = -half; i <= half; i++) if (dither(x + i, yy + lift, 0.34 * (1 - q) * (1 - Math.abs(i) / (half + 3) * 0.5))) ctx.fillRect(x + i, yy, 1, 1);
      }
    }
    const pulse = Math.sin(this.time * 2.6) > 0 ? 1 : 0;
    for (let i = 0; i < Math.min(3, 1 + Math.floor(n / 2)); i++) {
      ctx.fillStyle = i === 0 ? mix(color, '#ffffff', 0.35) : color;
      pixelRing(ctx, x, y, rx * (1 + i * 0.22) + pulse, (rx * (1 + i * 0.22) + pulse) * 0.3, i, this.time * 9);
    }
    if (this.effectsOn && !this.calm) {
      for (let i = 0; i < 3 + n * 2; i++) {
        const life = (this.time * (0.5 + (i % 3) * 0.12) + i * 0.37) % 1;
        const angle = i * 2.4 + this.time * 0.8;
        ctx.fillStyle = i % 3 ? color : '#fff6dc';
        dot(ctx, x + Math.cos(angle) * rx * (1 - life * 0.4), y - life * (18 + n * 3) * size, life < 0.4 ? 2 : 1, life < 0.4 ? 2 : 1);
      }
    }
  }

  /** 도트 테두리 하나에 보호막(흰색) → 체력 → 스킬 쿨타임을 쌓는다. 보스는 금속 테를 한 겹 더 두른다. */
  private drawBars(u: Unit): void {
    const ctx = this.art;
    const v = this.view(u);
    if (v.born < 0.6) return;
    const boss = u.init.boss === true;
    // 이름 배너가 떠 있는 동안에는 보스 머리 위 막대가 겹치지 않게 비킨다. 체력은 상단에도 있다.
    if (boss && this.banner) return;
    const width = boss ? 38 : Math.round(15 * clamp(u.init.size ?? 1, 1, 1.5));
    const x = Math.round(v.x + v.kx * 0.4 - width / 2);
    const thick = boss ? 3 : 2;
    const shield = v.shield > 0.005;
    const lower = u.guard || u.init.skill;
    const gap = boss ? 1 : 0;
    const height = thick + (shield ? 1 : 0) + (lower ? 1 + gap : 0) + 2;
    const y = Math.round(Math.max(23 * this.unit * 2, v.y - this.tall(u) - (boss ? 5 : 3))) - (shield ? 1 : 0);
    ctx.fillStyle = '#160b14';
    ctx.fillRect(x - 1, y - 1, width + 2, height);
    if (boss) {
      ctx.fillStyle = '#a8703a';
      ctx.fillRect(x, y - 2, width, 1);
      ctx.fillRect(x, y + height - 1, width, 1);
      ctx.fillRect(x - 2, y - 1, 1, height);
      ctx.fillRect(x + width + 1, y - 1, 1, height);
    }
    const bar = (yy: number, hh: number, ratio: number, color: string, lite?: string) => {
      const n = Math.max(ratio > 0.001 ? 1 : 0, Math.round(width * clamp(ratio, 0, 1)));
      ctx.fillStyle = color;
      ctx.fillRect(x, yy, n, hh);
      if (lite) {
        ctx.fillStyle = lite;
        ctx.fillRect(x, yy, n, 1);
      }
    };
    let at = y;
    if (shield) bar(at++, 1, v.shield, '#ffffff');
    if (u.side === 0) bar(at, thick, v.hp, v.hp < 0.3 ? '#e07a1e' : '#4fae48', v.hp < 0.3 ? '#ffc05a' : '#9cec7a');
    else bar(at, thick, v.hp, '#c2322a', '#ff7a5a');
    at += thick + gap;
    if (u.guard) {
      const open = u.guard.openLeft > 0;
      bar(at, 1, open ? u.guard.openLeft / 6 : u.guard.hits / u.guard.max, open ? '#ff7a4a' : '#f0c05a');
      this.labels.push({ text: open ? `붕괴 ${u.guard.openLeft.toFixed(1)}초` : `성벽 ${u.guard.hits}타`, x: v.x, y: at + 8, color: '#ffe9ad' });
    } else if (u.init.skill) {
      bar(at, 1, 1 - u.skillIn / u.skillCd, u.statuses.some((s) => s.kind === 'silence') ? '#7a6a86' : '#5cc8ee');
    }
    if (isLeader(u)) this.labels.push({ text: u.init.name, x: v.x + v.kx * 0.4, y: y - (u.statuses.length > 0 ? 5 : 2), color: '#ffedcf' });
    // 상태이상 점
    const dots = [...new Set(u.statuses.map((s) => STATUS_DOT[s.kind]))].filter((c) => c !== undefined);
    dots.slice(0, 5).forEach((color, i) => {
      ctx.fillStyle = '#160b14';
      ctx.fillRect(x + i * 3 - 1, y - 4, 4, 4);
      ctx.fillStyle = color;
      ctx.fillRect(x + i * 3, y - 3, 2, 2);
    });
  }

  private drawEffects(dt: number): void {
    const live: Effect[] = [];
    for (const e of this.effects) {
      e.t += dt;
      if (e.t >= e.dur) continue;
      if (e.t >= 0) e.draw(this.art, e.t / e.dur);
      live.push(e);
    }
    this.effects = live;
  }

  private drawSmears(dt: number): void {
    for (const s of this.smears.items) {
      if (!s.on) continue;
      s.t += dt;
      if (s.t >= s.dur) s.on = false;
      else if (s.t >= 0) drawSmear(this.art, s);
    }
  }

  private drawParticles(dt: number): void {
    const ctx = this.art;
    for (const p of this.particles.items) {
      if (!p.on) continue;
      p.t += dt;
      if (p.t >= p.dur) {
        p.on = false;
        continue;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      ctx.fillStyle = p.color;
      const r = p.t > p.dur * 0.6 ? 1 : p.r;
      dot(ctx, p.x, p.y, r, r);
    }
  }

  /** 재화는 배속과 상관없이 같은 빠르기로 빨려 든다. 골드·보석은 재화 바로, 상자와 강화석은 주인공에게 간다. */
  private drawLoots(b: Battle | null, dt: number): void {
    const leader = b?.units.find(isLeader);
    const me = leader ? this.view(leader) : null;
    for (const l of this.loot.items) {
      if (!l.on) continue;
      const purse = l.kind === 'gold' || l.kind === 'gem';
      const tx = purse ? this.w * (l.kind === 'gold' ? 0.09 : 0.42) : (me?.x ?? this.w * 0.3);
      const ty = purse ? -3 : (me?.y ?? this.h * 0.7) - 13;
      if (moveLoot(l, dt, tx, ty)) {
        l.on = false;
        this.onCollect?.(l.kind);
        if (!purse) this.burst(tx, ty, '#ffe29a', 3, 35);
      } else drawLoot(this.art, l);
    }
  }

  /** 폭주: 화면 테두리를 태우는 도트 불길 */
  private drawFever(left: number): void {
    const { art: ctx, w, h } = this;
    const k = Math.min(1, left / 1.2);
    if (this.vignette.length === 0) {
      this.vignette = [1, 0.8].map((power) => {
        const g = new Grid(w, h);
        const edge = Math.min(27, w * 0.14);
        const [hot, deep] = [ink('#ff7a22'), ink('#c22a10')];
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const side = 1 - Math.min(x, w - 1 - x) / edge;
            const low = 1 - (h - 1 - y) / (edge * 1.1);
            const roof = 0.7 * (1 - y / (edge * 0.7));
            const d = Math.max(side, low, roof) * 0.72 * power;
            if (d > 0 && dither(x, y, d)) g.d[y * w + x] = d > 0.42 ? hot : deep;
          }
        }
        return toCanvas(g);
      });
    }
    const rim = this.vignette[this.calm || Math.sin(this.time * 17) > -0.3 ? 0 : 1];
    if (rim && (k >= 1 || Math.floor(this.time * 12) % 2)) ctx.drawImage(rim, 0, 0);
    if (!this.effectsOn || this.calm) return;
    // 아래에서 솟는 불꽃 혀. 가운데는 낮게 두어 전투를 가리지 않는다.
    const n = Math.ceil(w / 11);
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const edge = Math.abs(u - 0.5) * 2;
      pixelFlame(ctx, u * w, h, 13, 8 + edge * edge * 27, this.time + i * 0.7, k);
    }
  }

  private drawCast(cast: { name: string; left: number; total: number }): void {
    const { art: ctx, w, h } = this;
    const p = 1 - cast.left / cast.total;
    const width = Math.round(w * 0.46);
    const x = Math.round((w - width) / 2);
    const y = Math.round(h * 0.3);
    // 위험한 자리를 붉은 디더링으로 깜빡여 알린다.
    if (Math.sin(this.time * 10) > 0) {
      ctx.fillStyle = 'rgba(255,74,26,0.22)';
      ctx.fillRect(0, 0, Math.round(w * BRAZIER.damage), h);
    }
    ctx.fillStyle = '#160b14';
    ctx.fillRect(x - 1, y - 1, width + 2, 6);
    ctx.fillStyle = '#8a5a2a';
    ctx.fillRect(x, y - 2, width, 1);
    ctx.fillRect(x, y + 5, width, 1);
    ctx.fillRect(x - 2, y - 1, 1, 6);
    ctx.fillRect(x + width + 1, y - 1, 1, 6);
    ctx.fillStyle = p > 0.7 ? '#e8301a' : '#ff8a3d';
    ctx.fillRect(x, y, Math.round(width * p), 4);
    ctx.fillStyle = p > 0.7 ? '#ff8a6a' : '#ffd07a';
    ctx.fillRect(x, y, Math.round(width * p), 1);
    this.labels.push({ text: `${cast.name} ${Math.max(0, cast.left).toFixed(1)}초 뒤`, x: w / 2, y: y - 4, color: '#ffd0a0' });
  }

  /** 보스 마무리 배너의 어두운 띠. 글자는 화면에 옮긴 뒤 찍는다. */
  private drawSlainBand(dt: number): void {
    if (this.slain <= 0) return;
    this.slain += dt;
    if (this.slain >= 1.25) {
      this.slain = 0;
      return;
    }
    const { art: ctx, w, h } = this;
    const k = easeOut(Math.min(1, this.slain / 0.18)) * Math.min(1, (1.25 - this.slain) / 0.15);
    const y = Math.round(h * 0.52);
    const half = Math.round(11 * k);
    ctx.fillStyle = 'rgba(20,6,8,0.82)';
    ctx.fillRect(0, y - half, w, half * 2);
    ctx.fillStyle = '#e0a83c';
    const wide = Math.round(w * 0.42 * k);
    ctx.fillRect((w >> 1) - wide, y - half - 1, wide * 2, 1);
    ctx.fillRect((w >> 1) - wide, y + half, wide * 2, 1);
  }

  // ── 글자(기기 픽셀) ──────────────────────────────────────────
  private drawLabels(step: number, dt: number): void {
    const { screen: s, px } = this;
    if (this.slain <= 0) for (const l of this.labels) pixelText(s, l.text, l.x * px, l.y * px, this.tp, l.color);
    const live: FloatText[] = [];
    for (const t of this.texts) {
      t.t += step;
      if (t.t >= t.dur) continue;
      t.vy += 28 * step;
      t.x += t.vx * step;
      t.y += t.vy * step;
      live.push(t);
      // 사라질 때는 흐려지는 대신 깜빡인다.
      if (t.t > t.dur * 0.8 && Math.floor(t.t * 24) % 2) continue;
      const size = this.scale(t.size) + (t.pop && t.t < 0.08 ? 1 : 0);
      pixelText(s, t.text, t.x * px, t.y * px, size, t.color);
    }
    this.texts = live;
    this.drawCombo(dt);
    if (this.slain > 0) {
      const big = this.slain < 0.09 && !this.calm ? 3 : 2;
      pixelText(s, 'BOSS SLAIN!', this.canvas.width / 2, Math.round(this.h * 0.52) * px + 5 * this.tp * big, this.tp * big, SLAIN);
    }
    this.drawBanner(dt);
  }

  private drawCombo(dt: number): void {
    const c = this.combo;
    c.left -= dt;
    c.pop = Math.max(0, c.pop - dt * 7);
    if (c.left <= 0) {
      c.n = 0;
      return;
    }
    if (c.n < COMBO_SHOW || (c.left < 0.5 && Math.floor(c.left * 16) % 2)) return;
    const hot: TextColor = c.n >= 50 ? ['#ffe0b0', '#ff8a4a', '#ff3a2a'] : c.n >= 25 ? ['#fff0b8', '#ffb04a', '#ff7a2a'] : ['#fff6cc', '#ffe27a', '#ffb83a'];
    const right = this.canvas.width - Math.round(54 * this.dpr);
    const y = Math.round((this.banner ? 88 : 74) * this.dpr);
    const tail = textWidth('COMBO!', this.tp, '#fff1d6');
    pixelText(this.screen, 'COMBO!', right, y, this.tp, '#fff1d6', 'right');
    pixelText(this.screen, String(c.n), right - tail - 2 * this.tp, y + (c.pop > 0.5 ? this.tp : 0), this.tp * 2, hot, 'right');
  }

  /** 알림의 설명을 양쪽 아이콘 열 사이 폭에 맞춰 나눈다. */
  private wrapSub(sub: string, used: number): { text: string; beside: boolean }[] {
    const room = this.canvas.width - Math.round(104 * this.dpr);
    if (used + textWidth(sub, this.tp, SUB_INK) <= room) return [{ text: sub, beside: true }];
    const lines: string[] = [];
    for (const word of sub.split(' ')) {
      const last = lines[lines.length - 1];
      if (last !== undefined && textWidth(`${last} ${word}`, this.tp, SUB_INK) <= room) lines[lines.length - 1] = `${last} ${word}`;
      else lines.push(word);
    }
    return lines.map((text) => ({ text, beside: false }));
  }

  /** 캐릭터 머리 위, 상단 HUD 아래의 하늘에 떠올랐다 사라진다. */
  private drawBanner(dt: number): void {
    const bn = this.banner;
    if (!bn) return;
    bn.t += dt;
    const dur = bn.sub && bn.sub.length > 14 ? 3 : 1.9;
    if (bn.t >= dur) {
      this.banner = null;
      return;
    }
    const s = this.screen;
    const inP = easeOut(Math.min(1, bn.t / 0.3));
    const out = Math.min(1, (dur - bn.t) / 0.35);
    // 첫 줄 전투원의 명패와 HUD 사이에 놓는다.
    const heads = (this.cellPos(0, 0).y - TALL - 10) / this.unit;
    const y = Math.round((Math.max(63, 50 + (heads - 50) * 0.42) + (1 - inP) * 5) * this.dpr);
    const gap = 5 * this.tp;
    const mainW = textWidth(bn.text, this.tp, bn.color);
    const lines = bn.sub ? this.wrapSub(bn.sub, mainW + gap) : [];
    // 한 줄에 들어가면 나란히, 아니면 설명을 제목 아래에 접어 쓴다.
    const inline = lines.length === 1 && lines[0]?.beside === true;
    const subW = inline ? textWidth(lines[0]?.text ?? '', this.tp, SUB_INK) + gap : 0;
    const left = Math.round(this.canvas.width / 2 - (mainW + subW) / 2);
    s.globalAlpha = Math.round(Math.min(inP, out) * 4) / 4;
    pixelText(s, bn.text, left, y, this.tp, bn.color, 'left');
    lines.forEach((l, i) => {
      if (l.beside) pixelText(s, l.text, left + mainW + gap, y, this.tp, SUB_INK, 'left');
      else pixelText(s, l.text, Math.round(this.canvas.width / 2), y + (i + 1) * 14 * this.tp, this.tp, SUB_INK, 'center');
    });
    // 양옆으로 끊기며 뻗는 금실
    s.fillStyle = bn.color;
    const p = this.px;
    for (const dir of [-1, 1]) {
      const from = dir < 0 ? left - 4 * p : left + mainW + subW + 3 * p;
      for (let i = 0; i < Math.round(12 * inP); i++) if (i < 6 || i % 2 === 0) s.fillRect(from + dir * i * p, y - 5 * this.tp, p, Math.max(1, p >> 1));
    }
    s.globalAlpha = 1;
  }
}
