import { ChevronsRight } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ELEMENTS } from '@/data/elements';
import { CUTSCENES } from '@/data/cutscenes';
import { getHero, RARITIES, RARITY, rarityRank, type Rarity } from '@/data/heroes';
import { play, type Sfx } from '@/core/sound';
import { runStage } from '@/render/pixelStage';
import { planCharge, SummonCircle } from '@/render/summonCircle';
import { useGame, type SummonResult } from '@/store/gameStore';
import { BragButton } from '../ui/BragButton';
import { Button } from '../ui/Button';
import { HeroArt } from '../ui/HeroPortrait';
import { useDialog } from '../ui/useDialog';
import { CutsceneScreen } from './Cutscene';

const SR = rarityRank('SR');
const SSR = rarityRank('SSR');
const rankOfResult = (r: SummonResult) => rarityRank(getHero(r.heroId).rarity);
/** 멈춰 세워 크게 보여 줄 카드: SSR 이상은 항상, SR은 처음 만났을 때 */
const isHighlight = (r: SummonResult) => rankOfResult(r) >= SSR || (rankOfResult(r) >= SR && r.isNew);
/** 등급을 소환진의 다섯 빛 단계로 바꾼다. N·UC는 흰빛에서 끝난다. */
const chargeTier = (rank: number) => Math.max(0, rank - 1);

const CHARGE: readonly Sfx[] = ['charge1', 'charge2', 'charge3', 'charge4'];
const winSound = (rank: number): Sfx => (rank > SSR ? 'jackpotUR' : rank === SSR ? 'jackpotSSR' : rank === SR ? 'jackpotSR' : 'rare');

/** 소환진 차징 장면 */
function Charge({ best, onDone }: { best: number; onDone: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (!ref.current) return;
    const circle = new SummonCircle(planCharge(chargeTier(best)), window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    play('summon');
    let rises = 0;
    return runStage(ref.current, 3, (ctx, w, h, dt) => {
      const event = circle.frame(ctx, w, h, dt);
      // 빛이 승격할 때마다 차징음이 한 단계씩 높아진다.
      if (event === 'rise') play(CHARGE[Math.min(rises++, CHARGE.length - 1)] ?? 'charge1');
      else if (event === 'burst') play(winSound(best));
      else if (event === 'done') {
        done.current();
        return false;
      }
      return circle.offset;
    });
  }, [best]);
  return <canvas ref={ref} className="absolute inset-0 size-full" style={{ imageRendering: 'pixelated' }} aria-hidden="true" />;
}

function Card({ result, open, onOpen, small, order }: { result: SummonResult; open: boolean; onOpen: () => void; small: boolean; order: number }) {
  const hero = getHero(result.heroId);
  const r = RARITY[hero.rarity];
  const el = ELEMENTS[hero.element];
  const rank = rarityRank(hero.rarity);
  // 뒷면의 빛은 등급이 높을수록 넓고 빠르게 숨 쉰다.
  const aura = rank === 0 ? 0 : 5 + rank * 4;
  return (
    <button
      type="button"
      className="flip relative aspect-[2/3] w-full animate-pop"
      style={{ animationDelay: `${order * 22}ms`, animationFillMode: 'backwards' }}
      data-open={open}
      onClick={onOpen}
      disabled={open}
      aria-label={open ? `${hero.rarity} ${hero.name}` : '뒤집지 않은 카드'}
    >
      {!open && rank >= 1 && (
        <span
          className="pointer-events-none absolute inset-0 rounded-lg"
          style={{ boxShadow: `0 0 ${aura}px ${Math.round(aura / 4)}px ${r.color}`, animation: rank >= SR ? `aura ${1.7 - rank * 0.2}s ease-in-out infinite` : undefined, opacity: rank >= SR ? 1 : 0.6 }}
          aria-hidden="true"
        />
      )}
      {open && rank >= SR && (
        <span className="pointer-events-none absolute -inset-3" aria-hidden="true">
          <span className="absolute inset-0 rounded-full" style={{ background: `radial-gradient(circle, ${r.color}, transparent 62%)`, animation: 'flare 0.8s ease-out both' }} />
        </span>
      )}
      <span className="flip-inner block">
        <span
          className="flip-face grid place-items-center rounded-lg"
          style={{ background: 'repeating-linear-gradient(45deg, #2a1f2c 0 6px, #231a25 6px 12px)', boxShadow: `inset 0 0 0 2px ${rank >= 1 ? r.color : '#6b5a66'}` }}
        >
          <svg viewBox="0 0 24 24" className="w-1/2" aria-hidden="true">
            <path d="M12 2c2 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.500 2-4.500 0 2 1 3 2 3 1-2-1-5 2-9.500Z" fill={rank >= 1 ? r.color : '#8f8088'} />
          </svg>
        </span>
        <span
          className="flip-face flip-front overflow-hidden rounded-lg"
          style={{ background: `radial-gradient(circle at 50% 35%, ${el.color}88, transparent 65%), linear-gradient(180deg, ${el.deep}, ${r.deep})`, boxShadow: `inset 0 0 0 2px ${r.color}${rank >= SR ? `, 0 0 12px ${r.color}88` : ''}` }}
        >
          {open && <HeroArt id={result.heroId} className="absolute inset-x-[4%] top-[4%] aspect-square w-[92%]" />}
          <span className="absolute inset-x-0 bottom-0 bg-black/70 py-0.5 text-center">
            <span className={`block truncate px-0.5 leading-tight font-bold ${small ? 'text-[11px]' : 'text-[13px]'}`}>{hero.name}</span>
            <span className={`block leading-tight font-semibold ${small ? 'text-[11px]' : 'text-xs'} ${result.sure ? 'text-gold' : result.isNew ? 'text-patina' : 'text-bone-dim'}`}>
              {result.sure ? '확정' : result.isNew ? '신규' : `조각 +${result.shards}`}
            </span>
          </span>
          <span className="absolute top-1 left-1 rounded px-1 text-[11px] leading-4 font-extrabold" style={{ background: r.color, color: '#1a1018' }}>{hero.rarity}</span>
        </span>
      </span>
    </button>
  );
}

/** 높은 등급이 나왔을 때 화면을 가로지르는 섬광과 이름 배너 */
function Spotlight({ result, onClose }: { result: SummonResult; onClose: () => void }) {
  const hero = getHero(result.heroId);
  const r = RARITY[hero.rarity];
  return (
    <button type="button" onClick={onClose} className="absolute inset-0 z-10 grid place-items-center overflow-hidden bg-black/85" aria-label={`${r.label} 등급 ${hero.name} 획득. 눌러서 계속`}>
      <span className="absolute size-[760px]" aria-hidden="true" style={{ background: `repeating-conic-gradient(from 0deg, ${r.color}55 0 9deg, transparent 9deg 24deg)`, maskImage: 'radial-gradient(circle, #000 12%, transparent 58%)', WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 58%)', animation: 'ray 14s linear infinite' }} />
      <span className="relative flex w-full flex-col items-center">
        <HeroArt id={hero.id} full className="size-64 animate-pop" />
        <span className="relative -mt-5 w-full animate-banner py-3 text-center" style={{ background: `linear-gradient(90deg, transparent, ${r.deep} 22%, ${r.deep} 78%, transparent)`, boxShadow: `inset 0 2px 0 ${r.color}, inset 0 -2px 0 ${r.color}` }}>
          <span className="block font-display text-base font-extrabold" style={{ color: r.color }}>{hero.rarity} {r.label}{result.isNew ? ' · 첫 만남' : ''}</span>
          <span className="block font-display text-[34px] leading-tight font-extrabold">{hero.name}</span>
          <span className="block text-[13px] text-bone-dim">{hero.title}</span>
        </span>
      </span>
      <span className="pointer-events-none absolute inset-0" aria-hidden="true" style={{ background: `radial-gradient(circle, #fffbe9, ${r.color})`, animation: 'blast 0.55s ease-out both' }} />
    </button>
  );
}

/** 전체 화면 소환 연출: 소환진 차징 → 처음 만난 고등급의 등장 장면 → 뒷면 카드 → 뒤집기 → 결과 */
export function SummonReveal({ results, onClose, onAgain, againLabel }: { results: SummonResult[]; onClose: () => void; onAgain?: (() => void) | undefined; againLabel: string }) {
  const skipAlways = useGame((s) => s.settings.skipSummon);
  const setSettings = useGame((s) => s.setSettings);
  // 처음 만난 고등급은 자동 스킵을 켜도 한 번은 등장 장면을 보여 준다. 설정에서 끌 수 있다.
  const scenesOn = useGame((s) => s.settings.cutscene);
  const [scenes, setScenes] = useState<readonly string[]>(() => (scenesOn ? results.filter((r) => r.isNew && CUTSCENES[r.heroId]).map((r) => r.heroId) : []));
  const [staged] = useState(() => new Set(scenes));
  const [phase, setPhase] = useState<'charge' | 'cards'>(skipAlways ? 'cards' : 'charge');
  const scene = phase === 'cards' ? scenes[0] : undefined;
  const [opened, setOpened] = useState<ReadonlySet<number>>(() => new Set(skipAlways ? results.keys() : []));
  const [auto, setAuto] = useState(false);
  const [spot, setSpot] = useState<SummonResult | null>(null);
  const best = useMemo(() => results.reduce((b, r) => Math.max(b, rankOfResult(r)), 0), [results]);
  const color = RARITY[RARITIES[best] ?? 'N'].color;
  const done = opened.size >= results.length;
  const many = results.length > 10;

  const open = useCallback((i: number) => {
    const r = results[i];
    if (!r) return;
    setOpened((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
    play(rankOfResult(r) >= SR ? winSound(rankOfResult(r)) : 'flip');
    if (isHighlight(r) && !staged.has(r.heroId)) setSpot(r);
  }, [results, staged]);

  // 한 번에 뒤집기: 차례로 넘기다가 높은 등급에서 잠시 멈춘다.
  useEffect(() => {
    if (!auto || spot || phase !== 'cards') return;
    const next = results.findIndex((_, i) => !opened.has(i));
    if (next < 0) return;
    const timer = setTimeout(() => open(next), many ? 45 : 80);
    return () => clearTimeout(timer);
  }, [auto, spot, phase, opened, results, open, many]);

  useEffect(() => {
    if (!spot) return;
    const timer = setTimeout(() => setSpot(null), 1700);
    return () => clearTimeout(timer);
  }, [spot]);

  const skip = useCallback(() => {
    // 장면 도중에는 그 장면만 넘긴다.
    if (scene) {
      setScenes((list) => list.slice(1));
      return;
    }
    setPhase('cards');
    setSpot(null);
    setOpened(new Set(results.keys()));
  }, [results, scene]);

  useEffect(() => {
    if (skipAlways && staged.size === 0) play(winSound(best));
    // 처음 열릴 때 한 번만 울린다.
  }, []);

  const { panel } = useDialog(done && !spot && !scene ? onClose : skip, true);
  const root = document.getElementById('overlay-root');
  if (!root) return null;
  const top = getHero(results.find((r) => rankOfResult(r) === best)?.heroId ?? '');
  const bragLine = `${top.rarity} ${top.name} 나왔습니다!!`;
  const counts = RARITIES.map((r) => [r, results.filter((x) => getHero(x.heroId).rarity === r).length] as [Rarity, number]).filter(([, n]) => n > 0).reverse();
  const cols = results.length === 1 ? 'max-w-[190px] grid-cols-1' : many ? 'grid-cols-6 gap-1.5' : 'max-w-[360px] grid-cols-4 gap-3 [&>*:nth-child(9)]:col-start-2';
  return createPortal(
    <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="소환 결과" className="pointer-events-auto absolute inset-0 flex animate-fade flex-col overflow-hidden bg-soot-950 outline-none">
      {scene ? <CutsceneScreen key={scene} id={scene} onEnd={skip} /> : phase === 'charge' ? (
        <>
          <Charge best={best} onDone={() => setPhase('cards')} />
          <p className="pointer-events-none absolute inset-x-0 bottom-[16%] text-center font-display text-lg font-bold text-bone/85">불씨가 응답하고 있습니다</p>
        </>
      ) : (
        <>
          <div className="absolute inset-0" aria-hidden="true" style={{ background: `radial-gradient(circle at 50% 42%, ${color}${best >= SR ? '4d' : '22'}, transparent 62%)` }} />
          <div className="scroll-y relative flex min-h-0 flex-1 flex-col px-4 pt-16 pb-2">
            <div className={`m-auto grid w-full ${cols}`}>
              {results.map((r, i) => <Card key={i} order={skipAlways ? 0 : i} result={r} open={opened.has(i)} onOpen={() => open(i)} small={many} />)}
            </div>
          </div>
          <div className="relative shrink-0 px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
            {done ? (
              <>
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="flex flex-wrap gap-x-2.5 text-sm font-extrabold">{counts.map(([r, n]) => <span key={r} style={{ color: RARITY[r].color }}>{r} {n}</span>)}</p>
                  <SkipCheck on={skipAlways} onChange={(skipSummon) => setSettings({ skipSummon })} />
                </div>
                {best >= SR && <BragButton line={bragLine} className="mb-2 w-full" />}
                <div className="flex gap-2">
                  <Button size="lg" className="flex-1" onClick={onClose}>확인</Button>
                  {againLabel && <Button size="lg" variant="primary" className="flex-1" disabled={!onAgain} onClick={onAgain}>{againLabel}</Button>}
                </div>
              </>
            ) : (
              <Button size="lg" variant="primary" className="w-full" disabled={auto} onClick={() => setAuto(true)}>한 번에 뒤집기</Button>
            )}
          </div>
        </>
      )}
      {spot && <Spotlight key={spot.heroId + String(opened.size)} result={spot} onClose={() => setSpot(null)} />}
      {!scene && (!done || spot) && (
        <button type="button" onClick={skip} className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] right-3 z-20 flex h-11 items-center gap-0.5 rounded-full bg-soot-950/80 pr-3 pl-4 text-sm font-extrabold text-bone shadow-[inset_0_0_0_1px_rgba(255,236,214,0.35)]">
          SKIP <ChevronsRight size={18} aria-hidden="true" />
        </button>
      )}
    </div>,
    root,
  );
}

export function SkipCheck({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="flex min-h-9 shrink-0 cursor-pointer items-center gap-2 text-[13px] font-semibold text-bone-dim">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="size-[18px] accent-ember-deep" />
      연출 자동 스킵
    </label>
  );
}
