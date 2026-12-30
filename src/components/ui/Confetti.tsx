import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { play } from '@/core/sound';
import { playConfetti } from '@/render/fx';

/** 창 위로 쏟아지는 금빛 색종이와 폭죽. 조작은 막지 않는다. */
export function Confetti() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    play('firework');
    return playConfetti(ref.current, matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);
  const root = document.getElementById('overlay-root');
  return root ? createPortal(<canvas ref={ref} className="pointer-events-none absolute inset-0 z-[1] size-full" aria-hidden="true" />, root) : null;
}
