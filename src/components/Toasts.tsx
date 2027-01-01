import { useEffect, useRef, useState } from 'react';
import { partyOf } from '@/engine/stats';
import { useGame } from '@/store/gameStore';
import { useUi, type Toast } from '@/store/uiStore';
import { useFormat } from './ui/bits';

const TONE: Record<Toast['tone'], string> = {
  info: 'bg-soot-700 text-bone',
  good: 'bg-[#0e4a52] text-[#d6fffb]',
  bad: 'bg-[#6d1a22] text-[#ffe3df]',
};

function ToastItem({ toast }: { toast: Toast }) {
  const drop = useUi((s) => s.dropToast);
  useEffect(() => {
    const timer = setTimeout(() => drop(toast.id), 2600 + Math.max(0, toast.text.length - 24) * 60);
    return () => clearTimeout(timer);
  }, [drop, toast.id, toast.text]);
  return (
    <div className={`animate-toast rounded-2xl px-4 py-2 text-center text-[13px] font-semibold shadow-[0_6px_16px_rgba(0,0,0,0.5)] ${TONE[toast.tone]}`}>{toast.text}</div>
  );
}

export function Toasts() {
  const toasts = useUi((s) => s.toasts);
  return (
    <div className="pointer-events-none absolute inset-x-4 bottom-[calc(104px+env(safe-area-inset-bottom,0px))] z-50 flex flex-col items-center gap-1.5" role="status">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} />
      ))}
    </div>
  );
}

/** 총 전투력이 바뀔 때마다 상단 전투력 옆에 증감을 띄운다. 짧은 시간의 연속 변화는 하나로 합친다. */
export function CpToast() {
  const cp = useGame((s) => partyOf(s, 'stage').cp);
  const format = useFormat();
  const hold = useUi((s) => s.revealing); // 소환 결과를 미리 흘리지 않는다
  const shown = useRef(cp);
  const [pop, setPop] = useState<{ id: number; diff: number } | null>(null);

  useEffect(() => {
    if (hold || Math.abs(cp - shown.current) < 1) return;
    const timer = setTimeout(() => {
      const diff = cp - shown.current;
      shown.current = cp;
      if (Math.abs(diff) >= 1) setPop({ id: Date.now(), diff });
    }, 140);
    return () => clearTimeout(timer);
  }, [cp, hold]);

  useEffect(() => {
    if (!pop) return;
    const timer = setTimeout(() => setPop(null), 1700);
    return () => clearTimeout(timer);
  }, [pop]);

  if (!pop) return null;
  const up = pop.diff > 0;
  // 1,000 미만은 정확한 값을, 그 이상은 표기 단위를 따른다.
  const size = Math.abs(pop.diff) < 10000 ? Math.round(Math.abs(pop.diff)).toLocaleString('en-US') : format(Math.abs(pop.diff));
  return (
    <div className="pointer-events-none absolute top-[calc(23px+env(safe-area-inset-top,0px))] right-[52px] z-40" role="status">
      <div
        key={pop.id}
        className={`animate-cp rounded-full bg-soot-950 px-3.5 py-1 font-display text-[19px] leading-7 font-extrabold whitespace-nowrap max-[389px]:px-2.5 max-[389px]:text-base max-[389px]:leading-6 shadow-[0_0_0_1px_rgba(255,236,214,0.16),0_6px_18px_rgba(0,0,0,0.55)] ${up ? 'text-patina' : 'text-blood'}`}
      >
        {up ? '+' : '-'}
        {size} CP {up ? '▲' : '▼'}
      </div>
    </div>
  );
}
