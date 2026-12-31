import { useEffect, useRef } from 'react';
import { BATTLES } from '../data/campaign';
import { GLYPH, type TerrainId } from '../data/terrain';
import type { FactionId } from '../data/types';
import { bakeSprite, checkSprites, spriteIds } from '../render/sprites';
import { bakeMap, TILE } from '../render/tiles';

/** 개발용: 모든 도트를 크게 늘어놓는다. 주소에 ?gallery를 붙이면 열린다. */
export function Gallery() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const k = 5;
    const ids = spriteIds();
    const factions: FactionId[] = ['goguryeo', 'goryeo', 'sui', 'tang', 'khitan'];
    const cell = 18 * k + 6;
    const mapsTop = factions.length * cell + 40;
    canvas.width = Math.max(ids.length * cell, 1600);
    canvas.height = mapsTop + 3 * (12 * TILE * 3 + 20);
    const ctx = canvas.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#5c9e4a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    factions.forEach((faction, row) => {
      ids.forEach((id, col) => {
        const tone = col % 9 === 8 && row === 4 ? 'done' : 'normal';
        ctx.drawImage(bakeSprite(id, faction, row >= 2, tone), col * cell + 3, row * cell + 3, 18 * k, 18 * k);
      });
    });
    ctx.fillStyle = '#fff';
    ctx.font = '12px sans-serif';
    ids.forEach((id, col) => ctx.fillText(id, col * cell + 3, factions.length * cell + 14));
    const problems = checkSprites();
    if (problems.length) ctx.fillText(problems.join(' / '), 4, factions.length * cell + 30);
    BATTLES.forEach((def, i) => {
      const w = def.map[0]!.length;
      const h = def.map.length;
      const tiles: TerrainId[] = def.map.flatMap((row) => [...row].map((ch) => GLYPH[ch] ?? 'plain'));
      const art = bakeMap(tiles, w, h, def.theme, false);
      const x = (i % 5) * (w * TILE * 3 + 12) + 6;
      const y = mapsTop + Math.floor(i / 5) * (12 * TILE * 3 + 20);
      ctx.drawImage(art.frames[0], x, y, w * TILE * 3, h * TILE * 3);
      if (art.dark) ctx.drawImage(art.dark[0], x, y, w * TILE * 3, h * TILE * 3);
    });
  }, []);
  return <canvas ref={ref} className="pixel" />;
}
