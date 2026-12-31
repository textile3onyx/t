import { useEffect, useRef } from 'react';

/** 기기 픽셀 크기에 맞춘 캔버스. paint가 바뀌거나 창 크기가 달라지면 다시 그린다. */
export function PixelArt({ paint, className }: { paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => void; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.round(canvas.clientWidth * dpr);
      const h = Math.round(canvas.clientHeight * dpr);
      const ctx = canvas.getContext('2d');
      if (!w || !h || !ctx) return;
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
      paint(ctx, w, h);
    };
    draw();
    const watch = new ResizeObserver(draw);
    watch.observe(canvas);
    return () => watch.disconnect();
  }, [paint]);
  return <canvas ref={ref} className={`pixel-canvas ${className ?? ''}`} aria-hidden="true" />;
}
