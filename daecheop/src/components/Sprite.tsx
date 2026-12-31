import { useEffect, useRef } from 'react';
import type { TerrainId } from '../data/terrain';
import type { FactionId, Theme } from '../data/types';
import { bakeSprite, type SpriteTone } from '../render/sprites';
import { bakeTile } from '../render/tiles';

/** 부대 도트 한 장. 정수배로만 키운다. */
export function Sprite({ id, faction, scale = 3, flip = false, tone = 'normal', className = '' }: {
  id: string;
  faction: FactionId;
  scale?: number;
  flip?: boolean;
  tone?: SpriteTone;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const img = bakeSprite(id, faction, flip, tone);
    canvas.width = img.width;
    canvas.height = img.height;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
  }, [id, faction, flip, tone]);
  return <canvas ref={ref} aria-hidden className={`pixel shrink-0 ${className}`} style={{ width: 18 * scale, height: 18 * scale }} />;
}

/** 지형 한 칸 */
export function TileIcon({ terrain, theme, scale = 2, className = '' }: {
  terrain: TerrainId;
  theme: Theme;
  scale?: number;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const img = bakeTile(terrain, theme);
    canvas.width = img.width;
    canvas.height = img.height;
    canvas.getContext('2d')!.drawImage(img, 0, 0);
  }, [terrain, theme]);
  return <canvas ref={ref} aria-hidden className={`pixel shrink-0 ${className}`} style={{ width: 16 * scale, height: 16 * scale }} />;
}
