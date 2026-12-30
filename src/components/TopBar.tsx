import { Settings } from 'lucide-react';
import { rankOf } from '@/data/ranks';
import { expToNext } from '@/data/stages';
import { trialReady } from '@/engine/progress';
import { partyOf } from '@/engine/stats';
import { openSheet } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { Avatar } from './profile/Avatar';
import { TierBadge } from './ui/TierBadge';
import { GameIcon, type CurrencyIcon } from './ui/GameIcon';
import { RedDot, useFormat } from './ui/bits';

function Purse({ icon, value, label }: { icon: CurrencyIcon; value: number; label: string }) {
  const f = useFormat();
  return (
    <div data-purse={icon} className="flex h-6 min-w-0 flex-1 items-center gap-1.5 rounded-lg bg-soot-950 pr-2 pl-1.5" title={label}>
      <GameIcon name={icon} size={17} />
      <span className="sr-only">{label}</span>
      <span className="truncate text-[13px] font-bold">{f(value)}</span>
    </div>
  );
}

export function TopBar() {
  const name = useGame((s) => s.profile.name);
  const level = useGame((s) => s.userLevel);
  const exp = useGame((s) => s.userExp);
  const gold = useGame((s) => s.gold);
  const dia = useGame((s) => s.dia);
  const ticket = useGame((s) => s.ticket);
  const cp = useGame((s) => partyOf(s, 'stage').cp);
  const rank = useGame((s) => s.rank);
  const tier = useGame((s) => Math.max(0, s.cpTier));
  const trial = useGame(trialReady);
  const f = useFormat();
  const ratio = Math.min(1, exp / expToNext(level));

  return (
    <header className="relative z-10 shrink-0 bg-soot-850 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] shadow-[0_2px_10px_rgba(0,0,0,0.45)]">
      <div className="flex h-12 items-center gap-1 pr-1 pl-2">
        <button
          type="button"
          data-tour="profile"
          onClick={() => {
            play('tap');
            openSheet('profile');
          }}
          aria-label={`레벨 ${level} ${name}, 계급 ${rankOf(rank).name}, 총 전투력 ${f(cp)}. 내 캐릭터 보기`}
          className="flex h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl pr-2 pl-1 text-left hover:bg-soot-800"
        >
          <span className="relative">
            <Avatar className="size-[42px]" />
            {trial && <RedDot className="-top-1 -right-1" />}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-1 text-[13px] leading-[18px] font-bold whitespace-nowrap">
              <span className="shrink-0"><span className="text-bone-mute">Lv.</span>{level}</span>
              <span className="shrink-0">{name}</span>
              <span className="min-w-0 truncate text-xs" style={{ color: rankOf(rank).aura ?? '#c4b6ab' }}>· {rankOf(rank).name}</span>
            </span>
            <span className="mt-0.5 flex h-[22px] items-center gap-1.5">
              <TierBadge tier={tier} size={21} />
              <span className="shrink-0 font-display text-[21px] leading-[22px] font-extrabold text-[#ffdca8]">{f(cp)}</span>
              <span className="ml-1.5 block h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-black/55" role="progressbar" aria-label="경험치" aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
                <span className="block h-full rounded-full bg-[#6fc0ec]" style={{ width: `${ratio * 100}%` }} />
              </span>
            </span>
          </span>
        </button>
        <button
          type="button"
          aria-label="설정"
          className="grid size-11 shrink-0 place-items-center rounded-full text-bone-dim hover:bg-soot-700 hover:text-bone"
          onClick={() => {
            play('tap');
            openSheet('settings');
          }}
        >
          <Settings size={21} />
        </button>
      </div>
      <div className="flex gap-1.5 px-3 pt-1 pb-1.5">
        <Purse icon="gold" value={gold} label="골드" />
        <Purse icon="dia" value={dia} label="레드 다이아" />
        <Purse icon="ticket" value={ticket} label="소환권" />
      </div>
    </header>
  );
}
