import { ChevronsUp } from 'lucide-react';
import { useMemo } from 'react';
import { BOND_MAX, BOND_SCALE, BONDS, bondState, type BondDef } from '@/data/bonds';
import { ELEMENTS } from '@/data/elements';
import { getHero, HEROES, RARITIES, RARITY, type HeroDef } from '@/data/heroes';
import { canPromote, MAX_STAR, STAR_COLORS, starColor, starCost } from '@/data/stars';
import type { ModKey, Mods } from '@/data/mods';
import { bondMods, collectionMods } from '@/engine/stats';
import { useHeroName } from '@/hooks/useHeroName';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { SaveState } from '@/store/types';
import { useUi } from '@/store/uiStore';
import { modsText, modText } from './heroBits';
import { Button } from '../ui/Button';
import { HeroPortrait } from '../ui/HeroPortrait';
import { Bar, Stars } from '../ui/bits';

const totalText = (mods: Mods) => (Object.keys(mods) as ModKey[]).filter((k) => mods[k]).map((k) => modText(k, mods[k] ?? 0)).join(' · ');
const scaled = (mods: Mods, by: number): Mods => Object.fromEntries((Object.keys(mods) as ModKey[]).map((k) => [k, (mods[k] ?? 0) * by]));

/** 가진 영웅은 출격 중인 순서, 등급, 별 순서로. 아직 없는 영웅은 등급이 높은 순서로. */
function sortHeroes(heroes: SaveState['heroes'], deck: readonly (string | null)[]): { owned: HeroDef[]; missing: HeroDef[] } {
  const seat = (id: string) => {
    const i = deck.indexOf(id);
    return i < 0 ? deck.length : i;
  };
  const rank = (h: HeroDef) => -RARITIES.indexOf(h.rarity);
  return {
    owned: HEROES.filter((h) => heroes[h.id]).sort((a, b) => seat(a.id) - seat(b.id) || rank(a) - rank(b) || (heroes[b.id]?.star ?? 0) - (heroes[a.id]?.star ?? 0)),
    missing: HEROES.filter((h) => !heroes[h.id]).sort((a, b) => rank(a) - rank(b)),
  };
}

function HeroCard({ hero, slot, onDetail }: { hero: HeroDef; slot: number; onDetail: (id: string) => void }) {
  const st = useGame((s) => s.heroes[hero.id]);
  const name = useHeroName()(hero.id);
  const cost = st ? starCost(hero.rarity, st.star) : 0;
  const maxed = (st?.star ?? 0) >= MAX_STAR;
  const ready = st !== undefined && canPromote(hero.rarity, st);
  return (
    <button
      type="button"
      onClick={() => { play('tap'); onDetail(hero.id); }}
      aria-label={`${hero.rarity} ${name}${st ? ` ${st.star}성` : ' 미보유'}${slot >= 0 ? `, ${slot + 1}번 슬롯 출격 중` : ''}${ready ? ', 승급 가능' : ''}`}
      className="relative flex flex-col items-center gap-1 oriental-card px-1.5 pt-1.5 pb-2 hover:brightness-125"
    >
      <span className="relative block w-full">
        <HeroPortrait id={hero.id} locked={!st} className="aspect-square w-full" />
        <span className="absolute top-1.5 left-1.5 text-xs leading-none font-extrabold" style={{ color: RARITY[hero.rarity].color, textShadow: '0 1px 3px #000, 0 0 2px #000' }}>{hero.rarity}</span>
        <span className="absolute top-1.5 right-1.5 size-2.5 rounded-full ring-2 ring-soot-950" style={{ background: ELEMENTS[hero.element].color }} />
        {slot >= 0 && <span className="absolute bottom-1 left-1 rounded bg-ember-deep px-1 text-[11px] leading-4 font-extrabold text-white">출격 {slot + 1}</span>}
      </span>
      <span className={`max-w-full text-center font-bold ${[...name].length > 5 ? 'text-xs leading-tight break-all' : 'truncate text-[13px]'} ${st ? '' : 'text-bone-mute'}`}>{name}</span>
      {st ? (
        <>
          <Stars star={st.star} size={10} />
          <Bar value={maxed ? 1 : st.shards / cost} color={ready ? '#2ce6d8' : RARITY[hero.rarity].color} className="h-1.5 w-full" label="승급 조각" />
          <span className={`text-xs leading-none ${ready ? 'font-bold text-patina' : 'text-bone-mute'}`}>{maxed ? (st.shards > 0 ? `잉여 ${st.shards}` : '최대') : ready ? '승급 가능' : `${st.shards}/${cost}`}</span>
        </>
      ) : (
        <span className="text-xs text-bone-mute">미보유</span>
      )}
    </button>
  );
}

export function HeroGrid({ onDetail }: { onDetail: (id: string) => void }) {
  const heroes = useGame((s) => s.heroes);
  const deck = useGame((s) => s.presets.stage.heroes);
  const totals = useMemo(() => totalText(collectionMods(heroes)), [heroes]);
  const { owned, missing } = useMemo(() => sortHeroes(heroes, deck), [heroes, deck]);
  const ready = owned.filter((h) => heroes[h.id] && canPromote(h.rarity, heroes[h.id]!)).length;
  return (
    <>
      {ready > 0 && (
        <Button
          variant="primary" className="mb-2 w-full" sfx={null}
          onClick={() => {
            const stars = useGame.getState().promoteAll();
            play('rare');
            useUi.getState().toast(`동료 ${ready}명의 별을 모두 ${stars}개 올렸습니다.`, 'good');
          }}
        >
          <ChevronsUp size={17} aria-hidden="true" />모두 승급 ({ready}명)
        </Button>
      )}
      <p className="text-[13px] leading-relaxed text-patina">{totals}</p>
      <p className="text-[13px] text-bone-mute">보유한 모든 영웅의 효과가 출격 여부와 상관없이 더해집니다.</p>
      <div className="mt-2 grid grid-cols-4 gap-2">
        {owned.map((h) => <HeroCard key={h.id} hero={h} slot={deck.indexOf(h.id)} onDetail={onDetail} />)}
      </div>
      {missing.length > 0 && (
        <>
          <h2 className="mt-4 text-sm font-bold text-bone-dim">아직 만나지 못한 영웅 {missing.length}명</h2>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {missing.map((h) => <HeroCard key={h.id} hero={h} slot={-1} onDetail={onDetail} />)}
          </div>
        </>
      )}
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

export function BondList({ onDetail }: { onDetail: (id: string) => void }) {
  const heroes = useGame((s) => s.heroes);
  const totals = useMemo(() => totalText(bondMods(heroes)), [heroes]);
  const list = useMemo(() => {
    const rows = BONDS.map((b) => ({ b, st: bondState(b, heroes) }));
    // 이미 이어진 인연을 먼저, 그다음은 다 모으기에 가까운 순서로 보여 준다.
    return rows.sort((x, y) => Number(y.st.level > 0) - Number(x.st.level > 0) || x.b.heroes.length - x.st.owned - (y.b.heroes.length - y.st.owned)).map((r) => r.b);
  }, [heroes]);
  return (
    <>
      <p className="text-[13px] leading-relaxed text-patina">{totals || '아직 이어진 인연이 없습니다'}</p>
      <p className="text-[13px] text-bone-mute">같은 인연의 영웅을 모으고 별을 올리면 파티 전체가 영구히 강해집니다.</p>
      <ul className="mt-2 space-y-2">{list.map((b) => <BondCard key={b.id} bond={b} onDetail={onDetail} />)}</ul>
    </>
  );
}
