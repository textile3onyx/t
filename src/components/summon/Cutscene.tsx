import { ChevronsRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { play } from '@/core/sound';
import { CUTSCENES } from '@/data/cutscenes';
import { getHero, RARITY, type Rarity } from '@/data/heroes';
import { mix } from '@/lib/color';
import { CutsceneShow, SCENE } from '@/render/cutscene';
import { runStage } from '@/render/pixelStage';
import { useDialog } from '../ui/useDialog';

/** 등급 인장의 인주색 */
const SEAL: Partial<Record<Rarity, string>> = { UR: '#b3122e', SSR: '#b8751a' };

/** 두루마리 위아래의 나무 축 */
function Roller() {
  return (
    <span className="relative z-[1] -mx-2 block h-3 rounded-[3px] bg-linear-to-b from-[#8a5a34] via-[#5c3a21] to-[#2e1c10] shadow-[0_2px_5px_rgba(0,0,0,0.6)]">
      <span className="absolute inset-y-[-2px] left-0 w-2.5 rounded-[2px] bg-linear-to-b from-[#ffe08a] to-[#a67914]" />
      <span className="absolute inset-y-[-2px] right-0 w-2.5 rounded-[2px] bg-linear-to-b from-[#ffe08a] to-[#a67914]" />
    </span>
  );
}

/** 고등급 영웅의 등장 장면. hold면 끝난 뒤에도 마지막 화면에 머문다(다시보기). */
export function CutsceneScreen({ id, onEnd, hold = false }: { id: string; onEnd: () => void; hold?: boolean }) {
  const scene = CUTSCENES[id];
  const hero = getHero(id);
  const canvas = useRef<HTMLCanvasElement>(null);
  const end = useRef(onEnd);
  const [stage, setStage] = useState<'dark' | 'title' | 'line' | 'done'>('dark');
  const [typed, setTyped] = useState(0);
  useEffect(() => {
    end.current = onEnd;
  });

  useEffect(() => {
    if (!canvas.current || !scene) return;
    const show = new CutsceneShow(id, scene, matchMedia('(prefers-reduced-motion: reduce)').matches);
    const chars = [...scene.line].length;
    let shown = 0;
    return runStage(canvas.current, 4, (ctx, w, h, dt) => {
      const event = show.frame(ctx, w, h, dt);
      if (event === 'slash') play('entrance');
      else if (event === 'strike') play(RARITY[hero.rarity] === RARITY.UR ? 'unveilUR' : 'unveil');
      if (show.t >= SCENE.title && show.t - dt < SCENE.title) setStage('title');
      if (show.t >= SCENE.line) {
        const n = Math.min(chars, Math.floor((show.t - SCENE.line) / 0.042) + 1);
        if (n !== shown) {
          if (shown === 0) setStage('line');
          shown = n;
          setTyped(n);
          if (n % 3 === 1) play('type');
        }
      }
      if (event === 'end') {
        setStage('done');
        if (!hold) {
          end.current();
          return false;
        }
      }
      return show.offset;
    });
  }, [id, scene, hero.rarity, hold]);

  if (!scene) return null;
  const chars = [...scene.line];
  const named = stage !== 'dark';
  return (
    <div className="absolute inset-0 z-10 overflow-hidden bg-[#04060f]" role="img" aria-label={`${hero.rarity} ${scene.epithet} ${hero.name}. ${scene.line}`}>
      <canvas ref={canvas} className="pixel-canvas absolute inset-0 size-full" aria-hidden="true" />
      {named && (
        <div className="absolute inset-x-0 bottom-[calc(7%+env(safe-area-inset-bottom,0px))] px-7" aria-hidden="true">
          <div className="mx-auto max-w-[370px] animate-scroll-open">
            <Roller />
            <div className="relative bg-linear-to-b from-[#e2d0a4] via-[#f4e9cb] to-[#dcc897] px-5 pt-4 pb-4.5 text-[#22180f] shadow-[inset_12px_0_18px_-12px_rgba(92,58,33,0.65),inset_-12px_0_18px_-12px_rgba(92,58,33,0.65)]">
              <div className="flex items-center gap-3.5">
                <span className="grid size-[58px] shrink-0 -rotate-3 place-items-center rounded-[5px] text-center font-display leading-none font-extrabold text-[#fff6e2]" style={{ background: SEAL[hero.rarity] ?? '#a81c2c', boxShadow: 'inset 0 0 0 2px #fff6e2aa, inset 0 0 0 4px #00000022' }}>
                  <span><span className="block text-[21px]">{hero.rarity}</span><span className="mt-1 block text-[12px]">{RARITY[hero.rarity].label}</span></span>
                </span>
                <div className="min-w-0">
                  <p className="font-display text-[15px] leading-snug font-bold text-balance" style={{ color: mix(scene.color, '#22180f', 0.62) }}>{scene.epithet}</p>
                  <p className="font-display text-[36px] leading-[1.15] font-black tracking-[-0.01em]">{hero.name}</p>
                </div>
              </div>
              <p className="mt-3 min-h-[3.1em] border-t border-[#8a6a3c]/50 pt-2.5 font-display text-[16.5px] leading-[1.55] font-semibold break-keep">
                {chars.map((c, i) => <span key={i} className={i < typed ? '' : 'invisible'}>{c}</span>)}
              </p>
            </div>
            <Roller />
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={onEnd}
        className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] right-3 z-20 flex h-11 items-center gap-0.5 bg-[#07090fcc] pr-3 pl-4 rounded-lg text-[13px] font-bold text-bone shadow-[inset_0_0_0_1px_#d4a24c]"
      >
        {hold && stage === 'done' ? '닫기' : <>SKIP <ChevronsRight size={18} aria-hidden="true" /></>}
      </button>
    </div>
  );
}

/** 도감에서 여는 다시보기. 다른 창 위를 덮는다. */
export function CutsceneReplay({ id, onClose }: { id: string; onClose: () => void }) {
  const { panel } = useDialog(onClose, true);
  const root = document.getElementById('overlay-root');
  return root ? createPortal(
    <div ref={panel} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${getHero(id).name} 등장 연출`} className="pointer-events-auto absolute inset-0 z-[35] outline-none">
      <CutsceneScreen id={id} onEnd={onClose} hold />
    </div>,
    root,
  ) : null;
}
