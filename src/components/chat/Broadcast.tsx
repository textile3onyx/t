import { Megaphone } from 'lucide-react';
import { useEffect } from 'react';
import { useWorld } from '@/store/worldStore';

const SPAN = 3000;

/** 황금 전광판. UR 영웅 획득과 챕터 보스 돌파 때만 3초 동안 전투 화면 위를 가른다. */
export function Broadcast() {
  const item = useWorld((s) => s.broadcasts[0]);
  const shift = useWorld((s) => s.shiftBroadcast);
  useEffect(() => {
    if (!item) return;
    const timer = setTimeout(shift, SPAN);
    return () => clearTimeout(timer);
  }, [item, shift]);
  if (!item) return null;
  return (
    <div className="pointer-events-none absolute inset-x-[48px] top-[44px] z-[3] h-[26px]" role="status">
      <div
        key={item.id}
        className="broadcast flex h-full items-center justify-center gap-1.5 overflow-hidden border-2 border-[#5a2c04] bg-linear-to-r from-[#7a4308] via-[#ffc94a] to-[#7a4308] px-2 text-[#2a1404]"
        style={{ '--span': `${SPAN}ms` } as React.CSSProperties}
      >
        <Megaphone size={14} className="shrink-0" aria-hidden="true" />
        <span className="truncate text-[13px] leading-none font-extrabold">{item.text}</span>
      </div>
    </div>
  );
}
