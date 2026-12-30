import { useEffect, useRef } from 'react';
import { ELEMENTS } from '@/data/elements';
import { getHero, RARITY } from '@/data/heroes';
import { paintHero } from '@/render/sprites';

const faces = new Map<string, HTMLCanvasElement>();

/** 상반신을 한 번만 그려 두고 크기만 바꿔 쓴다. */
function face(id: string, full: boolean): HTMLCanvasElement {
  const key = `${id}:${full}`;
  const hit = faces.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  const px = full ? 420 : 200;
  canvas.width = px;
  canvas.height = px;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // 정사각형 창 안에 들어오는 범위(스프라이트 단위)
    const view = full ? 92 : 56;
    ctx.scale(px / view, px / view);
    ctx.translate(view / 2 - (full ? 3 : 1), full ? view - 10 : view + 6);
    paintHero(ctx, id);
  }
  faces.set(key, canvas);
  return canvas;
}

export function HeroArt({ id, className, full = false }: { id: string; className?: string; full?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const src = face(id, full);
    if (!canvas) return;
    canvas.width = src.width;
    canvas.height = src.height;
    canvas.getContext('2d')?.drawImage(src, 0, 0);
  }, [id, full]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

/** 등급 색 테두리와 속성 색 바탕을 가진 영웅 초상 */
export function HeroPortrait({ id, className = 'size-14', locked = false }: { id: string; className?: string; locked?: boolean }) {
  const hero = getHero(id);
  const rarity = RARITY[hero.rarity];
  const element = ELEMENTS[hero.element];
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-[10px] ${className}`}
      style={{
        background: `radial-gradient(circle at 50% 28%, ${element.color}66, transparent 62%), linear-gradient(180deg, ${element.deep}, #150f17)`,
        boxShadow: `inset 0 0 0 2px ${locked ? '#4d3f4e' : rarity.color}`,
        filter: locked ? 'grayscale(1) brightness(0.45)' : undefined,
      }}
    >
      <HeroArt id={id} className="absolute inset-[2px] h-[calc(100%-4px)] w-[calc(100%-4px)] rounded-lg" />
    </span>
  );
}
