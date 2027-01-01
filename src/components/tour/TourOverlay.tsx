import { useCallback, useEffect, useRef, useState } from 'react';
import { LEADER_ID } from '@/data/heroes';
import { TUTORIALS, type TourUntil, type Tutorial } from '@/data/tutorials';
import { guideDone } from '@/engine/progress';
import { scrollWithin } from '@/lib/scroll';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { SaveState } from '@/store/types';
import { useUi } from '@/store/uiStore';
import { HeroPortrait } from '../ui/HeroPortrait';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** 아직 보지 않았고 지금 시작할 수 있는 첫 안내 */
function nextTutorial(s: SaveState): Tutorial | null {
  if (s.notice || s.celebrate.length > 0) return null;
  for (const t of TUTORIALS) {
    if (s.tutorials.includes(t.id)) continue;
    if (t.after ? s.unlocked.includes(t.after) : t.id === 'intro' || s.guide.index > 0 || guideDone(s)) return t;
  }
  return null;
}

function satisfied(until: TourUntil): boolean {
  const s = useGame.getState();
  const ui = useUi.getState();
  switch (until.type) {
    case 'tap':
      return false;
    case 'tab':
      return ui.tab === until.tab;
    case 'heroView':
      return ui.heroView === until.view;
    case 'guide':
      return s.guide.index >= until.index;
    case 'growth':
      return s.growth.atk >= until.level;
    case 'boxOpened':
      return s.boxesOpened > 0;
    case 'pendingDone':
      return s.pending === null;
    case 'summoned':
      return s.summonCount > 0;
    case 'revealClosed':
      return !ui.revealing;
    case 'party':
      return s.presets.stage.heroes.filter(Boolean).length >= until.count;
    case 'free':
      return (s.counters.free ?? 0) > 0;
    case 'sheet':
      return ui.sheet === until.sheet;
  }
}

export function TourOverlay() {
  const tutorial = useGame(nextTutorial);
  const named = useGame((s) => s.profile.name !== '');
  const paused = useUi((s) => s.powerSave || s.offline !== null || s.result !== null);
  const on = tutorial !== null && named && !paused;
  return on ? <Tour key={tutorial.id} tutorial={tutorial} /> : null;
}

const PAD = 5;
const same = (a: Box | null, b: Box | null) => a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.w === b.w && a.h === b.h);

/** 강조할 곳만 남기고 화면을 덮는다. 구멍 안의 버튼은 실제로 눌린다. */
function Tour({ tutorial }: { tutorial: Tutorial }) {
  const [index, setIndex] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [hidden, setHidden] = useState(true);
  const frame = useRef<HTMLDivElement>(null);
  const finish = useGame((s) => s.finishTutorial);
  const step = tutorial.steps[index];
  const last = index >= tutorial.steps.length - 1;
  // 다른 창이 끼어들지 않게 안내 중임을 알린다. 다음 대상을 찾는 짧은 틈은 안내 중으로 친다.
  useEffect(() => {
    if (!hidden) return useUi.setState({ touring: true });
    const timer = setTimeout(() => useUi.setState({ touring: false }), 1500);
    return () => clearTimeout(timer);
  }, [hidden]);
  useEffect(() => () => useUi.setState({ touring: false }), []);

  const advance = useCallback(() => {
    if (last) finish(tutorial.id);
    else {
      setHidden(true);
      setIndex((i) => i + 1);
    }
  }, [last, finish, tutorial.id]);

  useEffect(() => {
    if (!step) return;
    let scrolled = false;
    const look = () => {
      if (satisfied(step.until)) {
        advance();
        return;
      }
      const found = step.target ? document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`) : null;
      // 영웅 탭이 전투 화면을 접어 둔 동안에는 그 안의 버튼을 짚지 않고 기다린다.
      const target = found && found.offsetWidth > 0 ? found : null;
      const dialog = document.querySelector('#overlay-root [role="dialog"]');
      const covered = dialog !== null && !(target && dialog.contains(target));
      if (!step.text || covered || (step.target && !target) || !frame.current) {
        setHidden(true);
        return;
      }
      if (target && !scrolled) {
        scrolled = true;
        scrollWithin(target);
      }
      const base = frame.current.getBoundingClientRect();
      const r = target?.getBoundingClientRect();
      // 화면 폭을 꽉 채운 요소도 테두리가 잘리지 않게 틀 안쪽으로 맞춘다.
      const left = r ? Math.max(4, r.left - base.left - PAD) : 0;
      const right = r ? Math.min(base.width - 4, r.right - base.left + PAD) : 0;
      const next = r ? { x: left, y: r.top - base.top - PAD, w: right - left, h: r.height + PAD * 2 } : null;
      setBox((old) => (same(old, next) ? old : next));
      setHidden(false);
    };
    look();
    const timer = setInterval(look, 120);
    return () => clearInterval(timer);
  }, [step, advance]);

  if (!step) return null;
  const tap = step.until.type === 'tap';
  const height = frame.current?.clientHeight ?? 800;
  // 말풍선은 구멍의 위아래 중 넓은 쪽에 놓는다.
  const below = box ? box.y + box.h / 2 < height / 2 : false;
  const place = !box ? { top: '38%' } : below ? { top: box.y + box.h + 16 } : { bottom: height - box.y + 16 };
  const shade = 'absolute bg-black/72';
  return (
    <div ref={frame} className="pointer-events-none absolute inset-0 z-40 overflow-hidden">
      {!hidden && (
        <div className="absolute inset-0 animate-fade">
          {box ? (
            <>
              <div className={`${shade} pointer-events-auto inset-x-0 top-0`} style={{ height: Math.max(0, box.y) }} />
              <div className={`${shade} pointer-events-auto inset-x-0 bottom-0`} style={{ top: box.y + box.h }} />
              <div className={`${shade} pointer-events-auto left-0`} style={{ top: box.y, height: box.h, width: Math.max(0, box.x) }} />
              <div className={`${shade} pointer-events-auto right-0`} style={{ top: box.y, height: box.h, left: box.x + box.w }} />
              <div className="absolute animate-spot rounded-xl" style={{ left: box.x, top: box.y, width: box.w, height: box.h }} />
            </>
          ) : (
            <div className={`${shade} pointer-events-auto inset-0`} />
          )}
          {tap && <button type="button" autoFocus aria-label="다음 안내" className="pointer-events-auto absolute inset-0 outline-none" onClick={() => { play('tap'); advance(); }} />}
          <div className="absolute inset-x-4 flex items-start gap-2.5" style={place} role="status">
            <HeroPortrait id={LEADER_ID} className="size-14" />
            <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-bone px-4 py-3 text-soot-950 shadow-[0_10px_28px_rgba(0,0,0,0.55)]">
              <p className="text-[15px] leading-relaxed font-semibold">{step.text}</p>
              <div className="mt-1.5 flex items-center justify-between text-[13px]">
                <button type="button" className="pointer-events-auto relative -ml-2 min-h-9 rounded-lg px-2 text-[#374b86] underline-offset-2 hover:underline" onClick={() => finish(tutorial.id)}>안내 건너뛰기</button>
                <span className="font-extrabold text-ember-deep">{tap ? '눌러서 계속' : '강조된 곳을 누르세요'}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
