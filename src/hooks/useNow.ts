import { useEffect, useState } from 'react';

/** 남은 시간을 보여 주는 동안에만 1초마다 바뀌는 현재 시각 */
export function useNow(active = true, every = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [active, every]);
  return now;
}
