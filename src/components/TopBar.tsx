import { Settings, Swords } from 'lucide-react';
import { expToNext } from '@/data/stages';
import { partyOf } from '@/engine/stats';
import { play } from '@/lib/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { GameIcon, type CurrencyIcon } from './ui/GameIcon';
import { useFormat } from './ui/bits';

function Purse({ icon, value, label }: { icon: CurrencyIcon; value: number; label: string }) {
  const f = useFormat();
  return (
    <div className="flex h-7 min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-soot-950 pr-2 pl-1.5" title={label}>
      <GameIcon name={icon} size={17} />
      <span className="sr-only">{label}</span>
      <span className="truncate text-[13px] font-bold">{f(value)}</span>
    </div>
  );
}

export function TopBar() {
  const level = useGame((s) => s.userLevel);
  const exp = useGame((s) => s.userExp);
  const gold = useGame((s) => s.gold);
  const dia = useGame((s) => s.dia);
  const ticket = useGame((s) => s.ticket);
  const cp = useGame((s) => partyOf(s, 'stage').cp);
  const f = useFormat();
  const ratio = Math.min(1, exp / expToNext(level));

  return (
    <header className="pt-safe relative z-10 shrink-0 bg-soot-850 shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
      <div className="flex h-12 items-center gap-3 pr-1 pl-3">
        <div className="w-[74px] shrink-0">
          <p className="text-[13px] leading-none font-bold">
            <span className="text-bone-mute">Lv.</span> {level}
          </p>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-black/55" role="progressbar" aria-label="경험치" aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-[#6fc0ec]" style={{ width: `${ratio * 100}%` }} />
          </div>
        </div>
        <p className="flex min-w-0 flex-1 items-center justify-center gap-2 font-display text-[23px] leading-none font-extrabold text-[#ffdca8]">
          <Swords size={19} className="shrink-0 text-ember" aria-hidden="true" />
          <span className="sr-only">총 전투력</span>
          <span className="truncate">{f(cp)}</span>
        </p>
        <button
          type="button"
          aria-label="설정"
          className="grid size-11 shrink-0 place-items-center rounded-full text-bone-dim hover:bg-soot-700 hover:text-bone"
          onClick={() => {
            play('tap');
            useUi.setState({ settingsOpen: true });
          }}
        >
          <Settings size={21} />
        </button>
      </div>
      <div className="flex gap-1.5 px-3 pb-2">
        <Purse icon="gold" value={gold} label="골드" />
        <Purse icon="dia" value={dia} label="레드 다이아" />
        <Purse icon="ticket" value={ticket} label="소환권" />
      </div>
    </header>
  );
}
