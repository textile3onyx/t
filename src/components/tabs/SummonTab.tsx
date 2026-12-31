import { BookHeart, CircleHelp, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { getHero, HEROES } from '@/data/heroes';
import { canPromote } from '@/data/stars';
import { PICKUP_LEVEL, SUMMON_COST_DIA, SUMMON_COUNTS, SUMMON_MAX, SUMMON_THRESHOLDS, summonLevel, summonRow } from '@/data/summon';
import { ensureOpen, openSheet } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame, type SummonResult } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { PickupPanel } from '../summon/PickupPanel';
import { RateSheet } from '../summon/RateSheet';
import { notEnough, RateRow, SummonButton } from '../summon/shared';
import { SummonBonus } from '../summon/SummonBonus';
import { SkipCheck, SummonReveal } from '../summon/SummonReveal';
import { HeroArt } from '../ui/HeroPortrait';
import { Bar, RedDot, Segmented } from '../ui/bits';

const BANNER = HEROES.filter((h) => h.rarity === 'UR').slice(0, 3);

interface Shown {
  key: number;
  list: SummonResult[];
  again: (() => SummonResult[] | null) | null;
  label: string;
}

function NormalPanel({ onShow, onExtra }: { onShow: (list: SummonResult[], again: () => SummonResult[] | null, label: string) => void; onExtra: (list: SummonResult[] | null) => void }) {
  const count = useGame((s) => s.summonCount);
  const ticket = useGame((s) => s.ticket);
  const pickupOpen = useGame((s) => s.unlocked.includes('pickup'));
  const [rates, setRates] = useState(false);
  const level = summonLevel(count);
  const from = SUMMON_THRESHOLDS[level - 1] ?? 0;
  const to = SUMMON_THRESHOLDS[level];
  const pull = (n: number) => {
    const list = useGame.getState().summon(n);
    if (!list) return notEnough();
    onShow(list, () => useGame.getState().summon(n), `${n}회 연속 재소환`);
  };
  return (
    <>
      <section className="overflow-hidden rounded-2xl" style={{ background: 'radial-gradient(circle at 50% 30%, #8f2b1866, transparent 62%), linear-gradient(180deg, #141c32, #0e1323)' }}>
        <div className="relative flex h-[104px] items-end justify-center" aria-hidden="true">
          {BANNER.map((h, i) => (
            <span key={h.id} className={`relative -mx-5 ${i === 1 ? 'z-10 size-[108px]' : 'size-22 opacity-85'}`}>
              <HeroArt id={h.id} full className="absolute inset-0 size-full" />
            </span>
          ))}
          <span className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-[#0e1323] to-transparent" />
        </div>
        <div className="px-3 pb-3">
          <div className="flex items-center gap-2">
            <p className="shrink-0 font-display text-lg font-bold">소환 레벨 {level}</p>
            <Bar className="h-2 flex-1" value={to ? (count - from) / (to - from) : 1} color="#ffc940" label="소환 경험치" />
            <span className="shrink-0 text-xs text-bone-dim">{to ? `${(count - from).toLocaleString('en-US')}/${(to - from).toLocaleString('en-US')}` : level >= SUMMON_MAX ? '최대' : ''}</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <RateRow row={summonRow(level)} zero="잠김" label={`소환 레벨 ${level} 확률`} />
            <button type="button" aria-label="소환 레벨별 확률 보기" onClick={() => { play('tap'); setRates(true); }} className="grid size-11 shrink-0 place-items-center rounded-full text-bone-dim hover:bg-soot-700 hover:text-bone">
              <CircleHelp size={22} />
            </button>
          </div>
          <div className="mt-1 flex gap-2">
            {SUMMON_COUNTS.map((n) => <SummonButton key={n} count={n} tickets={ticket} icon="ticket" price={SUMMON_COST_DIA} primary={n === 30} tour={`summon-${n}`} onSummon={() => pull(n)} />)}
          </div>
          {!pickupOpen && (
            <p className="mt-2.5 flex items-center gap-1 text-[13px] text-bone-dim">
              <Lock size={12} aria-hidden="true" />소환 레벨 {PICKUP_LEVEL}에 픽업 소환이 열립니다
              <b className="ml-auto text-gold">앞으로 {Math.max(0, (SUMMON_THRESHOLDS[PICKUP_LEVEL - 1] ?? 0) - count).toLocaleString('en-US')}회</b>
            </p>
          )}
        </div>
      </section>
      <SummonBonus onResults={onExtra} />
      {rates && <RateSheet onClose={() => setRates(false)} />}
    </>
  );
}

export function SummonTab() {
  const open = useGame((s) => s.unlocked.includes('pickup'));
  const wanted = useUi((s) => s.summonView);
  const view = open ? wanted : 'normal';
  const pickup = useGame((s) => s.pickup);
  const ready = useGame((s) => Object.entries(s.heroes).some(([id, h]) => canPromote(getHero(id).rarity, h)));
  const skipSummon = useGame((s) => s.settings.skipSummon);
  const setSettings = useGame((s) => s.setSettings);
  const [shown, setShown] = useState<Shown | null>(null);

  // 결과를 보는 동안에는 튜토리얼과 해금 축하를 미룬다.
  const show = (list: SummonResult[], again: Shown['again'], label: string) => {
    useUi.setState({ revealing: true });
    setShown({ key: Date.now() + Math.random(), list, again, label });
  };
  useEffect(() => () => useUi.setState({ revealing: false }), []);

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-2.5">
        <Segmented
          label="소환 종류"
          value={view}
          onChange={(v) => {
            if (v === 'pickup' && !ensureOpen('pickup')) return;
            play('tap');
            useUi.setState({ summonView: v });
          }}
          options={[
            { value: 'pickup', label: open ? '픽업 소환' : <span className="inline-flex items-center gap-1"><Lock size={12} aria-hidden="true" />픽업 소환 Lv.{PICKUP_LEVEL}</span>, badge: open && pickup >= 10 && view !== 'pickup' },
            { value: 'normal', label: '상시 소환' },
          ]}
        />
        <div className="mt-1 flex items-center justify-between">
          <button type="button" onClick={() => { play('tap'); openSheet('codex'); }} className="relative flex min-h-9 items-center gap-1.5 rounded-lg pr-3 pl-1 text-[13px] font-bold text-bone hover:bg-soot-800">
            <BookHeart size={17} className="text-ember" aria-hidden="true" />영웅 도감·인연
            {ready && <RedDot className="top-1 right-0" />}
          </button>
          <SkipCheck on={skipSummon} onChange={(on) => setSettings({ skipSummon: on })} />
        </div>
      </div>
      <div key={view} className="scroll-y min-h-0 flex-1 animate-fade px-3 pt-1 pb-4">
        {view === 'pickup' && <PickupPanel onShow={show} />}
        {view === 'normal' && <NormalPanel onShow={show} onExtra={(list) => (list ? show(list, null, '') : play('error'))} />}
      </div>
      {shown && (
        <SummonReveal
          key={shown.key}
          results={shown.list}
          onClose={() => {
            useUi.setState({ revealing: false });
            setShown(null);
          }}
          onAgain={
            shown.again
              ? () => {
                  const list = shown.again?.();
                  if (list) show(list, shown.again, shown.label);
                  else notEnough();
                }
              : undefined
          }
          againLabel={shown.label}
        />
      )}
    </div>
  );
}
