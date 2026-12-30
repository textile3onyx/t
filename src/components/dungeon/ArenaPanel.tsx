import { Check, Gift, RefreshCw, Swords, Trophy } from 'lucide-react';
import { useMemo } from 'react';
import { ARENA_TRIES, tierIndex, tierOf, TIERS, winPoints, losePoints } from '@/data/arena';
import { TITLE_MAP } from '@/data/profile';
import { ARENA_COIN } from '@/data/shop';
import { arenaUnits, type ArenaFoe } from '@/engine/encounterBuilder';
import { arenaFoes, launchArena } from '@/engine/launch';
import { partyOf } from '@/engine/stats';
import { useBusy } from '@/hooks/useBusy';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Avatar } from '../profile/Avatar';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { HeroPortrait } from '../ui/HeroPortrait';
import { Bar, Num } from '../ui/bits';

function TierCrest({ index, size = 64 }: { index: number; size?: number }) {
  const tier = TIERS[index] ?? TIERS[0]!;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" className="shrink-0">
      <path d="M32 3 57 13v20c0 14-10 23-25 28C17 56 7 47 7 33V13Z" fill={tier.deep} stroke={tier.color} strokeWidth="3" strokeLinejoin="round" />
      <path d="M32 11 50 18v15c0 10-7 16-18 20Z" fill={tier.color} opacity="0.28" />
      {Array.from({ length: Math.min(3, (index % 3) + 1) }, (_, i) => {
        const n = (index % 3) + 1;
        const x = 32 + (i - (n - 1) / 2) * 12;
        return <path key={i} d={`M${x} 24l3.600 8L${x} 40l-3.600-8Z`} fill={tier.color} />;
      })}
      {index >= 3 && <path d="M20 14l4 5 8-8 8 8 4-5v9H20Z" fill={tier.color} stroke={tier.deep} strokeWidth="1.500" />}
    </svg>
  );
}

/** 상대 진형을 그대로 보여 주는 작은 3x3. 상대는 오른쪽에 서므로 전열이 왼쪽이다. */
function MiniFormation({ foe }: { foe: ArenaFoe }) {
  return (
    <div className="grid shrink-0 grid-cols-3 gap-0.5" aria-label={`${foe.name} 진형: ${foe.heroes.map((h) => h.hero.name).join(', ')}`} role="img">
      {Array.from({ length: 9 }, (_, i) => {
        const cell = Math.floor(i / 3) * 3 + (2 - (i % 3));
        const unit = foe.heroes.find((h) => h.cell === cell);
        return unit ? <HeroPortrait key={i} id={unit.hero.id} className="size-8 !rounded-md" /> : <span key={i} className="size-8 rounded-md bg-soot-950" />;
      })}
    </div>
  );
}

function FoeRow({ foe, beaten, myCp }: { foe: ArenaFoe; beaten: boolean; myCp: number }) {
  const busy = useBusy();
  const tries = useGame((s) => s.arena.tries);
  const score = useGame((s) => s.arena.score);
  const cp = useMemo(() => arenaUnits(foe).cp, [foe]);
  const tier = tierOf(foe.score);
  return (
    <li className={`flex items-center gap-3 rounded-xl bg-soot-850 p-2.5 ${beaten ? 'opacity-55' : ''}`}>
      <MiniFormation foe={foe} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold">{foe.name}</p>
        <p className="mt-0.5 text-[13px] font-semibold" style={{ color: tier.color }}>{tier.name} {foe.score}</p>
        <p className={`mt-0.5 text-[13px] ${cp > myCp ? 'text-blood' : 'text-patina'}`}>CP <Num value={cp} /></p>
        <p className="mt-0.5 text-xs text-bone-mute">승 +{winPoints(score, foe.score)} / 패 -{losePoints(score, foe.score)}</p>
      </div>
      <Button variant="primary" className="w-[76px] shrink-0" disabled={beaten || busy || tries < 1} onClick={() => launchArena(foe)}>
        {beaten ? <><Check size={16} aria-hidden="true" />승리</> : <><Swords size={16} aria-hidden="true" />결투</>}
      </Button>
    </li>
  );
}

export function ArenaPanel() {
  const arena = useGame((s) => s.arena);
  const myCp = useGame((s) => partyOf(s, 'arena').cp);
  const profile = useGame((s) => s.profile);
  const title = TITLE_MAP.get(profile.title);
  const { refreshArena, claimDaily, claimTier } = useGame.getState();
  const toast = useUi((s) => s.toast);
  const busy = useBusy();
  const index = tierIndex(arena.score);
  const tier = tierOf(arena.score);
  const next = TIERS[index + 1];
  const foes = useMemo(() => arenaFoes({ seed: arena.seed, listScore: arena.listScore }), [arena.seed, arena.listScore]);
  const claimable = index > arena.tierClaimed;
  const first = TIERS[arena.tierClaimed + 1];

  return (
    <div>
      <section className="rounded-2xl p-3" style={{ background: `linear-gradient(115deg, ${tier.deep}, #1f1920 78%)` }}>
        <div className="mb-2.5 flex items-center gap-2.5">
          <Avatar className="size-10" />
          <p className="min-w-0 flex-1 leading-tight">
            <span className="block truncate text-[15px] font-bold">{profile.name}</span>
            <span className="block truncate font-display text-xs font-bold" style={{ color: title?.color }}>{title?.name}</span>
          </p>
          <p className="shrink-0 text-right text-[13px] leading-tight text-bone-dim">결투장덱 CP<b className="block text-[15px] text-[#ffdca8]"><Num value={myCp} /></b></p>
        </div>
        <div className="flex items-center gap-3">
          <TierCrest index={index} />
          <div className="min-w-0 flex-1">
            <p className="flex items-baseline gap-2">
              <span className="font-display text-xl font-extrabold" style={{ color: tier.color }}>{tier.name}</span>
              <span className="text-base font-bold">{arena.score}점</span>
            </p>
            <Bar className="mt-1.5 h-2" value={next ? (arena.score - tier.min) / (next.min - tier.min) : 1} color={tier.color} label="다음 등급까지" />
            <p className="mt-1 text-[13px] text-bone-dim">
              {next ? `${next.name}까지 ${next.min - arena.score}점` : '최고 등급입니다'} · {arena.wins}승 {arena.losses}패
            </p>
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <Button
            size="md"
            variant={arena.dailyClaimed ? 'secondary' : 'primary'}
            className="flex-1 flex-col !gap-0.5 py-1.5"
            disabled={arena.dailyClaimed}
            sfx={null}
            onClick={() => {
              if (claimDaily()) { play('coin'); toast('오늘의 등급 보상을 받았습니다.', 'good'); }
            }}
          >
            <span className="flex items-center gap-1"><Gift size={15} aria-hidden="true" />{arena.dailyClaimed ? '오늘 수령 완료' : '일일 보상'}</span>
            <span className="flex items-center gap-1 text-xs"><GameIcon name="dia" size={13} />{tier.daily.dia}<GameIcon name="ticket" size={13} />{tier.daily.ticket}<GameIcon name="duel" size={13} />{ARENA_COIN.daily + index * ARENA_COIN.perTier}</span>
          </Button>
          <Button
            size="md"
            variant={claimable ? 'primary' : 'secondary'}
            className="flex-1 flex-col !gap-0.5 py-1.5"
            disabled={!claimable}
            sfx={null}
            onClick={() => {
              if (claimTier()) { play('win'); toast(`${first?.name ?? ''} 달성 보상을 받았습니다.`, 'good'); }
            }}
          >
            <span className="flex items-center gap-1"><Trophy size={15} aria-hidden="true" />{first ? `${first.name} 달성` : '모두 달성'}</span>
            {first && <span className="flex items-center gap-1 text-xs"><GameIcon name="dia" size={13} />{first.first.dia}<GameIcon name="ticket" size={13} />{first.first.ticket}<GameIcon name="memory" size={13} />{first.first.memory}</span>}
          </Button>
        </div>
      </section>

      <div className="mt-3 flex items-center justify-between">
        <p className="text-[13px] text-bone-dim">남은 도전 <b className={arena.tries > 0 ? 'text-bone' : 'text-blood'}>{arena.tries}/{ARENA_TRIES}</b></p>
        <Button size="sm" disabled={busy} onClick={refreshArena}><RefreshCw size={14} aria-hidden="true" />상대 바꾸기</Button>
      </div>
      <ul className="mt-2 space-y-1.5">
        {foes.map((foe) => <FoeRow key={foe.index} foe={foe} beaten={arena.beaten.includes(foe.index)} myCp={myCp} />)}
      </ul>
      {arena.tries < 1 && <p className="mt-2 text-[13px] text-bone-mute">도전 횟수는 매일 자정에 {ARENA_TRIES}회로 채워집니다.</p>}
    </div>
  );
}
