import { ArrowRight, Clapperboard, Star } from 'lucide-react';
import { useState } from 'react';
import { BONDS } from '@/data/bonds';
import { CLASSES } from '@/data/classes';
import { CUTSCENES } from '@/data/cutscenes';
import { ELEMENTS } from '@/data/elements';
import { describeSkill, getHero, type HeroDef, ownedValue, RARITY } from '@/data/heroes';
import { addMods, MOD_LABEL, type ModKey, scaleMods } from '@/data/mods';
import {
  awakenMods, canPromote, MAX_STAR, STAR_COLORS, STAR_POWER, STARS_PER_COLOR, starColor, starCost, starEssence, starIndex, starMods, starName,
} from '@/data/stars';
import { formatPercent } from '@/lib/format';
import { play } from '@/core/sound';
import { useHeroName } from '@/hooks/useHeroName';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { CutsceneReplay } from '../summon/Cutscene';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { HeroArt } from '../ui/HeroPortrait';
import { Sheet } from '../ui/Sheet';
import { Bar, Stars } from '../ui/bits';
import { modsText, RarityTag, TypeLine } from './heroBits';

/** 지금 별의 효과와 다음 별의 효과를 나란히 보여 준다. 바뀌는 줄만 금색으로 짚는다. */
function StarEffects({ hero, star, owned }: { hero: HeroDef; star: number; owned: boolean }) {
  const maxed = star >= MAX_STAR;
  const now = starMods(hero.cls, star);
  const next = starMods(hero.cls, star + 1);
  const essence = hero.leader ? 0 : starEssence(hero.rarity, star);
  const pct = (n: number) => `+${formatPercent(n)}`;
  const rows = [
    { name: '출격 능력치', now: formatPercent(STAR_POWER[starIndex(star)] ?? 1), next: formatPercent(STAR_POWER[starIndex(star + 1)] ?? 1) },
    { name: `도감 전체 ${MOD_LABEL[hero.owned]}`, now: pct(ownedValue(hero, star)), next: pct(ownedValue(hero, star + 1)) },
    ...(Object.keys(next) as ModKey[]).filter((k) => (owned ? next[k] : now[k])).map((k) => ({ name: MOD_LABEL[k], now: now[k] ? pct(now[k]) : '없음', next: pct(next[k] ?? 0) })),
  ];
  return (
    <section className="mt-3 oriental-card p-3">
      <h3 className="flex items-baseline justify-between gap-2 text-sm font-bold">
        승급 효과
        <span className="text-xs font-semibold text-bone-mute">{maxed || !owned ? `★${star}` : `★${star} → ★${star + 1}`}</span>
      </h3>
      <dl className="mt-1.5 space-y-1 text-[13px]">
        {rows.map((r) => (
          <div key={r.name} className="flex items-center justify-between gap-2">
            <dt className="text-bone-dim">{r.name}</dt>
            <dd className="flex items-center gap-1.5 font-bold tabular-nums">
              <span className={owned ? '' : 'text-bone-mute'}>{r.now}</span>
              {owned && !maxed && r.next !== r.now && (
                <>
                  <ArrowRight size={13} className="text-bone-mute" aria-label="승급하면" />
                  <span className="text-gold">{r.next}</span>
                </>
              )}
            </dd>
          </div>
        ))}
        {owned && essence > 0 && (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-bone-dim">승급하면 받는 정수</dt>
            <dd className="flex items-center gap-1 font-bold text-gold"><GameIcon name="essence" size={15} />+{essence.toLocaleString('en-US')}</dd>
          </div>
        )}
      </dl>
      <p className="mt-1.5 text-xs text-bone-mute">도감 전체 효과는 출격하지 않아도 모든 영웅에게 적용됩니다.</p>
      <ul className="mt-2 space-y-1 border-t border-soot-700 pt-2">
        {STAR_COLORS.map((c, i) => {
          const at = i * STARS_PER_COLOR + (i === 0 ? 3 : 1);
          const mods = i === 0 ? starMods(hero.cls, at) : awakenMods(hero.cls, i);
          const gain = i === 0 && mods ? addMods(mods, scaleMods(starMods(hero.cls, at - 1), -1)) : mods;
          const on = owned && star >= at;
          return (
            <li key={c.name} className={`flex items-center gap-2 text-[13px] ${on ? '' : 'opacity-60'}`}>
              <Star size={14} strokeWidth={1.6} fill={c.color} color={c.edge} className="shrink-0" aria-hidden="true" />
              <span className="w-[92px] shrink-0 font-semibold">{starName(at)} <span className="text-xs text-bone-mute">★{at}</span></span>
              <span className={`min-w-0 flex-1 ${on ? 'text-patina' : 'text-bone-dim'}`}>{gain ? modsText(gain) : ''}</span>
              <span className="shrink-0 text-xs text-bone-mute">{on ? '적용 중' : '잠김'}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function HeroSheet({ id, onClose }: { id: string; onClose: () => void }) {
  const hero = getHero(id);
  const state = useGame((s) => s.heroes[id]);
  const promote = useGame((s) => s.promote);
  const nameOf = useHeroName();
  const [replay, setReplay] = useState(false);
  const bonds = BONDS.filter((b) => b.heroes.includes(id));
  const el = ELEMENTS[hero.element];
  const cls = CLASSES[hero.cls];
  const star = state?.star ?? 1;
  const maxed = star >= MAX_STAR;
  const cost = starCost(hero.rarity, star);
  const shards = state?.shards ?? 0;
  const ready = state !== undefined && canPromote(hero.rarity, state);
  const raise = () => {
    if (!promote(id)) return play('error');
    const color = starColor(star + 1);
    if (color === starColor(star)) return play('levelup');
    // 별 색이 바뀌는 승급은 새 패시브가 열리는 순간이라 따로 알린다.
    play('unlock');
    useUi.getState().toast(`${STAR_COLORS[color]?.name ?? ''} 각성! ${modsText(awakenMods(hero.cls, color) ?? {})}`, 'good');
  };

  return (
    <Sheet
      title={
        <span className="flex items-center gap-2">
          {nameOf(id)}
          <RarityTag rarity={hero.rarity} />
        </span>
      }
      onClose={onClose}
      footer={
        <Button
          size="lg"
          variant="primary"
          className="w-full"
          sfx={null}
          disabled={!ready}
          onClick={raise}
        >
          {!state ? '아직 만나지 못한 영웅입니다' : maxed ? '최고 등급입니다' : ready ? `★${star + 1} 승급 (조각 ${cost})` : `조각이 ${cost - shards}개 더 필요합니다`}
        </Button>
      }
    >
      <div className="flex gap-3 rounded-xl p-3" style={{ background: `radial-gradient(circle at 22% 40%, ${el.color}44, transparent 60%), linear-gradient(110deg, ${el.deep}, #0e1321 80%)` }}>
        <div className="relative size-28 shrink-0" style={{ filter: state ? undefined : 'grayscale(1) brightness(0.5)' }}>
          <HeroArt key={star} id={id} full className="absolute inset-0 size-full animate-pop" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
          <p className="text-[13px] text-bone-dim">{hero.title}</p>
          <TypeLine id={id} />
          <span className="flex items-center gap-2">
            <Stars star={state ? star : 0} size={17} />
            {state && <span className="text-[13px] font-bold" style={{ color: STAR_COLORS[starColor(star)]?.color }}>{starName(star)}</span>}
          </span>
          {state && !maxed && (
            <div>
              <Bar value={shards / cost} color={RARITY[hero.rarity].color} label="승급 조각" />
              <p className="mt-1 text-xs text-bone-dim">조각 {shards} / {cost}</p>
            </div>
          )}
        </div>
      </div>

      {state && CUTSCENES[id] && (
        <Button className="mt-2 w-full" onClick={() => setReplay(true)}>
          <Clapperboard size={17} className="text-gold" aria-hidden="true" />등장 연출 다시보기
        </Button>
      )}
      {replay && <CutsceneReplay id={id} onClose={() => setReplay(false)} />}

      <StarEffects hero={hero} star={star} owned={state !== undefined} />

      <section className="mt-2 oriental-card p-3">
        <h3 className="flex items-baseline justify-between text-sm font-bold">
          {hero.skill.name}
          <span className="text-xs font-semibold text-bone-mute">쿨타임 {hero.skill.cd}초</span>
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-bone-dim">{describeSkill(hero.skill)}</p>
      </section>
      <section className="mt-2 oriental-card p-3">
        <h3 className="text-sm font-bold">{cls.passiveName}</h3>
        <p className="mt-1 text-sm leading-relaxed text-bone-dim">{cls.passive}</p>
      </section>
      {bonds.length > 0 && <p className="mt-3 text-[13px] text-bone-dim">인연 <b className="text-bone">{bonds.map((b) => b.name).join(', ')}</b></p>}
      <p className="mt-1.5 text-[13px] leading-relaxed text-bone-mute">{hero.lore}</p>
    </Sheet>
  );
}
