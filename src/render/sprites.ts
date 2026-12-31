import type { ClassId } from '../data/classes';
import { getHero, type HeroLook } from '../data/heroes';
import { lookFromKey } from '../data/skins';
import type { UnitInit } from '../engine/battle';
import { drawHero, HERO_BOX, type Motion, type PoseId } from './heroSprite';
import { beastBox, drawBeast, type BeastPose } from './monsterSprite';
import { dither, Grid, ink, toCanvas } from './pixel';

/** 도트 한 장. x·y는 발밑 좌표 */
export interface Frame {
  grid: Grid;
  img: HTMLCanvasElement;
  /** 피격 순간의 하얀 실루엣 */
  white: HTMLCanvasElement;
  x: number;
  y: number;
}

export const POSES: readonly PoseId[] = ['idle0', 'idle1', 'idle2', 'idle3', 'walk0', 'walk1', 'walk2', 'walk3', 'wind0', 'wind1', 'smear0', 'smear1', 'follow', 'hit'];

const MOTION: Record<ClassId, Motion> = { guardian: 'slash', swordsman: 'slash', fighter: 'thrust', strategist: 'cast' };
export const motionOf = (cls: ClassId | null): Motion => (cls ? MOTION[cls] : 'slash');

const BEAST: Record<PoseId, BeastPose> = {
  idle0: 'idle0', idle1: 'idle1', idle2: 'idle2', idle3: 'idle3', walk0: 'idle0', walk1: 'idle1', walk2: 'idle2', walk3: 'idle3',
  wind0: 'wind', wind1: 'wind', smear0: 'smear', smear1: 'smear', follow: 'follow', hit: 'hit',
};

const WHITE = ink('#fffaf0');
const frames = new Map<string, Frame>();
const LIMIT = 520;

function keep(key: string, make: () => { grid: Grid; x: number; y: number }): Frame {
  const hit = frames.get(key);
  if (hit) return hit;
  const { grid, x, y } = make();
  const frame: Frame = { grid, img: toCanvas(grid), white: toCanvas(grid.silhouette(WHITE)), x, y };
  // 외형 조합이 쌓여도 오래된 그림부터 버린다.
  if (frames.size >= LIMIT) frames.delete(frames.keys().next().value ?? '');
  frames.set(key, frame);
  return frame;
}

/** 장비 외형 열쇠가 있으면 그 모습으로, 없으면 타고난 모습으로 */
export function lookOf(id: string, look?: string): HeroLook {
  const base = getHero(id).look;
  return look === undefined ? base : lookFromKey(base, look);
}

export function heroGrid(id: string, worn: string | undefined, pose: PoseId): Grid {
  const hero = getHero(id);
  return drawHero(lookOf(id, worn), pose, motionOf(hero.cls), hero.element);
}

export function heroFrame(id: string, worn: string | undefined, pose: PoseId): Frame {
  return keep(`h:${id}:${worn ?? ''}:${pose}`, () => ({ grid: heroGrid(id, worn, pose), x: HERO_BOX.x, y: HERO_BOX.y }));
}

export function unitFrame(init: UnitInit, pose: PoseId): Frame {
  const sp = init.sprite;
  if (sp.type === 'hero') return heroFrame(sp.id, sp.look, pose);
  const size = init.size ?? 1;
  const act = BEAST[pose];
  return keep(`m:${sp.shape}:${sp.color}:${sp.accent}:${size}:${act}`, () => {
    const box = beastBox(size);
    return { grid: drawBeast(sp.shape, sp.color, sp.accent, size, act), x: box.x, y: box.y };
  });
}

const tints = new Map<string, HTMLCanvasElement>();
let tintOf = new WeakMap<Grid, number>();
let tintSerial = 0;

function tinted(key: string, make: () => Grid): HTMLCanvasElement {
  const hit = tints.get(key);
  if (hit) return hit;
  const canvas = toCanvas(make());
  if (tints.size > 260) {
    tints.clear();
    tintOf = new WeakMap();
  }
  tints.set(key, canvas);
  return canvas;
}

function serial(g: Grid): number {
  let n = tintOf.get(g);
  if (n === undefined) {
    n = ++tintSerial;
    tintOf.set(g, n);
  }
  return n;
}

/** 돌진이 남기는 성긴 잔상 */
export function ghost(f: Frame, color: string, density: number): HTMLCanvasElement {
  return tinted(`${serial(f.grid)}:${color}:${density}`, () => f.grid.silhouette(ink(color), density));
}

/** 나타나거나 쓰러질 때 다섯 단계로 성글어지는 그림. level 5가 온전한 모습 */
export function dissolve(f: Frame, level: number): HTMLCanvasElement {
  if (level >= 5) return f.img;
  return tinted(`d:${serial(f.grid)}:${level}`, () => {
    const out = new Grid(f.grid.w, f.grid.h);
    for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) if (dither(x, y, level / 5)) out.d[y * out.w + x] = f.grid.get(x, y);
    return out;
  });
}

/** 강화 단계가 오를수록 두꺼워지는 무기 빛 */
export function weaponGlow(id: string, worn: string | undefined, pose: PoseId, color: string, tier: number): HTMLCanvasElement {
  return tinted(`g:${id}:${worn ?? ''}:${pose}:${color}:${tier}`, () => {
    const hero = getHero(id);
    const src = drawHero(lookOf(id, worn), pose, motionOf(hero.cls), hero.element, true);
    const out = new Grid(src.w, src.h);
    const c = ink(color);
    const reach = tier >= 5 ? 3 : tier >= 3 ? 2 : 1;
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        if (src.get(x, y)) continue;
        let near = 99;
        for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) if (src.get(x + i, y + j)) near = Math.min(near, Math.abs(i) + Math.abs(j));
        if (near <= reach && dither(x, y, near === 1 ? 0.45 + tier * 0.1 : near === 2 ? 0.45 : 0.22)) out.d[y * out.w + x] = c;
      }
    }
    return out;
  });
}
