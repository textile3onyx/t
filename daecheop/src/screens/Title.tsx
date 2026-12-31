import { useEffect, useRef } from 'react';
import { BATTLES } from '../data/campaign';
import type { TerrainId } from '../data/terrain';
import type { FactionId } from '../data/types';
import { bakeSprite } from '../render/sprites';
import { bakeMap, TILE } from '../render/tiles';
import { totalStars, useSave } from '../store/save';
import { Stars } from '../components/Stars';

const ROWS: TerrainId[][] = [
  ['forest', 'plain', 'hill', 'plain', 'plain', 'forest', 'plain'],
  ['plain', 'plain', 'plain', 'plain', 'plain', 'plain', 'plain'],
  ['low', 'low', 'ford', 'ford', 'low', 'low', 'low'],
];
/** 그림, 세력, 왼쪽에서의 도트 자리, 뒤집기 */
const CAST: [string, FactionId, number, boolean][] = [
  ['eulji', 'goguryeo', 3, false], ['yeon', 'goguryeo', 20, false], ['gang', 'goryeo', 37, false],
  ['general', 'sui', 58, true], ['rider', 'tang', 75, true], ['rider', 'khitan', 92, true],
];

/** 세 장수와 세 나라의 군대가 마주 선 띠 그림 */
function Scene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const art = bakeMap(ROWS.flat(), 7, 3, 'summer', false);
    canvas.width = 7 * TILE;
    canvas.height = 3 * TILE;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(art.frames[0], 0, 0);
    for (const [id, faction, x, flip] of CAST) ctx.drawImage(bakeSprite(id, faction, flip), x, TILE - 3);
  }, []);
  return (
    <canvas ref={ref} aria-hidden className="pixel block rounded-sm ring-1 ring-ink-600" style={{ width: 7 * TILE * 3, height: 3 * TILE * 3 }} />
  );
}

const WARS = [
  { year: '612', name: '살수', who: '을지문덕', foe: '수' },
  { year: '662', name: '사수', who: '연개소문', foe: '당' },
  { year: '1019', name: '귀주', who: '강감찬', foe: '거란' },
];

export function Title({ onStart }: { onStart: () => void }) {
  const cleared = useSave((s) => s.cleared);
  const stars = totalStars(cleared);
  const started = Object.keys(cleared).length > 0;
  return (
    <main className="flex h-full flex-col items-center px-5 pt-safe pb-safe">
      <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-5 py-6">
        <p className="text-[12px] font-semibold tracking-[0.3em] text-hanji-mute">턴제 전술</p>
        <div className="relative">
          <h1 className="font-serif text-[56px] leading-none font-black tracking-tight text-hanji">대첩전기</h1>
          <span
            aria-hidden
            className="absolute -top-3 -right-9 grid size-11 animate-stamp place-items-center rounded-[5px] bg-seal font-serif text-[15px] leading-none font-black text-[#ffe9d6] shadow-[inset_0_0_0_2px_rgba(255,255,255,0.25)]"
          >
            大捷
          </span>
        </div>
        <p className="text-center font-serif text-[15px] leading-relaxed text-hanji-dim">
          세 번의 침략, 세 번의 대첩.
          <br />
          나라를 지켜 낸 장수들의 싸움을 따라간다.
        </p>
        <Scene />
        <ul className="grid w-full max-w-[336px] grid-cols-3 gap-2">
          {WARS.map((w) => (
            <li key={w.year} className="rounded-md border border-ink-700 bg-ink-850 px-2 py-2 text-center">
              <p className="font-pixel text-[12px] leading-none text-gilt">{w.year}</p>
              <p className="mt-1.5 font-serif text-[15px] leading-none font-black text-hanji">{w.name}</p>
              <p className="mt-1.5 text-[11.5px] leading-tight text-hanji-mute">
                {w.who}
                <br />대 {w.foe}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <div className="w-full max-w-[336px] shrink-0 pb-6">
        <button type="button" onClick={onStart} className="btn-seal h-13 w-full rounded-lg text-[17px] tracking-wide">
          {started ? '이어서 출진' : '출진'}
        </button>
        <p className="mt-3 flex items-center justify-center gap-2 text-[12px] text-hanji-mute">
          <Stars count={1} max={1} size={13} />
          전공 {stars} / {BATTLES.length * 3}
          <span aria-hidden>·</span>
          전장 {BATTLES.length}곳
        </p>
      </div>
    </main>
  );
}
