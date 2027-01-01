import { Check, Lock } from 'lucide-react';
import type { Ref } from 'react';
import type { Reward } from '@/data/rewards';
import { RewardLine } from '../ui/rewardView';

/** 아래로 이어지는 길 위의 보상 한 칸. 처치 보상과 스테이지 패스가 함께 쓴다. */
export function Step({ label, reward, big, reached, done, last, wide = false, at }: {
  label: string; reward: Reward; big: boolean; reached: boolean; done: boolean; last: boolean;
  /** 이름표에 긴 숫자를 넣을 때 */
  wide?: boolean; at?: Ref<HTMLLIElement>;
}) {
  const open = reached && !done;
  return (
    <li ref={at} className="relative flex items-center gap-3 py-1 pl-1">
      {!last && <span className={`absolute top-1/2 ${wide ? 'left-[29px]' : 'left-[25px]'} h-full w-1 ${reached ? 'bg-ember-deep' : 'bg-soot-700'}`} aria-hidden="true" />}
      <span className={`relative z-[1] grid h-8 ${wide ? 'w-[54px]' : 'w-[46px]'} shrink-0 place-items-center rounded-lg text-[13px] font-extrabold ${reached ? 'bg-ember-deep text-white' : 'bg-soot-700 text-bone-dim'}`}>{label}</span>
      <span className={`flex min-h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-3 ${open ? 'bg-[#2a1a34]' : big ? 'bg-[#1a233e]' : 'bg-soot-800'} ${done ? 'opacity-45' : ''}`}>
        <RewardLine reward={reward} size={big ? 24 : 19} className="text-sm" />
        {done ? <Check size={18} className="shrink-0 text-patina" aria-label="받음" /> : open ? <span className="shrink-0 text-[13px] font-extrabold text-gold">수령 가능</span> : <Lock size={15} className="shrink-0 text-bone-mute" aria-label="잠김" />}
      </span>
    </li>
  );
}
