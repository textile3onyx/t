import { useEffect, useRef } from 'react';
import { GameIcon, type CurrencyIcon } from './GameIcon';

/** 도트 한 변의 수와, 도트 하나의 CSS 크기 */
const GRID = 24;
const DOT = 2;

const baked = new Map<CurrencyIcon, HTMLCanvasElement>();

const rgb = (hex: string): number[] => {
  const h = hex.length === 4 ? [...hex.slice(1)].map((c) => c + c).join('') : hex.slice(1);
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};

/** 선 그림을 24칸 격자에 찍고, 번진 색을 그 그림이 쓰는 색으로 되돌려 도트의 모서리를 세운다. */
async function bake(svg: SVGSVGElement): Promise<HTMLCanvasElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('width', String(GRID));
  copy.setAttribute('height', String(GRID));
  const inks = [copy, ...copy.querySelectorAll('*')]
    .flatMap((el) => [el.getAttribute('fill'), el.getAttribute('stroke')])
    .filter((c): c is string => c?.startsWith('#') ?? false)
    .map(rgb);
  const img = new Image();
  img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await img.decode();
  const out = document.createElement('canvas');
  out.width = GRID;
  out.height = GRID;
  const ctx = out.getContext('2d');
  if (!ctx) return out;
  ctx.drawImage(img, 0, 0, GRID, GRID);
  const data = ctx.getImageData(0, 0, GRID, GRID);
  const d = data.data;
  for (let i = 0; i < d.length; i += 4) {
    if ((d[i + 3] ?? 0) < 120) {
      d[i + 3] = 0;
      continue;
    }
    let best = inks[0] ?? [0, 0, 0];
    let least = Infinity;
    for (const ink of inks) {
      const gap = ink.reduce((sum, v, k) => sum + (v - (d[i + k] ?? 0)) ** 2, 0);
      if (gap < least) {
        least = gap;
        best = ink;
      }
    }
    d.set([...best, 255], i);
  }
  ctx.putImageData(data, 0, 0);
  return out;
}

/** 크게 보여 주는 재화 그림(48px). 시트에 있는 것은 시트의 도트를, 선 그림은 도트로 구워서 쓴다. */
export function PixelIcon({ name }: { name: CurrencyIcon }) {
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = box.current;
    const svg = el?.querySelector('svg');
    if (!el || !svg) return;
    let live = true;
    const show = (art: HTMLCanvasElement) => {
      const view = el.querySelector('canvas');
      if (!live || !view) return;
      view.getContext('2d')?.drawImage(art, 0, 0);
      svg.style.display = 'none';
    };
    const ready = baked.get(name);
    if (ready) show(ready);
    else {
      bake(svg)
        .then((art) => {
          baked.set(name, art);
          show(art);
        })
        .catch(() => undefined); // 굽지 못하면 선 그림이 그대로 보인다
    }
    return () => {
      live = false;
    };
  }, [name]);

  return (
    <span ref={box} className="relative grid size-12 place-items-center" aria-hidden="true">
      <GameIcon name={name} size={GRID * DOT} />
      <canvas width={GRID} height={GRID} className="pixel-canvas pointer-events-none absolute inset-0 size-full" />
    </span>
  );
}
