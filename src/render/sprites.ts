import { getHero, type HeroLook } from '../data/heroes';
import { lookFromKey } from '../data/skins';
import type { UnitInit } from '../engine/battle';
import { drawHeroBody, drawHeroWeapon, HAND, weaponRest } from './heroSprite';
import { drawMonster } from './monsterSprite';

/** 스프라이트 한 장이 덮는 영역. 발밑(0,0)이 가로 중앙, 아래에서 12만큼 위에 온다. */
export const BOX = { size: 104, footX: 52, footY: 92 } as const;

export interface Sprite {
  body: HTMLCanvasElement;
  weapon: HTMLCanvasElement | null;
  hand: { x: number; y: number };
  rest: number;
  /** 흰색 실루엣. 피격 점멸에 쓴다. */
  flash: HTMLCanvasElement;
}

const cache = new Map<string, Sprite>();

function sheet(scale: number, draw: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(BOX.size * scale);
  canvas.height = Math.ceil(BOX.size * scale);
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(scale, scale);
    ctx.translate(BOX.footX, BOX.footY);
    draw(ctx);
  }
  return canvas;
}

function silhouette(src: HTMLCanvasElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = src.width;
  canvas.height = src.height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.drawImage(src, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = '#fff4e2';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  return canvas;
}

/** 장비 외형 열쇠가 있으면 그 모습으로, 없으면 타고난 모습으로 */
export function lookOf(id: string, look?: string): HeroLook {
  const base = getHero(id).look;
  return look === undefined ? base : lookFromKey(base, look);
}

export function heroSprite(id: string, scale: number, worn?: string): Sprite {
  const key = `h:${id}:${worn ?? ''}:${scale}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const look = lookOf(id, worn);
  const body = sheet(scale, (ctx) => drawHeroBody(ctx, look));
  const sprite: Sprite = {
    body,
    weapon: sheet(scale, (ctx) => drawHeroWeapon(ctx, look)),
    hand: HAND,
    rest: weaponRest(look),
    flash: silhouette(body),
  };
  cache.set(key, sprite);
  return sprite;
}

export function unitSprite(init: UnitInit, scale: number): Sprite {
  if (init.sprite.type === 'hero') return heroSprite(init.sprite.id, scale, init.sprite.look);
  const { shape, color, accent } = init.sprite;
  // 크게 그리는 보스는 더 촘촘한 원본을 쓴다.
  const res = Math.min(6, Math.ceil(scale * (init.size ?? 1)));
  const key = `m:${shape}:${color}:${res}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const body = sheet(res, (ctx) => drawMonster(ctx, shape, color, accent));
  const sprite: Sprite = { body, weapon: null, hand: HAND, rest: 0, flash: silhouette(body) };
  cache.set(key, sprite);
  return sprite;
}

/** 초상 카드처럼 정지 화면에 영웅을 그린다. ctx는 발밑이 원점이어야 한다. */
export function paintHero(ctx: CanvasRenderingContext2D, id: string, worn?: string): void {
  const look = lookOf(id, worn);
  drawHeroBody(ctx, look);
  ctx.save();
  ctx.translate(HAND.x, HAND.y);
  ctx.rotate(weaponRest(look));
  drawHeroWeapon(ctx, look);
  ctx.restore();
}
