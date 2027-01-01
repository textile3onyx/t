import { useEffect, useState } from 'react';

/** 쓰는 화면이 떠 있는 동안 기기가 스스로 화면을 끄지 않게 한다. 지원하지 않거나 거절되면 false를 돌려준다. */
export function useWakeLock(): boolean {
  const [ok, setOk] = useState(true);
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    // 다른 앱에 다녀오면 브라우저가 잠금을 풀기 때문에 돌아올 때마다 다시 건다.
    const hold = async () => {
      if (document.hidden) return;
      if (!('wakeLock' in navigator)) return setOk(false);
      try {
        const next = await navigator.wakeLock.request('screen');
        if (gone) return void next.release();
        lock = next;
        setOk(true);
      } catch {
        // 배터리 절약 중이면 거절될 수 있다.
        setOk(false);
      }
    };
    void hold();
    document.addEventListener('visibilitychange', hold);
    return () => {
      gone = true;
      document.removeEventListener('visibilitychange', hold);
      void lock?.release();
    };
  }, []);
  return ok;
}
