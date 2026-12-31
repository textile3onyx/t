import { Shirt } from 'lucide-react';
import { gradeOf } from '@/data/equipment';
import { openSheet } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { HeroArt } from '../ui/HeroPortrait';
import { AnvilArt } from './AnvilArt';

/** 외형 도감을 연다. 낮은 화면에서는 아이콘만 남긴다. */
export function SkinButton({ className = '' }: { className?: string }) {
  return (
    <button
      type="button"
      aria-label="외형 도감과 형상변환"
      onClick={() => {
        play('tap');
        openSheet('skins');
      }}
      className={`items-center justify-center gap-1 text-xs font-bold text-bone-dim hover:text-bone ${className}`}
    >
      <Shirt size={14} className="text-gold" aria-hidden="true" /><span className="[@media(max-height:760px)]:sr-only">외형</span>
    </button>
  );
}

/**
 * 모루 뒤에 선 출격 슬롯의 주인. 1번 슬롯이면 지금 걸친 장비가 그대로 보인다.
 * tight(승급 대기 중)일 때 낮은 화면에서는 대기 정보에 자리를 내준다.
 */
export function ForgeHero({ hero, heat, onForge, tight }: { hero: string | null; heat: number; onForge: () => void; tight: boolean }) {
  return (
    <div className={`relative min-h-0 flex-1 ${tight ? '[@media(max-height:700px)]:hidden' : ''}`}>
      <button type="button" onClick={onForge} tabIndex={-1} aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <span className="absolute inset-[4%] rounded-full" style={{ background: `radial-gradient(circle at 50% 62%, ${gradeOf(heat).color}4d, transparent 64%)` }} />
        {hero && (
          <span className="absolute bottom-[4%] left-1/2 aspect-square h-[106%] -translate-x-[60%]">
            <HeroArt id={hero} full className="size-full" />
          </span>
        )}
        <span className="absolute right-0 bottom-0 aspect-square h-[62%] max-w-[70%]"><AnvilArt heat={gradeOf(heat).color} /></span>
      </button>
      <SkinButton className="absolute top-0 right-0 flex h-8 min-w-8 rounded-lg bg-soot-950/80 px-2" />
    </div>
  );
}
