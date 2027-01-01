import { gradeOf } from '@/data/equipment';
import { HeroArt } from '../ui/HeroPortrait';
import { AnvilArt } from './AnvilArt';

/**
 * 화로 뒤에 선 출격 슬롯의 주인. 1번 슬롯이면 지금 걸친 장비가 그대로 보인다.
 * tight(승급 대기 중)일 때 낮은 화면에서는 대기 정보에 자리를 내준다.
 */
export function ForgeHero({ hero, heat, onForge, tight }: { hero: string | null; heat: number; onForge: () => void; tight: boolean }) {
  return (
    <div className={`relative min-h-0 flex-1 ${tight ? '[@media(max-height:700px)]:hidden' : ''}`}>
      <button type="button" onClick={onForge} tabIndex={-1} aria-hidden="true" className="absolute inset-0 overflow-hidden">
        <span className="absolute inset-[4%] rounded-full" style={{ background: `radial-gradient(circle at 50% 62%, ${gradeOf(heat).color}4d, transparent 64%)` }} />
        {hero && (
          <span className="absolute bottom-[17%] left-[36%] aspect-square h-[82%] -translate-x-1/2">
            <HeroArt id={hero} full className="size-full" />
          </span>
        )}
        <span className="absolute inset-0"><AnvilArt heat={gradeOf(heat).color} /></span>
      </button>
    </div>
  );
}
