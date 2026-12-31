import { useEffect, useRef } from 'react';
import { GLYPH, type TerrainId } from '../data/terrain';
import type { BattleDef } from '../data/types';
import { unitKind } from '../data/units';
import { bakeSprite } from '../render/sprites';
import { bakeMap, TILE } from '../render/tiles';

/** 전투 앞에 보는 전장의 모습. 처음 놓인 부대까지 그린다. */
export function MapPreview({ def, scale = 2 }: { def: BattleDef; scale?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const w = def.map[0]?.length ?? 0;
  const h = def.map.length;
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const tiles: TerrainId[] = def.map.flatMap((row) => [...row].map((ch) => GLYPH[ch] ?? 'plain'));
    const art = bakeMap(tiles, w, h, def.theme, false);
    canvas.width = w * TILE;
    canvas.height = h * TILE;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(art.frames[0], 0, 0);
    const draw = (list: BattleDef['allies'], ally: boolean) => {
      for (const p of [...list].sort((a, b) => a.y - b.y)) {
        const kind = unitKind(p.kind);
        ctx.fillStyle = ally ? 'rgba(60, 150, 255, 0.6)' : 'rgba(240, 70, 55, 0.6)';
        ctx.fillRect(p.x * TILE + 2, p.y * TILE + 13, 12, 1);
        ctx.drawImage(bakeSprite(kind.sprite, kind.faction, !ally), p.x * TILE - 1, p.y * TILE - 3);
      }
    };
    draw(def.enemies, false);
    draw(def.allies, true);
    if (art.dark) ctx.drawImage(art.dark[0], 0, 0);
  }, [def, w, h]);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={`${def.title} 전장 지도`}
      className="pixel block"
      style={{ width: w * TILE * scale, height: h * TILE * scale }}
    />
  );
}
