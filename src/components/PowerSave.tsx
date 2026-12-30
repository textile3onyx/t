import { ChevronsRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { bossTier, BOSS_TIER, stageLabel, wavesFor } from '@/data/stages';
import { useNow } from '@/hooks/useNow';
import { clock } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { GameIcon } from './ui/GameIcon';
import { useFormat } from './ui/bits';

/** 화면을 끄듯 덮고 꼭 필요한 정보만 보여 준다. 전투 계산은 이어지고 그리기만 멈춘다. */
export function PowerSave() {
  const on = useUi((s) => s.powerSave);
  return on ? <Body /> : null;
}

function Body() {
  const now = useNow(true);
  const [start] = useState(() => {
    const { counters } = useGame.getState();
    return { at: Date.now(), gold: counters.earnGold ?? 0, box: counters.earnBox ?? 0 };
  });
  const gold = useGame((s) => (s.counters.earnGold ?? 0) - start.gold);
  const box = useGame((s) => (s.counters.earnBox ?? 0) - start.box);
  const stage = useGame((s) => s.stage);
  const waves = useGame((s) => s.waves);
  const f = useFormat();
  const time = new Date(now);
  const need = wavesFor(stage);
  return (
    <div role="dialog" aria-modal="true" aria-label="절전 모드" className="absolute inset-0 z-[60] flex animate-fade flex-col items-center justify-between bg-black px-6 pt-[18vh] pb-[calc(2.5rem+env(safe-area-inset-bottom,0px))] text-[#a99c94]">
      <div className="text-center">
        <p className="font-display text-6xl font-bold text-[#cfc2b6]">{String(time.getHours()).padStart(2, '0')}:{String(time.getMinutes()).padStart(2, '0')}</p>
        <p className="mt-2 text-sm">절전 {clock(Math.floor((now - start.at) / 1000))}째</p>
      </div>
      <dl className="w-full max-w-[280px] space-y-3 text-[15px]">
        <div className="flex justify-between"><dt>스테이지</dt><dd className="font-bold text-[#cfc2b6]">{stageLabel(stage)} · {waves >= need ? BOSS_TIER[bossTier(stage)].name : `웨이브 ${waves}/${need}`}</dd></div>
        <div className="flex justify-between"><dt className="flex items-center gap-2"><GameIcon name="gold" size={16} />획득 골드</dt><dd className="font-bold text-[#cfc2b6]">{f(gold)}</dd></div>
        <div className="flex justify-between"><dt className="flex items-center gap-2"><GameIcon name="box" size={16} />획득 상자</dt><dd className="font-bold text-[#cfc2b6]">{box.toLocaleString('en-US')}</dd></div>
      </dl>
      <DragToUnlock onUnlock={() => useUi.setState({ powerSave: false })} />
    </div>
  );
}

const KNOB = 52;

function DragToUnlock({ onUnlock }: { onUnlock: () => void }) {
  const track = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const from = useRef<number | null>(null);
  const [x, setX] = useState(0);
  const room = () => Math.max(1, (track.current?.clientWidth ?? 280) - KNOB - 8);
  useEffect(() => {
    knob.current?.focus({ preventScroll: true });
  }, []);
  const end = () => {
    if (from.current === null) return;
    from.current = null;
    if (x >= room() * 0.85) onUnlock();
    else setX(0);
  };
  return (
    <div ref={track} className="relative h-[60px] w-full max-w-[300px] rounded-full bg-[#17120f] select-none">
      <p className="absolute inset-0 grid place-items-center pl-10 text-sm font-semibold" style={{ opacity: 1 - x / room() }}>밀어서 잠금 해제</p>
      <div
        ref={knob}
        role="slider"
        tabIndex={0}
        aria-label="밀어서 절전 모드 해제"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round((x / room()) * 100)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = e.clientX - x;
        }}
        onPointerMove={(e) => {
          if (from.current !== null) setX(Math.min(room(), Math.max(0, e.clientX - from.current)));
        }}
        onPointerUp={end}
        onPointerCancel={end}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') {
            const next = x + room() / 4;
            if (next >= room()) onUnlock();
            else setX(next);
          } else if (e.key === 'ArrowLeft') setX(Math.max(0, x - room() / 4));
          else if (e.key === 'End') onUnlock();
        }}
        className="absolute top-1 left-1 grid size-[52px] cursor-grab touch-none place-items-center rounded-full bg-[#4a2f1e] text-[#ffcf9a]"
        style={{ transform: `translateX(${x}px)`, transition: from.current === null ? 'transform 160ms ease-out' : 'none' }}
      >
        <ChevronsRight size={24} aria-hidden="true" />
      </div>
    </div>
  );
}
