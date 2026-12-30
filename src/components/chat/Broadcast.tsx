import { Megaphone } from 'lucide-react';
import { useEffect } from 'react';
import { useWorld } from '@/store/worldStore';

/** 전투 화면 위쪽을 가로지르는 황금 전광판. 소식이 있을 때만 몇 초 떴다가 사라진다. */
export function Broadcast() {
  const item = useWorld((s) => s.broadcasts[0]);
  const shift = useWorld((s) => s.shiftBroadcast);
  const span = item?.mine ? 6200 : 4600;
  useEffect(() => {
    if (!item) return;
    const timer = setTimeout(shift, span);
    return () => clearTimeout(timer);
  }, [item, shift, span]);
  if (!item) return null;
  return (
    <div className="pointer-events-none absolute inset-x-[52px] top-[46px] z-[1] h-[22px]" role="status">
      <div
        key={item.id}
        className={`broadcast flex h-full items-center gap-1.5 overflow-hidden rounded-full pr-1 pl-2 ${item.mine ? 'bg-linear-to-r from-[#7a4308] via-[#e2a02c] to-[#7a4308] text-[#2a1404]' : 'bg-soot-950/85 text-[#ffdca8]'}`}
        style={{ '--span': `${span}ms` } as React.CSSProperties}
      >
        <Megaphone size={13} className="relative z-[1] shrink-0" aria-hidden="true" />
        <span className="min-w-0 flex-1 overflow-hidden">
          <span className={`marquee block w-max text-[12px] leading-none whitespace-nowrap ${item.mine ? 'font-extrabold' : 'font-bold'}`}>{item.text}</span>
        </span>
      </div>
    </div>
  );
}
