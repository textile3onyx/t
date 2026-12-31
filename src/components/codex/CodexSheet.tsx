import { useMemo, useState } from 'react';
import { BOND_MAX, BOND_SCALE, BONDS, bondState, type BondDef } from '@/data/bonds';
import { ELEMENTS } from '@/data/elements';
import { COMPANIONS, getHero, HEROES, LEADER_ID, RARITIES, RARITY } from '@/data/heroes';
import { canPromote, MAX_STAR, STAR_COLORS, starColor, starCost } from '@/data/stars';
import type { ModKey, Mods } from '@/data/mods';
import { bondMods, collectionMods } from '@/engine/stats';
import { useHeroName } from '@/hooks/useHeroName';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { modsText, modText } from '../hero/heroBits';
import { HeroSheet } from '../hero/HeroSheet';
import { HeroPortrait } from '../ui/HeroPortrait';
import { Sheet } from '../ui/Sheet';
import { Bar, Segmented, Stars } from '../ui/bits';

const SORTED = [...HEROES].sort((a, b) => Number(b.id === LEADER_ID) - Number(a.id === LEADER_ID) || RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity));

const totalText = (mods: Mods) => (Object.keys(mods) as ModKey[]).filter((k) => mods[k]).map((k) => modText(k, mods[k] ?? 0)).join(' · ');
const scaled = (mods: Mods, by: number): Mods => Object.fromEntries((Object.keys(mods) as ModKey[]).map((k) => [k, (mods[k] ?? 0) * by]));

function HeroGrid({ onDetail }: { onDetail: (id: string) => void }) {
  const heroes = useGame((s) => s.heroes);
  const nameOf = useHeroName();
  const totals = useMemo(() => totalText(collectionMods(heroes)), [heroes]);
  return (
    <>
      <p className="mt-3 text-[13px] leading-relaxed text-patina">{totals}</p>
      <p className="text-[13px] text-bone-mute">보유한 모든 영웅의 효과가 출격 여부와 상관없이 더해집니다.</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {SORTED.map((h) => {
          const st = heroes[h.id];
          const cost = st ? starCost(h.rarity, st.star) : 0;
          const maxed = (st?.star ?? 0) >= MAX_STAR;
          const ready = st !== undefined && canPromote(h.rarity, st);
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => { play('tap'); onDetail(h.id); }}
              aria-label={`${h.rarity} ${nameOf(h.id)}${st ? ` ${st.star}성` : ' 미보유'}${ready ? ', 승급 가능' : ''}`}
              className="relative flex flex-col items-center gap-1 oriental-card px-1.5 pt-1.5 pb-2 hover:brightness-125"
            >
              <span className="relative block w-full">
                <HeroPortrait id={h.id} locked={!st} className="aspect-square w-full" />
                <span className="absolute top-1.5 left-1.5 text-xs leading-none font-extrabold" style={{ color: RARITY[h.rarity].color, textShadow: '0 1px 3px #000, 0 0 2px #000' }}>{h.rarity}</span>
                <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-soot-950" style={{ background: ELEMENTS[h.element].color }} />
              </span>
              <span className={`max-w-full text-center font-bold ${[...nameOf(h.id)].length > 5 ? 'text-xs leading-tight break-all' : 'truncate text-[13px]'} ${st ? '' : 'text-bone-mute'}`}>{nameOf(h.id)}</span>
              {st ? (
                <>
                  <Stars star={st.star} size={10} />
                  <Bar value={maxed ? 1 : st.shards / cost} color={ready ? '#2ce6d8' : RARITY[h.rarity].color} className="h-1.5 w-full" label="승급 조각" />
                  <span className={`text-xs leading-none ${ready ? 'font-bold text-patina' : 'text-bone-mute'}`}>{maxed ? (st.shards > 0 ? `잉여 ${st.shards}` : '최대') : ready ? '승급 가능' : `${st.shards}/${cost}`}</span>
                </>
              ) : (
                <span className="text-xs text-bone-mute">미보유</span>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}

function BondCard({ bond, onDetail }: { bond: BondDef; onDetail: (id: string) => void }) {
  const heroes = useGame((s) => s.heroes);
  const st = bondState(bond, heroes);
  const n = bond.heroes.length;
  const on = st.level > 0;
  const now = scaled(bond.mods, BOND_SCALE[st.level - 1] ?? 0);
  const next = scaled(bond.mods, BOND_SCALE[st.level] ?? 0);
  return (
    <li className={`rounded-xl p-3 ${on ? 'bg-[linear-gradient(110deg,#3d2618,#151d34_70%)]' : 'bg-soot-800'}`}>
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-display text-base font-bold">{bond.name}</h3>
        <span className={`shrink-0 text-[13px] font-extrabold ${on ? 'text-gold' : 'text-bone-mute'}`}>{on ? `Lv.${st.level}${st.level >= BOND_MAX ? ' 최대' : ''}` : `${st.owned}/${n}인`}</span>
      </div>
      <p className="text-[13px] text-bone-mute">{bond.desc}</p>
      <ul className="mt-2 flex gap-1.5">
        {bond.heroes.map((id) => {
          const h = heroes[id];
          return (
            <li key={id} className="w-[58px] min-w-0">
              <button type="button" onClick={() => { play('tap'); onDetail(id); }} className="flex w-full flex-col items-center gap-0.5" aria-label={`${getHero(id).name} ${h ? `${h.star}성` : '미보유'}`}>
                <HeroPortrait id={id} locked={!h} className="size-[46px]" />
                <span className={`max-w-full truncate text-xs font-semibold ${h ? '' : 'text-bone-mute'}`}>{getHero(id).name}</span>
                <span className={`text-xs leading-none font-bold ${h ? '' : 'text-bone-mute'}`} style={h ? { color: STAR_COLORS[starColor(h.star)]?.color } : undefined}>{h ? `★${h.star}` : '없음'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {st.next > 0 && (
        <div className="mt-2">
          <Bar value={on ? st.stars / st.next : st.owned / n} color={on ? '#ffc940' : '#8fa2b8'} className="h-1.5" label="다음 인연 레벨까지" />
          <p className="mt-1 text-xs text-bone-dim">{on ? `별 합계 ★${st.stars} / ★${st.next}이면 Lv.${st.level + 1}` : `${n}인을 모두 모으면 Lv.1`}</p>
        </div>
      )}
      <p className="mt-1.5 text-[13px] leading-snug">
        {on && <b className="text-patina">{modsText(now)}</b>}
        {st.next > 0 && <span className="text-bone-mute">{on && ' → '}{modsText(next)}</span>}
      </p>
    </li>
  );
}

function BondList({ onDetail }: { onDetail: (id: string) => void }) {
  const heroes = useGame((s) => s.heroes);
  const totals = useMemo(() => totalText(bondMods(heroes)), [heroes]);
  const list = useMemo(() => {
    const rows = BONDS.map((b) => ({ b, st: bondState(b, heroes) }));
    // 이미 이어진 인연을 먼저, 그다음은 다 모으기에 가까운 순서로 보여 준다.
    return rows.sort((x, y) => Number(y.st.level > 0) - Number(x.st.level > 0) || x.b.heroes.length - x.st.owned - (y.b.heroes.length - y.st.owned)).map((r) => r.b);
  }, [heroes]);
  return (
    <>
      <p className="mt-3 text-[13px] leading-relaxed text-patina">{totals || '아직 이어진 인연이 없습니다'}</p>
      <p className="text-[13px] text-bone-mute">같은 인연의 영웅을 모으고 별을 올리면 파티 전체가 영구히 강해집니다.</p>
      <ul className="mt-2 space-y-2">{list.map((b) => <BondCard key={b.id} bond={b} onDetail={onDetail} />)}</ul>
    </>
  );
}

/** 영웅 도감과 인연 */
export function CodexSheet() {
  const heroes = useGame((s) => s.heroes);
  const [view, setView] = useState<'heroes' | 'bonds'>('heroes');
  const [detail, setDetail] = useState<string | null>(null);
  const owned = COMPANIONS.filter((h) => heroes[h.id]).length;
  const bonds = BONDS.filter((b) => bondState(b, heroes).level > 0).length;
  return (
    <>
      <Sheet title="영웅 도감" onClose={() => useUi.setState({ sheet: null })}>
        <div className="sticky top-0 z-10 bg-soot-850 pb-1">
          <Segmented
            label="도감 보기"
            value={view}
            onChange={(v) => { play('tap'); setView(v); }}
            options={[{ value: 'heroes', label: `영웅 ${owned}/${COMPANIONS.length}` }, { value: 'bonds', label: `인연 ${bonds}/${BONDS.length}` }]}
          />
        </div>
        {view === 'heroes' ? <HeroGrid onDetail={setDetail} /> : <BondList onDetail={setDetail} />}
      </Sheet>
      {detail && <HeroSheet id={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
