import { useEffect, useMemo, useState } from 'react';
import { useForgeFx } from '@/hooks/useAutoForge';
import { ANVIL_FRAMES, anvilGrid } from '@/render/props';
import { PixelArt } from '../ui/PixelArt';

/** 한 번 두드릴 때 프레임마다 머무는 시간(ms). 들어 올릴 때는 느리고 내려칠 때는 한순간이다 */
const HOLD = [0, 60, 80, 90, 60, 60];

/** 두드릴 때마다 망치질 여섯 프레임을 처음부터 재생한다. */
export function AnvilArt({ heat }: { heat: string }) {
  const strikes = useForgeFx((s) => s.strikes);
  const [frame, setFrame] = useState(0);
  const frames = useMemo(() => Array.from({ length: ANVIL_FRAMES }, (_, i) => anvilGrid(i, heat)), [heat]);
  useEffect(() => {
    if (!strikes) return;
    let timer = 0;
    const step = (n: number) => {
      setFrame(n % ANVIL_FRAMES);
      if (n < ANVIL_FRAMES) timer = window.setTimeout(() => step(n + 1), HOLD[n] ?? 60);
    };
    step(1);
    return () => {
      window.clearTimeout(timer);
      setFrame(0);
    };
  }, [strikes]);
  const art = frames[frame];
  return art ? <PixelArt art={art} className="size-full" /> : null;
}
