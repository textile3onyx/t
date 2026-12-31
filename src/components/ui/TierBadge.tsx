import { useId } from 'react';
import { cpTier } from '@/data/tiers';

const SHIELD = 'M16 3.500 27 7v9.500c0 6.500-4.500 10.500-11 13-6.500-2.500-11-6.500-11-13V7Z';

/** 전투력 휘장. 단계가 오를수록 날개·별·왕관·불꽃이 더해진다. 0은 빈 방패. */
export function TierBadge({ tier, size = 24, className = '' }: { tier: number; size?: number; className?: string }) {
  const id = useId();
  const def = cpTier(tier);
  const [light, dark] = def?.colors ?? ['#4a5988', '#1b2542'];
  const shape = def?.shape ?? -1;
  const edge = { stroke: '#0a0e19', strokeWidth: 1.6, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} className={`shrink-0 overflow-visible ${className}`} role="img" aria-label={def ? `${def.name} 휘장` : '휘장 없음'}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" stopColor="#fff6e0" />
          <stop offset="0.28" stopColor={light} />
          <stop offset="1" stopColor={dark} />
        </linearGradient>
      </defs>
      {shape >= 2 && <path d="M6 9C1 8-1 11-2 16c3-1 4 0 5 2-1 2-1 4 0 6 2-2 4-3 6-2ZM26 9c5-1 7 2 8 7-3-1-4 0-5 2 1 2 1 4 0 6-2-2-4-3-6-2Z" fill={`url(#${id})`} {...edge} />}
      {shape >= 4 && <path d="M16-5c3 4 7 5 6 10-1 3-3 4-6 4s-5-1-6-4c-1-4 3-5 3-8 1 1 2 2 2 3 1-2 0-3 1-5Z" fill="#ffb03d" {...edge} />}
      <path d={SHIELD} fill={`url(#${id})`} {...edge} />
      <path d="M16 6.800 24 9.300v7.200c0 4.700-3.200 7.700-8 9.700-4.800-2-8-5-8-9.700V9.300Z" fill={dark} opacity="0.55" />
      {shape <= 0 && <path d="M16 11v10M12 14.500h8" stroke={light} strokeWidth="2.400" strokeLinecap="round" />}
      {shape === 1 && <path d="m11 12 10 9M21 12l-10 9" stroke={light} strokeWidth="2.600" strokeLinecap="round" />}
      {shape === 2 && <path d="m16 10 2 4.200 4.500.600-3.300 3.100.800 4.500-4-2.200-4 2.200.800-4.500-3.300-3.100 4.500-.600Z" fill={light} />}
      {shape === 3 && <path d="M9.500 20.500 8.800 12l4 3 3.200-5 3.200 5 4-3-.700 8.500Z" fill={light} />}
      {shape === 4 && <path d="M16 9.500c2.500 3.500 5.500 5 5 9-.500 3-2.500 4.500-5 4.500s-4.500-1.500-5-4.500c-.300-2.500 1.500-4 2-6 .900.800 1.500 1.800 1.600 2.800 1.400-1.500 1-3.500 1.400-5.800Z" fill="#ffe0a0" />}
    </svg>
  );
}
