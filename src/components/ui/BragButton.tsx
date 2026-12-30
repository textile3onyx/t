import { Megaphone } from 'lucide-react';
import { BRAG_DIA } from '@/data/social';
import { bragNow } from '@/hooks/useWorldChat';
import { localDayKey } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useState } from 'react';
import { Button, type ButtonProps } from './Button';
import { GameIcon } from './GameIcon';

/** 결과 창에서 월드 채팅에 자랑한다. 하루 첫 자랑에만 레드 다이아를 준다. */
export function BragButton({ line, className = '', size = 'lg' }: { line: string; className?: string; size?: ButtonProps['size'] }) {
  const paid = useGame((s) => s.bragDay === localDayKey());
  const [done, setDone] = useState(false);
  return (
    <Button
      size={size}
      disabled={done}
      className={`!gap-1.5 !px-2 ${className}`}
      onClick={() => {
        setDone(true);
        bragNow(line);
      }}
    >
      <Megaphone size={16} className="text-gold" aria-hidden="true" />
      <span className="whitespace-nowrap">{done ? '자랑 완료' : '채팅 자랑하기'}</span>
      {!paid && !done && <span className="flex items-center gap-0.5 text-xs text-gold"><GameIcon name="dia" size={13} />{BRAG_DIA}</span>}
    </Button>
  );
}
