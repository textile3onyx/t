import { CircleHelp } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { ELEMENTS } from '@/data/elements';
import { HEROES, MAX_STAR, RARITIES, RARITY, STAR_COST } from '@/data/heroes';
import { SUMMON_COST_DIA, SUMMON_COUNTS, SUMMON_MAX, SUMMON_THRESHOLDS, summonLevel, summonRow } from '@/data/summon';
import { collectionMods } from '@/engine/stats';
import { play } from '@/lib/sound';
import { useGame, type SummonResult } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { modText } from '../hero/heroBits';
import { HeroSheet } from '../hero/HeroSheet';
import { RateSheet } from '../summon/RateSheet';
import { SummonBonus } from '../summon/SummonBonus';
import { SkipCheck, SummonReveal } from '../summon/SummonReveal';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { HeroArt, HeroPortrait } from '../ui/HeroPortrait';
import { Bar, Num, Stars } from '../ui/bits';
import type { ModKey } from '@/data/mods';

const BANNER = [...HEROES].filter((h) => h.rarity === 'UR').slice(0, 3);
const SORTED = [...HEROES].sort((a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));

function SummonCost({ count }: { count: number }) {
  const ticket = useGame((s) => s.ticket);
  const tickets = Math.min(ticket, count);
  const dia = (count - tickets) * SUMMON_COST_DIA;
  return (
    <span className="flex items-center gap-1.5 text-xs font-semibold">
      {tickets > 0 && <><GameIcon name="ticket" size={14} />{tickets}</>}
      {dia > 0 && <><GameIcon name="dia" size={14} /><Num value={dia} /></>}
    </span>
  );
}

export function SummonTab() {
  const count = useGame((s) => s.summonCount);
  const heroes = useGame((s) => s.heroes);
  const dia = useGame((s) => s.dia);
  const ticket = useGame((s) => s.ticket);
  const [results, setResults] = useState<{ key: number; count: number; list: SummonResult[] } | null>(null);
  const [rates, setRates] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const skipSummon = useGame((s) => s.settings.skipSummon);
  const setSettings = useGame((s) => s.setSettings);
  const level = summonLevel(count);
  const from = SUMMON_THRESHOLDS[level - 1] ?? 0;
  const to = SUMMON_THRESHOLDS[level];
  const row = summonRow(level);
  const owned = Object.keys(heroes).length;
  const totals = useMemo(() => collectionMods(heroes), [heroes]);

  const affordable = (n: number) => ticket * SUMMON_COST_DIA + dia >= Math.max(0, n) * SUMMON_COST_DIA;
  const summon = (n: number) => {
    const list = useGame.getState().summon(n);
    if (!list) {
      play('error');
      useUi.getState().toast('레드 다이아가 부족합니다.', 'bad');
      return;
    }
    show(list, n);
  };
  // 결과를 보는 동안에는 튜토리얼과 해금 축하를 미룬다.
  const show = (list: SummonResult[] | null, n: number) => {
    if (!list) return void play('error');
    useUi.setState({ revealing: true });
    setResults({ key: Date.now() + Math.random(), count: n, list });
  };
  useEffect(() => () => useUi.setState({ revealing: false }), []);

  return (
    <div className="scroll-y h-full px-3 pt-2.5 pb-4">
      <section className="overflow-hidden rounded-2xl" style={{ background: 'radial-gradient(circle at 50% 30%, #8f2b1866, transparent 62%), linear-gradient(180deg, #2c1a22, #1b141d)' }}>
        <div className="relative flex h-24 items-end justify-center" aria-hidden="true">
          {BANNER.map((h, i) => (
            <span key={h.id} className={`relative -mx-5 ${i === 1 ? 'z-10 size-28' : 'size-22 opacity-85'}`}>
              <HeroArt id={h.id} full className="absolute inset-0 size-full" />
            </span>
          ))}
          <span className="absolute inset-x-0 bottom-0 h-10 bg-linear-to-t from-[#1b141d] to-transparent" />
        </div>
        <div className="px-3 pb-3">
          <div className="flex items-center gap-2">
            <p className="shrink-0 font-display text-lg font-bold">소환 레벨 {level}</p>
            <Bar className="h-2 flex-1" value={to ? (count - from) / (to - from) : 1} color="#f0b849" label="소환 경험치" />
            <span className="shrink-0 text-xs text-bone-dim">{to ? `${(count - from).toLocaleString('en-US')}/${(to - from).toLocaleString('en-US')}` : level >= SUMMON_MAX ? '최대' : ''}</span>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <ul className="grid flex-1 grid-cols-6 rounded-lg bg-soot-950/60 py-1.5 text-center" aria-label={`소환 레벨 ${level} 확률`}>
              {RARITIES.map((r, i) => (
                <li key={r} className="leading-none">
                  <span className="block font-display text-[13px] font-extrabold" style={{ color: row[i] ? RARITY[r].color : '#7d6f7c' }}>{r}</span>
                  <span className={`mt-1 block text-xs font-bold ${row[i] ? '' : 'text-bone-mute'}`}>{row[i] ? `${row[i]}%` : '잠김'}</span>
                </li>
              ))}
            </ul>
            <button type="button" aria-label="소환 레벨별 확률 보기" onClick={() => { play('tap'); setRates(true); }} className="grid size-11 shrink-0 place-items-center rounded-full text-bone-dim hover:bg-soot-700 hover:text-bone">
              <CircleHelp size={22} />
            </button>
          </div>
          <div className="mt-1 flex gap-2">
            {SUMMON_COUNTS.map((n) => (
              <Button key={n} data-tour={`summon-${n}`} size="lg" variant={n === 30 ? 'primary' : 'secondary'} className="flex-1 flex-col !gap-1" sfx={null} disabled={!affordable(n)} onClick={() => summon(n)}>
                {n}회 소환
                <SummonCost count={n} />
              </Button>
            ))}
          </div>
          <div className="mt-1 flex justify-end"><SkipCheck on={skipSummon} onChange={(on) => setSettings({ skipSummon: on })} /></div>
        </div>
      </section>
      <SummonBonus onResults={(list) => show(list, 0)} />

      <section className="mt-4">
        <h2 className="flex items-baseline justify-between">
          <span className="font-display text-lg font-bold">영웅 도감</span>
          <span className="text-[13px] text-bone-dim">{owned} / {HEROES.length}</span>
        </h2>
        <p className="mt-1 text-[13px] leading-relaxed text-patina">
          {(Object.keys(totals) as ModKey[]).map((k) => modText(k, totals[k] ?? 0)).join(' · ')}
        </p>
        <p className="text-[13px] text-bone-mute">보유한 모든 영웅의 효과가 출격 여부와 상관없이 더해집니다.</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {SORTED.map((h) => {
            const st = heroes[h.id];
            const cost = st ? (STAR_COST[st.star - 1] ?? 0) : 0;
            const maxed = (st?.star ?? 0) >= MAX_STAR;
            const ready = st !== undefined && !maxed && st.shards >= cost;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => { play('tap'); setDetail(h.id); }}
                aria-label={`${h.rarity} ${h.name}${st ? ` ${st.star}성` : ' 미보유'}${ready ? ', 승급 가능' : ''}`}
                className="relative flex flex-col items-center gap-1 rounded-xl bg-soot-850 px-1.5 pt-1.5 pb-2 hover:bg-soot-800"
              >
                <span className="relative block w-full">
                  <HeroPortrait id={h.id} locked={!st} className="aspect-square w-full" />
                  <span className="absolute top-1.5 left-1.5 text-xs leading-none font-extrabold" style={{ color: RARITY[h.rarity].color, textShadow: '0 1px 3px #000, 0 0 2px #000' }}>{h.rarity}</span>
                  <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-soot-950" style={{ background: ELEMENTS[h.element].color }} />
                </span>
                <span className={`max-w-full truncate text-[13px] font-bold ${st ? '' : 'text-bone-mute'}`}>{h.name}</span>
                {st ? (
                  <>
                    <Stars star={st.star} size={10} />
                    <Bar value={maxed ? 1 : st.shards / cost} color={ready ? '#7fdcae' : RARITY[h.rarity].color} className="h-1.5 w-full" label="승급 조각" />
                    <span className={`text-xs leading-none ${ready ? 'font-bold text-patina' : 'text-bone-mute'}`}>{maxed ? '최대' : ready ? '승급 가능' : `${st.shards}/${cost}`}</span>
                  </>
                ) : (
                  <span className="text-xs text-bone-mute">미보유</span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {rates && <RateSheet onClose={() => setRates(false)} />}
      {detail && <HeroSheet id={detail} onClose={() => setDetail(null)} />}
      {results && (
        <SummonReveal
          key={results.key}
          results={results.list}
          onClose={() => {
            useUi.setState({ revealing: false });
            setResults(null);
          }}
          onAgain={results.count > 0 && affordable(results.count) ? () => summon(results.count) : undefined}
          againLabel={results.count > 0 ? `${results.count}회 연속 재소환` : ''}
        />
      )}
    </div>
  );
}
