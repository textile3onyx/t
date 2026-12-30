import { ChevronsRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { RARITIES, RARITY, rarityRank } from '@/data/heroes';
import { FAMILY_NAME, RELIC_MAP, relicMods } from '@/data/relics';
import { play } from '@/core/sound';
import { useGame, type RelicResult } from '@/store/gameStore';
import { modsText } from '../hero/heroBits';
import { RelicBadge } from '../relic/RelicSheet';
import { Button } from '../ui/Button';
import { useDialog } from '../ui/useDialog';

const gradeRank = (r: RelicResult) => rarityRank(RELIC_MAP.get(r.id)?.grade ?? 'R');
const SFX = { R: 'flip', SR: 'jackpotSR', SSR: 'jackpotSSR', UR: 'jackpotUR' } as const;

/** 흙더미가 벌어지며 유물이 하나씩 떠오르는 연출. 자동 스킵을 켜 두면 결과부터 보여 준다. */
export function RelicReveal({ results, onClose, onAgain, againLabel }: { results: RelicResult[]; onClose: () => void; onAgain: (() => void) | undefined; againLabel: string }) {
  const skipAlways = useGame((s) => s.settings.skipSummon);
  const [open, setOpen] = useState(skipAlways ? results.length : 0);
  const done = open >= results.length;
  const best = results.reduce((b, r) => (gradeRank(r) > gradeRank(b) ? r : b), results[0] as RelicResult);
  // 배경빛은 이미 드러난 유물만 따라가, 남은 결과를 미리 알려 주지 않는다.
  const seen = results.slice(0, open).reduce((b, r) => Math.max(b, gradeRank(r)), rarityRank('R'));
  const glow = RARITY[RARITIES[seen] ?? 'R'].color;

  useEffect(() => {
    if (skipAlways) play(SFX[RELIC_MAP.get(best.id)?.grade ?? 'R']);
    else play(gradeRank(best) >= rarityRank('SSR') ? 'charge3' : 'summon');
    // 처음 열릴 때 한 번만 울린다.
  }, []);
  useEffect(() => {
    if (done) return;
    const next = results[open];
    const rare = next ? gradeRank(next) >= rarityRank('SSR') : false;
    const timer = setTimeout(() => {
      if (next) play(SFX[RELIC_MAP.get(next.id)?.grade ?? 'R']);
      setOpen((n) => n + 1);
    }, open === 0 ? 650 : rare ? 520 : 150);
    return () => clearTimeout(timer);
  }, [open, done, results]);

  const { panel } = useDialog(() => (done ? onClose() : setOpen(results.length)), true);
  const root = document.getElementById('overlay-root');
  if (!root) return null;
  const single = results.length === 1 ? RELIC_MAP.get(best.id) : undefined;
  return createPortal(
    <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label="유물 소환 결과" className="pointer-events-auto absolute inset-0 flex animate-fade flex-col overflow-hidden bg-[#0b1112] outline-none">
      <span className="absolute inset-0" aria-hidden="true" style={{ background: `radial-gradient(circle at 50% 44%, ${glow}3d, transparent 60%)` }} />
      <div className="scroll-y relative flex min-h-0 flex-1 flex-col px-4 pt-16 pb-2">
        <ul className={`m-auto grid w-full ${results.length === 1 ? 'max-w-[240px] grid-cols-1' : 'max-w-[380px] grid-cols-4 gap-2.5 [&>*:nth-child(9)]:col-start-2'}`}>
          {results.map((r, i) => {
            const def = RELIC_MAP.get(r.id);
            if (!def) return null;
            const color = RARITY[def.grade].color;
            if (i >= open) return <li key={i} className="grid aspect-[4/5] place-items-center rounded-xl bg-[#1a2322]"><span className="size-7 rotate-45 rounded-sm bg-[#2c3a38]" style={{ animation: 'heat 1.1s ease-in-out infinite' }} /></li>;
            return (
              <li key={i} className="relative flex aspect-[4/5] animate-pop flex-col items-center justify-center gap-1 rounded-xl bg-[#1a2322] px-1 text-center" style={{ boxShadow: `inset 0 0 0 1.5px ${color}${gradeRank(r) >= 3 ? `, 0 0 16px ${color}88` : ''}` }}>
                {gradeRank(r) >= 3 && <span className="pointer-events-none absolute -inset-3 rounded-full" style={{ background: `radial-gradient(circle, ${color}, transparent 62%)`, animation: 'flare 0.8s ease-out both' }} aria-hidden="true" />}
                <RelicBadge relic={def} className={results.length === 1 ? 'size-24 [&_svg]:size-12' : 'size-11'} />
                <span className={`leading-tight font-bold ${results.length === 1 ? 'font-display text-xl' : 'text-xs'}`}>{def.name}</span>
                <span className="text-xs leading-none font-extrabold" style={{ color }}>{def.grade} <span className={r.isNew ? 'text-patina' : 'text-bone-dim'}>{r.isNew ? '신규' : r.memory > 0 ? `기억 +${r.memory}` : `Lv.${r.level}`}</span></span>
              </li>
            );
          })}
        </ul>
      </div>
      {single && done && <p className="relative px-6 pb-3 text-center text-sm text-bone-dim">{FAMILY_NAME[single.family]} · {single.desc}<span className="mt-1 block font-semibold text-patina">{modsText(relicMods(single.id, best.level))}</span></p>}
      <div className="relative flex shrink-0 gap-2 px-4 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        <Button size="lg" className="flex-1" disabled={!done} onClick={onClose}>확인</Button>
        <Button size="lg" variant="primary" className="flex-1" disabled={!done || !onAgain} onClick={onAgain}>{againLabel}</Button>
      </div>
      {!done && (
        <button type="button" onClick={() => setOpen(results.length)} className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] right-3 z-20 flex h-11 items-center gap-0.5 rounded-full bg-soot-950/80 pr-3 pl-4 text-sm font-extrabold text-bone shadow-[inset_0_0_0_1px_rgba(255,236,214,0.35)]">
          SKIP <ChevronsRight size={18} aria-hidden="true" />
        </button>
      )}
    </div>,
    root,
  );
}
