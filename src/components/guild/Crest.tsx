import { Anvil, BadgeCheck, Bird, Crown, Flame, Shield, Star, TowerControl, type LucideIcon } from 'lucide-react';
import type { CrestId } from '@/data/guild';

const ICONS: Record<CrestId, LucideIcon> = { shield: Shield, flame: Flame, raven: Bird, tower: TowerControl, crown: Crown, fang: BadgeCheck, anvil: Anvil, star: Star };
export const CREST_NAME: Record<CrestId, string> = { shield: '방패', flame: '불꽃', raven: '까마귀', tower: '탑', crown: '왕관', fang: '인장', anvil: '모루', star: '별' };

/** 기사단 문장: 깃발 모양 바탕 위의 문양 */
export function Crest({ crest, color, size = 48 }: { crest: CrestId; color: string; size?: number }) {
  const Icon = ICONS[crest];
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size * 1.12 }} aria-hidden="true">
      <svg viewBox="0 0 50 56" className="absolute inset-0 size-full">
        <path d="M4 3h42v34L25 53 4 37Z" fill={color} stroke="#150e14" strokeWidth="3" strokeLinejoin="round" />
        <path d="M8.500 7.500h33v27L25 47 8.500 34.500Z" fill="none" stroke="#ffe2a8" strokeOpacity="0.75" strokeWidth="1.800" strokeLinejoin="round" />
      </svg>
      <Icon className="relative -mt-[12%] text-[#ffeccb]" size={size * 0.46} strokeWidth={2.3} />
    </span>
  );
}
