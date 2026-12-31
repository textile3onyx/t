import { useEffect, useRef } from 'react';
import { type Grid, toCanvas } from '@/render/pixel';

/** 도트 그림 한 장을 창에 맞는 가장 큰 정수 배율로 가운데에 찍는다. cover면 창을 덮는 배율을 쓴다. */
export function PixelArt({ art, className, cover = false }: { art: Grid; className?: string; cover?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const img = toCanvas(art);
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      const ctx = canvas.getContext('2d');
      if (!w || !h || !ctx) return;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      const fit = [w / art.w, h / art.h];
      const k = Math.max(1, cover ? Math.ceil(Math.max(...fit)) : Math.floor(Math.min(...fit)));
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(img, Math.round((w - art.w * k) / 2), cover ? Math.round((h - art.h * k) / 2) : h - art.h * k, art.w * k, art.h * k);
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(canvas);
    return () => watch.disconnect();
  }, [art, cover]);
  return <canvas ref={ref} className={className} style={{ imageRendering: 'pixelated' }} aria-hidden="true" />;
}
