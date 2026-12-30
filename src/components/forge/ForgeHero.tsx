import { Shirt } from 'lucide-react';
import { gradeOf } from '@/data/equipment';
import { openSheet } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { HeroArt } from '../ui/HeroPortrait';
import { AnvilArt } from './AnvilArt';

/** 모루 뒤에 선 출격 슬롯의 주인. 1번 슬롯이면 지금 걸친 장비가 그대로 보인다. */
export function ForgeHero({ hero, heat, onForge }: { hero: string | null; heat: number; onForge: () => void }) {
  return (
    <div className="relative min-h-0 flex-1">
      <button type="button" onClick={onForge} tabIndex={-1} aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <span className="absolute inset-[4%] rounded-full" style={{ background: `radial-gradient(circle at 50% 62%, ${gradeOf(heat).color}4d, transparent 64%)` }} />
        {hero && (
          <span className="absolute bottom-[6%] left-1/2 aspect-square h-[118%] -translate-x-[62%]">
            <HeroArt id={hero} full className="size-full" />
          </span>
        )}
        <span className="absolute right-0 bottom-0 aspect-square h-[62%] max-w-[70%]"><AnvilArt heat={gradeOf(heat).color} /></span>
      </button>
      <button
        type="button"
        aria-label="외형 도감과 형상변환"
        onClick={() => {
          play('tap');
          openSheet('skins');
        }}
        className="absolute top-0 right-0 flex h-8 min-w-8 items-center justify-center gap-1 rounded-lg bg-soot-950/80 px-2 text-xs font-bold text-bone-dim hover:text-bone"
      >
        <Shirt size={14} className="text-gold" aria-hidden="true" /><span className="[@media(max-height:760px)]:sr-only">외형</span>
      </button>
    </div>
  );
}
