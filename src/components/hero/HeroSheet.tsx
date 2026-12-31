import { ArrowRight, Clapperboard } from 'lucide-react';
import { useState } from 'react';
import { BONDS } from '@/data/bonds';
import { CLASSES } from '@/data/classes';
import { CUTSCENES } from '@/data/cutscenes';
import { ELEMENTS } from '@/data/elements';
import { describeSkill, getHero, MAX_STAR, ownedValue, RARITY, STAR_COST, STAR_POWER } from '@/data/heroes';
import { formatPercent } from '@/lib/format';
import { play } from '@/core/sound';
import { useHeroName } from '@/hooks/useHeroName';
import { useGame } from '@/store/gameStore';
import { CutsceneReplay } from '../summon/Cutscene';
import { Button } from '../ui/Button';
import { HeroArt } from '../ui/HeroPortrait';
import { Sheet } from '../ui/Sheet';
import { Bar, Stars } from '../ui/bits';
import { modText, RarityTag, TypeLine } from './heroBits';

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
  const cost = STAR_COST[star - 1] ?? 0;
  const shards = state?.shards ?? 0;
  const ready = Boolean(state) && !maxed && shards >= cost;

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
          onClick={() => {
            play(promote(id) ? 'levelup' : 'error');
          }}
        >
          {!state ? '아직 만나지 못한 영웅입니다' : maxed ? '최고 등급입니다' : ready ? `★${star + 1} 승급 (조각 ${cost})` : `조각이 ${cost - shards}개 더 필요합니다`}
        </Button>
      }
    >
      <div className="flex gap-3 rounded-xl p-3" style={{ background: `radial-gradient(circle at 22% 40%, ${el.color}44, transparent 60%), linear-gradient(110deg, ${el.deep}, #1a141b 80%)` }}>
        <div className="relative size-28 shrink-0" style={{ filter: state ? undefined : 'grayscale(1) brightness(0.5)' }}>
          <HeroArt key={star} id={id} full className="absolute inset-0 size-full animate-pop" />
        </div>
        <div className="flex min-w-0 flex-1 flex-col justify-center gap-1.5">
          <p className="text-[13px] text-bone-dim">{hero.title}</p>
          <TypeLine id={id} />
          <Stars star={state ? star : 0} size={17} />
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

      <section className="mt-3 rounded-xl bg-soot-800 p-3">
        <h3 className="text-sm font-bold">보유 효과</h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm">
          <span className={state ? 'text-patina' : 'text-bone-mute'}>{modText(hero.owned, ownedValue(hero, star))}</span>
          {state && !maxed && (
            <>
              <ArrowRight size={14} className="text-bone-mute" aria-label="승급하면" />
              <span className="font-bold text-gold">+{formatPercent(ownedValue(hero, star + 1))}</span>
            </>
          )}
        </p>
        <p className="mt-1 text-[13px] text-bone-mute">
          출격하지 않아도 모든 영웅에게 적용됩니다. 승급하면 출격 능력치도 {Math.round((STAR_POWER[star - 1] ?? 1) * 100)}%
          {maxed ? '입니다.' : `에서 ${Math.round((STAR_POWER[star] ?? 1) * 100)}%로 오릅니다.`}
        </p>
      </section>

      <section className="mt-2 rounded-xl bg-soot-800 p-3">
        <h3 className="flex items-baseline justify-between text-sm font-bold">
          {hero.skill.name}
          <span className="text-xs font-semibold text-bone-mute">쿨타임 {hero.skill.cd}초</span>
        </h3>
        <p className="mt-1 text-sm leading-relaxed text-bone-dim">{describeSkill(hero.skill)}</p>
      </section>
      <section className="mt-2 rounded-xl bg-soot-800 p-3">
        <h3 className="text-sm font-bold">{cls.passiveName}</h3>
        <p className="mt-1 text-sm leading-relaxed text-bone-dim">{cls.passive}</p>
      </section>
      {bonds.length > 0 && <p className="mt-3 text-[13px] text-bone-dim">인연 <b className="text-bone">{bonds.map((b) => b.name).join(', ')}</b></p>}
      <p className="mt-1.5 text-[13px] leading-relaxed text-bone-mute">{hero.lore}</p>
    </Sheet>
  );
}
