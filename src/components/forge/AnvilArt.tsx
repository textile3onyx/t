import { useCallback, useEffect, useState } from 'react';
import { useForgeFx } from '@/hooks/useAutoForge';
import { FORGE_FRAMES, paintForge } from '@/render/props';
import { PixelArt } from '../ui/PixelArt';

/** 한 번 두드릴 때 프레임마다 머무는 시간(ms). 들어 올릴 때는 느리고 내려칠 때는 한순간이다 */
const HOLD = [0, 60, 80, 90, 60, 60];

/** 두드릴 때마다 방망이질 여섯 프레임을 처음부터 재생한다. 쉬는 동안에도 불길은 일렁인다. */
export function AnvilArt({ heat }: { heat: string }) {
  const strikes = useForgeFx((s) => s.strikes);
  const [frame, setFrame] = useState(0);
  const [flame, setFlame] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => setFlame((f) => 1 - f), 240);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!strikes) return;
    let timer = 0;
    const step = (n: number) => {
      setFrame(n % FORGE_FRAMES);
      if (n < FORGE_FRAMES) timer = window.setTimeout(() => step(n + 1), HOLD[n] ?? 60);
    };
    step(1);
    return () => {
      window.clearTimeout(timer);
      setFrame(0);
    };
  }, [strikes]);
  const paint = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => paintForge(ctx, w, h, frame, heat, flame), [frame, heat, flame]);
  return (
    <span className="relative block size-full">
      <PixelArt paint={paint} className="absolute inset-0 size-full" />
      {strikes > 0 && <b key={strikes} className="ttukttak absolute top-[34%] right-0 font-display text-lg leading-none font-black text-gold" aria-hidden="true">뚝딱!</b>}
    </span>
  );
}
