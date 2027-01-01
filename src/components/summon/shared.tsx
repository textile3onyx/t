import { RARITIES, RARITY } from '@/data/heroes';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon, type CurrencyIcon } from '../ui/GameIcon';
import { Num } from '../ui/bits';

/** 등급별 확률 한 줄. 0%는 '잠김' 또는 '없음'으로 읽는다. */
export function RateRow({ row, zero, label }: { row: readonly number[]; zero: string; label: string }) {
  return (
    <ul className="grid flex-1 grid-cols-6 rounded-lg bg-soot-950/60 py-1.5 text-center" aria-label={label}>
      {RARITIES.map((r, i) => (
        <li key={r} className="leading-none">
          <span className="block font-display text-[13px] font-extrabold" style={{ color: row[i] ? RARITY[r].color : '#536499' }}>{r}</span>
          <span className={`mt-1 block text-xs font-bold ${row[i] ? '' : 'text-bone-mute'}`}>{row[i] ? `${row[i]}%` : zero}</span>
        </li>
      ))}
    </ul>
  );
}

/** 소환권을 먼저 쓰고 모자란 만큼 여의주를 쓰는 소환 버튼 */
export function SummonButton({
  count, tickets, icon, price, primary, slim, onSummon, tour,
}: {
  count: number;
  tickets: number;
  icon: CurrencyIcon;
  price: number;
  primary?: boolean;
  /** 버튼 셋을 나란히 둘 때 1회 버튼을 좁힌다 */
  slim?: boolean;
  onSummon: () => void;
  tour?: string;
}) {
  const dia = useGame((s) => s.dia);
  const used = Math.min(tickets, count);
  const cost = (count - used) * price;
  return (
    <Button
      size="lg"
      data-tour={tour}
      variant={primary ? 'primary' : 'secondary'}
      className={`${slim ? 'flex-[0.62]' : 'flex-1'} flex-col !gap-1 !px-1.5`}
      sfx={null}
      disabled={dia < cost}
      onClick={onSummon}
    >
      {count}회 소환
      <span className="flex items-center gap-1 text-xs font-semibold">
        {used > 0 && <><GameIcon name={icon} size={14} />{used}</>}
        {cost > 0 && <><GameIcon name="dia" size={14} /><Num value={cost} /></>}
      </span>
    </Button>
  );
}

export function notEnough(): void {
  play('error');
  useUi.getState().toast('여의주가 부족합니다.', 'bad');
}
