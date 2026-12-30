import { Lock } from 'lucide-react';
import { slotFeature } from '@/data/features';
import { stageLabel } from '@/data/stages';

/** 아직 열리지 않은 출격 슬롯의 자리 */
export function LockedSlot({ slot, className = 'size-11' }: { slot: number; className?: string }) {
  const need = slotFeature(slot);
  return (
    <span className={`grid shrink-0 place-content-center justify-items-center gap-0.5 rounded-[10px] bg-soot-950 text-bone-mute ${className}`}>
      <Lock size={14} aria-hidden="true" />
      <span className="text-[11px] leading-none font-bold">{need ? stageLabel(need.stage) : ''}</span>
    </span>
  );
}
