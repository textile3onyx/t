import { useId } from 'react';
import { ELEMENTS } from '@/data/elements';
import { getHero, LEADER_ID } from '@/data/heroes';
import { FRAME_MAP, FRAMES, type FrameDef } from '@/data/profile';
import { useGame } from '@/store/gameStore';
import { HeroArt } from '../ui/HeroPortrait';

const CORNERS = [[7, 7], [57, 7], [7, 57], [57, 57]] as const;

function Ornament({ frame }: { frame: FrameDef }) {
  const [light, dark] = frame.colors;
  const edge = { stroke: '#150e14', strokeWidth: 1.4, strokeLinejoin: 'round' as const };
  switch (frame.ornament) {
    case 'none':
      return null;
    case 'studs':
      return <>{CORNERS.map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="4.6" fill={light} {...edge} />)}</>;
    case 'horns':
      return <path d="M10 8C6 4 6-2 9-6c1 5 5 8 11 9ZM54 8c4-4 4-10 1-14-1 5-5 8-11 9Z" fill={light} {...edge} />;
    case 'stars':
      return <>{CORNERS.map(([x, y]) => <path key={`${x}${y}`} d={`M${x} ${y - 8}l2.200 5.800 5.800 2.200-5.800 2.200L${x} ${y + 8}l-2.200-5.800-5.800-2.200 5.800-2.200Z`} fill="#fff3cf" {...edge} />)}</>;
    case 'laurel':
      return (
        <g fill={light} {...edge}>
          {[0, 1, 2].map((i) => (
            <g key={i}>
              <path d={`M${3 - i} ${56 - i * 11}c-6-2-8-6-7-11 5 1 8 5 7 11Z`} />
              <path d={`M${61 + i} ${56 - i * 11}c6-2 8-6 7-11-5 1-8 5-7 11Z`} />
            </g>
          ))}
        </g>
      );
    case 'flame':
      return (
        <g {...edge}>
          <path d="M32-9c4 5 9 7 8 14-1 4-4 6-8 6s-7-2-8-6c-1-4 3-6 4-9 1 2 2 3 3 3 1-3-1-5 1-8Z" fill={dark} />
          <path d="M32-1c2 3 4 4 3.500 7-.500 2-1.500 3-3.500 3s-3-1-3.500-3c-.500-2 1.500-3 2-4 .500 1 1 1 1.500 1 .300-1-.500-2 0-4Z" fill={light} stroke="none" />
          <circle cx="5" cy="58" r="4" fill={light} />
          <circle cx="59" cy="58" r="4" fill={light} />
        </g>
      );
  }
}

/** 테두리를 두른 내 캐릭터 초상. frame을 주지 않으면 지금 장착한 테두리를 쓴다. */
export function Avatar({ frame, className = 'size-11', full = false }: { frame?: string; className?: string; full?: boolean }) {
  const worn = useGame((s) => s.profile.frame);
  const def = FRAME_MAP.get(frame ?? worn) ?? (FRAMES[0] as FrameDef);
  const el = ELEMENTS[getHero(LEADER_ID).element];
  const id = useId();
  return (
    <span className={`relative block shrink-0 ${className}`} aria-hidden="true">
      <span className="absolute inset-[4%] overflow-hidden rounded-[22%]" style={{ background: `radial-gradient(circle at 50% 28%, ${el.color}66, transparent 62%), linear-gradient(180deg, ${el.deep}, #150f17)` }}>
        <HeroArt id={LEADER_ID} full={full} className="absolute inset-0 size-full" />
      </span>
      <svg viewBox="0 0 64 64" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={def.colors[0]} />
            <stop offset="0.55" stopColor={def.colors[1]} />
            <stop offset="1" stopColor={def.colors[0]} />
          </linearGradient>
        </defs>
        <rect x="2.500" y="2.500" width="59" height="59" rx="13" fill="none" stroke="#150e14" strokeWidth="6.500" />
        <rect x="2.500" y="2.500" width="59" height="59" rx="13" fill="none" stroke={`url(#${id})`} strokeWidth="4" />
        <Ornament frame={def} />
      </svg>
    </span>
  );
}
