import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ELEMENTS } from '@/data/elements';
import { getHero, RARITIES, RARITY, type Rarity } from '@/data/heroes';
import { play } from '@/lib/sound';
import type { SummonResult } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { HeroArt } from '../ui/HeroPortrait';

const rank = (r: Rarity) => RARITIES.indexOf(r);

function Card({ result, open, onOpen, small }: { result: SummonResult; open: boolean; onOpen: () => void; small: boolean }) {
  const hero = getHero(result.heroId);
  const r = RARITY[hero.rarity];
  const el = ELEMENTS[hero.element];
  const high = rank(hero.rarity) >= 2;
  return (
    <button type="button" className="flip relative aspect-[2/3] w-full" data-open={open} onClick={onOpen} aria-label={open ? `${hero.rarity} ${hero.name}` : '뒤집지 않은 카드'}>
      {open && high && (
        <span className="pointer-events-none absolute -inset-3" aria-hidden="true">
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${r.color}, transparent 62%)`, animation: 'flare 0.8s ease-out both' }} />
        </span>
      )}
      <span className="flip-inner block">
        {/* 뒷면: 높은 등급은 틈새 빛으로 미리 알린다 */}
        <span
          className="flip-face grid place-items-center rounded-lg"
          style={{
            background: 'repeating-linear-gradient(45deg, #2a1f2c 0 6px, #231a25 6px 12px)',
            boxShadow: high ? `inset 0 0 0 2px ${r.color}, 0 0 14px ${r.color}aa` : 'inset 0 0 0 2px #59485a',
          }}
        >
          <svg viewBox="0 0 24 24" className="w-1/2" aria-hidden="true">
            <path d="M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-2-1-5 2-9.500Z" fill={high ? r.color : '#7d6776'} />
          </svg>
        </span>
        <span
          className="flip-face flip-front overflow-hidden rounded-lg"
          style={{ background: `radial-gradient(circle at 50% 35%, ${el.color}88, transparent 65%), linear-gradient(180deg, ${el.deep}, ${r.deep})`, boxShadow: `inset 0 0 0 2px ${r.color}${high ? `, 0 0 12px ${r.color}88` : ''}` }}
        >
          {open && <HeroArt id={result.heroId} className="absolute inset-x-[4%] top-[4%] w-[92%]" />}
          <span className="absolute inset-x-0 bottom-0 bg-black/65 py-0.5 text-center">
            <span className={`block truncate px-0.5 leading-tight font-bold ${small ? 'text-[11px]' : 'text-[13px]'}`}>{hero.name}</span>
            <span className={`block leading-tight font-semibold ${small ? 'text-[11px]' : 'text-xs'} ${result.isNew ? 'text-patina' : 'text-bone-dim'}`}>
              {result.isNew ? '신규' : result.scrolls > 0 ? `병법서 ${result.scrolls}` : `조각 +${result.shards}`}
            </span>
          </span>
          <span className="absolute top-1 left-1 rounded px-1 text-[11px] leading-4 font-extrabold" style={{ background: r.color, color: '#1a1018' }}>{hero.rarity}</span>
        </span>
      </span>
    </button>
  );
}

/** 등급 연출: 화로가 최고 등급 색으로 타오른 뒤 카드가 차례로 뒤집힌다. */
export function SummonReveal({ results, onClose, onAgain, againLabel }: { results: SummonResult[]; onClose: () => void; onAgain?: (() => void) | undefined; againLabel: string }) {
  const [phase, setPhase] = useState<'ignite' | 'cards'>('ignite');
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  const [spot, setSpot] = useState<SummonResult | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const best = useMemo(
    () => results.reduce<Rarity>((b, r) => (rank(getHero(r.heroId).rarity) > rank(b) ? getHero(r.heroId).rarity : b), 'R'),
    [results],
  );
  const color = RARITY[best].color;
  const done = opened.size >= results.length;
  const step = results.length > 10 ? 70 : 150;

  const open = useCallback((i: number) => {
    const r = results[i];
    if (!r) return;
    setOpened((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
    const rarity = getHero(r.heroId).rarity;
    play(rank(rarity) >= 2 ? 'legend' : 'flip');
    if (rank(rarity) >= 2) setSpot(r);
  }, [results]);

  useEffect(() => {
    play('summon');
    panel.current?.focus();
    const timer = setTimeout(() => setPhase('cards'), 950);
    return () => clearTimeout(timer);
  }, []);

  // 높은 등급이 나오면 잠시 멈춰 주인공처럼 보여 준다.
  useEffect(() => {
    if (phase !== 'cards' || spot) return;
    const next = results.findIndex((_, i) => !opened.has(i));
    if (next < 0) return;
    const timer = setTimeout(() => open(next), opened.size === 0 ? 350 : step);
    return () => clearTimeout(timer);
  }, [phase, opened, spot, results, open, step]);

  useEffect(() => {
    if (!spot) return;
    const timer = setTimeout(() => setSpot(null), 1250);
    return () => clearTimeout(timer);
  }, [spot]);

  const skip = useCallback(() => {
    setPhase('cards');
    setSpot(null);
    setOpened(new Set(results.keys()));
  }, [results]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (done) onClose();
      else skip();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [done, onClose, skip]);

  const root = document.getElementById('overlay-root');
  if (!root) return null;
  const hero = spot ? getHero(spot.heroId) : null;
  return createPortal(
    <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="소환 결과" className="pointer-events-auto absolute inset-0 flex animate-fade flex-col overflow-hidden bg-soot-950 outline-none">
      <div className="absolute inset-0" aria-hidden="true" style={{ background: `radial-gradient(circle at 50% 42%, ${color}${best === 'R' ? '22' : '44'}, transparent 60%)` }} />
      {phase === 'ignite' ? (
        <button type="button" onClick={skip} className="relative grid flex-1 place-items-center" aria-label="연출 건너뛰기">
          <span className="relative grid size-56 place-items-center">
            <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${color}, transparent 65%)`, animation: 'flare 0.95s ease-in both' }} />
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i} className="absolute size-2 rounded-full" style={{ background: i % 3 ? color : '#ffe9c4', left: `${18 + ((i * 37) % 64)}%`, top: '62%', animation: `rise 0.9s ease-out ${(i % 7) * 0.06}s both` }} />
            ))}
            <svg viewBox="0 0 24 24" className="relative w-28" aria-hidden="true">
              <path d="M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-2-1-5 2-9.500Z" fill={color} />
              <path d="M12 9c1 2 3 3 3 5.500a3 3 0 0 1-6 0c0-1.200.6-2 1.200-2.600.2 1 .7 1.400 1.200 1.400.4-1.200-.4-2.600.6-4.300Z" fill="#fff3d8" />
            </svg>
          </span>
        </button>
      ) : (
        <div className="scroll-y relative flex min-h-0 flex-1 flex-col px-4 pt-6 pb-2">
          <div className={`m-auto grid w-full ${results.length > 10 ? 'grid-cols-6 gap-1.5' : 'max-w-[360px] grid-cols-4 gap-2.5 [&>*:nth-child(9)]:col-start-2'}`}>
            {results.map((r, i) => <Card key={i} result={r} open={opened.has(i)} onOpen={() => open(i)} small={results.length > 10} />)}
          </div>
        </div>
      )}

      {hero && (
        <button type="button" onClick={() => setSpot(null)} className="absolute inset-0 grid place-items-center overflow-hidden bg-black/80" aria-label={`${hero.rarity} ${hero.name} 획득. 눌러서 계속`}>
          <span className="absolute size-[720px]" aria-hidden="true" style={{ background: `repeating-conic-gradient(from 0deg, ${RARITY[hero.rarity].color}44 0 9deg, transparent 9deg 24deg)`, maskImage: 'radial-gradient(circle, #000 12%, transparent 58%)', WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 58%)', animation: 'ray 14s linear infinite' }} />
          <span className="relative flex animate-pop flex-col items-center">
            <HeroArt id={hero.id} full className="size-60" />
            <span className="font-display text-4xl font-extrabold" style={{ color: RARITY[hero.rarity].color }}>{hero.rarity}</span>
            <span className="mt-1 font-display text-2xl font-bold">{hero.name}</span>
            <span className="mt-1 text-sm text-bone-dim">{hero.title}</span>
          </span>
        </button>
      )}

      <div className="relative shrink-0 px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {done && !spot ? (
          <div className="flex gap-2">
            <Button size="lg" className="flex-1" onClick={onClose}>확인</Button>
            <Button size="lg" variant="primary" className="flex-1" disabled={!onAgain} onClick={onAgain}>{againLabel}</Button>
          </div>
        ) : (
          <Button size="lg" variant="quiet" className="w-full" onClick={skip}>건너뛰기</Button>
        )}
      </div>
    </div>,
    root,
  );
}
