import { useEffect, useRef } from 'react';
import { ELEMENTS } from '@/data/elements';
import { getHero, LEADER_ID, RARITY } from '@/data/heroes';
import { leaderLook } from '@/engine/stats';
import { paintHero } from '@/render/sprites';
import { useGame } from '@/store/gameStore';

const faces = new Map<string, HTMLCanvasElement>();

/** 상반신을 한 번만 그려 두고 크기만 바꿔 쓴다. */
function face(id: string, full: boolean, look?: string): HTMLCanvasElement {
  const key = `${id}:${full}:${look ?? ''}`;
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
    paintHero(ctx, id, look);
  }
  // 외형 조합이 쌓여도 오래된 그림부터 버린다.
  if (faces.size > 140) faces.delete(faces.keys().next().value ?? '');
  faces.set(key, canvas);
  return canvas;
}

/** 내 캐릭터는 지금 걸친 장비(형상변환 포함)로 그린다. look을 주면 그 외형을 쓴다. */
export function HeroArt({ id, className, full = false, look }: { id: string; className?: string; full?: boolean; look?: string }) {
  const mine = useGame((s) => (id === LEADER_ID && look === undefined ? leaderLook(s) : undefined));
  const worn = look ?? mine;
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const src = face(id, full, worn);
    if (!canvas) return;
    canvas.width = src.width;
    canvas.height = src.height;
    canvas.getContext('2d')?.drawImage(src, 0, 0);
  }, [id, full, worn]);
  return <canvas ref={ref} className={className} aria-hidden="true" />;
}

/** 등급 색 테두리와 속성 색 바탕을 가진 영웅 초상 */
export function HeroPortrait({ id, className = 'size-14', locked = false, look }: { id: string; className?: string; locked?: boolean; look?: string }) {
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
      <HeroArt id={id} look={look} className="absolute inset-[2px] h-[calc(100%-4px)] w-[calc(100%-4px)] rounded-lg" />
    </span>
  );
}
