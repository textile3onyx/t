import { useForgeFx } from '@/hooks/useAutoForge';

const SPARKS = [-46, -30, -14, 6, 22, 40];

/** 망치질 횟수(strikes)를 key로 써서 두드릴 때마다 애니메이션을 처음부터 재생한다. */
export function AnvilArt({ heat }: { heat: string }) {
  const strikes = useForgeFx((s) => s.strikes);
  return (
    <div className="relative mx-auto aspect-square max-h-full w-full max-w-[168px]" aria-hidden="true">
      <div className="absolute inset-[6%] rounded-full" style={{ background: `radial-gradient(circle, ${heat}66, transparent 66%)`, animation: 'heat 2.6s ease-in-out infinite' }} />
      <svg viewBox="0 0 160 160" className="absolute inset-0 size-full overflow-visible">
        <defs>
          <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#a9a3b0" />
            <stop offset="0.35" stopColor="#6a6272" />
            <stop offset="1" stopColor="#2f2933" />
          </linearGradient>
          <linearGradient id="hot" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#ff7a35" />
            <stop offset="0.5" stopColor="#ffe2a0" />
            <stop offset="1" stopColor="#ff7a35" />
          </linearGradient>
        </defs>
        <ellipse cx="80" cy="146" rx="52" ry="8" fill="#000" opacity="0.5" />
        <g key={`a${strikes}`} style={{ transformOrigin: '80px 140px', animation: strikes ? 'struck 0.36s ease-out' : undefined }}>
          <path d="M44 142h72l-9-19c-5-3-8-7-8-13h-38c0 6-3 10-8 13Z" fill="#241d27" stroke="#120c13" strokeWidth="2.500" strokeLinejoin="round" />
          <path d="M16 78c17 0 25 3 32 3h80v19c-14 0-20 3-24 11H60c-3-12-26-15-44-33Z" fill="url(#steel)" stroke="#120c13" strokeWidth="2.500" strokeLinejoin="round" />
          <path d="M50 82h76" stroke="#d9d3df" strokeWidth="2" opacity="0.7" />
          <rect x="66" y="74" width="42" height="7" rx="2" fill="url(#hot)" stroke="#5a1c08" strokeWidth="1.500" />
        </g>
        <g key={`h${strikes}`} style={{ transformOrigin: '146px 66px', transform: 'rotate(-8deg)', animation: strikes ? 'hammer 0.36s cubic-bezier(0.4,0,0.3,1)' : undefined }}>
          <path d="m143 70-46-20 3-7 47 20Z" fill="#8a5a34" stroke="#120c13" strokeWidth="2" strokeLinejoin="round" />
          <path d="m84 28 22 9-10 27-22-9Z" fill="url(#steel)" stroke="#120c13" strokeWidth="2.500" strokeLinejoin="round" />
        </g>
        {strikes > 0 &&
          SPARKS.map((x, i) => (
            <circle
              key={`${strikes}-${x}`}
              cx={86 + x * 0.4}
              cy={72}
              r={i % 2 ? 2.4 : 1.7}
              fill={i % 2 ? '#ffd27a' : '#ff8a3d'}
              opacity="0"
              style={{ animation: `spark 0.5s ease-out 0.2s`, ['--dx' as string]: `${x}px`, ['--dy' as string]: `${-34 - (i % 3) * 12}px` }}
            />
          ))}
      </svg>
    </div>
  );
}
