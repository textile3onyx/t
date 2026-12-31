import { ChevronsRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { play } from '@/core/sound';
import { CUTSCENES } from '@/data/cutscenes';
import { getHero, RARITY } from '@/data/heroes';
import { CutsceneShow, SCENE } from '@/render/cutscene';
import { runStage } from '@/render/pixelStage';
import { useDialog } from '../ui/useDialog';

const EDGE = { textShadow: '2px 0 #0b060d, -2px 0 #0b060d, 0 2px #0b060d, 0 -2px #0b060d, 2px 2px #0b060d, -2px 2px #0b060d, 2px -2px #0b060d, -2px -2px #0b060d' };

/** 도트 글꼴은 기기 픽셀 12의 배수에서만 또렷하다. 원하는 크기에 가장 가까운 배수를 고른다. */
const crisp = (css: number) => {
  const dpr = window.devicePixelRatio || 1;
  return Math.max(12, (Math.round((css * dpr) / 12) * 12) / dpr);
};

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
    <div className="absolute inset-0 z-10 overflow-hidden bg-black font-pixel" role="img" aria-label={`${hero.rarity} ${scene.epithet} ${hero.name}. ${scene.line}`}>
      <canvas ref={canvas} className="absolute inset-0 size-full" style={{ imageRendering: 'pixelated' }} aria-hidden="true" />
      {named && (
        <div className="absolute inset-x-0 bottom-[calc(8%+env(safe-area-inset-bottom,0px))] px-5" aria-hidden="true">
          <div className="animate-banner">
            <p className="flex items-center gap-2 text-[12px]" style={EDGE}>
              <span className="px-1.5 py-0.5 text-[12px] leading-none text-soot-950" style={{ background: RARITY[hero.rarity].color, textShadow: 'none', boxShadow: '0 0 0 2px #0b060d' }}>{hero.rarity} {RARITY[hero.rarity].label}</span>
              <span className="text-[12px]" style={{ color: scene.color }}>{hero.title}</span>
            </p>
            <p className="mt-2 leading-[1.25] text-balance" style={{ ...EDGE, color: scene.color, fontSize: crisp(24) }}>{scene.epithet}</p>
            <p className="leading-[1.2] text-bone" style={{ ...EDGE, fontSize: crisp(46) }}>{hero.name}</p>
          </div>
          <div className="mt-2 border-2 bg-[#0b060dcc] px-3 py-2.5" style={{ borderColor: scene.color }}>
            <p className="leading-[1.5] break-keep text-bone" style={{ fontSize: crisp(17) }}>
              {chars.map((c, i) => <span key={i} className={i < typed ? '' : 'invisible'}>{c}</span>)}
            </p>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={onEnd}
        className="absolute top-[calc(0.75rem+env(safe-area-inset-top,0px))] right-3 z-20 flex h-11 items-center gap-0.5 bg-[#0b060dcc] pr-3 pl-4 text-[12px] text-bone shadow-[inset_0_0_0_2px_rgba(255,236,214,0.45)]"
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
