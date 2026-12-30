import { FastForward, Flag, SkipForward, Skull, Timer } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { stageLabel, themeOf, WAVES_PER_STAGE } from '@/data/stages';
import { battleController } from '@/engine/battleController';
import { play } from '@/lib/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

function SpeedButton() {
  const speed = useGame((s) => s.speed);
  const toggle = useGame((s) => s.toggleSpeed);
  return (
    <button
      type="button"
      aria-pressed={speed === 2}
      aria-label={`전투 속도 ${speed}배`}
      onClick={() => {
        play('tap');
        toggle();
      }}
      className={`flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] font-extrabold ${speed === 2 ? 'bg-gold text-[#3a2506]' : 'bg-soot-950/80 text-bone'}`}
    >
      <FastForward size={15} aria-hidden="true" />x{speed}
    </button>
  );
}

function StageHud() {
  const stage = useGame((s) => s.stage);
  const waves = useGame((s) => s.waves);
  const autoBoss = useGame((s) => s.autoBoss);
  const setAutoBoss = useGame((s) => s.setAutoBoss);
  const ready = waves >= WAVES_PER_STAGE;
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2 font-display leading-none font-bold [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
          <span className="text-[19px]">{stageLabel(stage)}</span>
          <span className="truncate text-[13px] text-bone-dim">{themeOf(stage).name}</span>
        </p>
        <div className="mt-2 flex w-[132px] gap-1" role="progressbar" aria-label="웨이브" aria-valuenow={waves} aria-valuemin={0} aria-valuemax={WAVES_PER_STAGE}>
          {Array.from({ length: WAVES_PER_STAGE }, (_, i) => (
            <span key={i} className={`h-1.5 flex-1 rounded-full ${i < waves ? 'bg-ember' : 'bg-black/60'}`} />
          ))}
        </div>
      </div>
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          setAutoBoss(true);
          battleController.challengeBoss();
        }}
        className={`flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] font-extrabold ${ready ? 'bg-ember-deep text-white shadow-[inset_0_1px_0_rgba(255,220,190,0.4)]' : 'bg-soot-950/80 text-bone-mute'}`}
      >
        <Skull size={15} aria-hidden="true" />
        보스 도전{ready && !autoBoss ? '!' : ''}
      </button>
    </>
  );
}

function BossHud() {
  const hud = useUi((s) => s.hud);
  const special = hud.mode !== 'boss';
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-base leading-tight font-bold [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">{special ? hud.title : hud.foeName}</p>
        <div className="mt-1 flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/65" role="progressbar" aria-label="적 체력" aria-valuenow={Math.round(hud.foeHp * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full rounded-full bg-[#ea5440] transition-[width] duration-150" style={{ width: `${hud.foeHp * 100}%` }} />
          </div>
          <span className={`flex w-12 shrink-0 items-center gap-1 text-[13px] leading-none font-bold ${hud.timeLeft <= 10 ? 'text-blood' : 'text-bone'}`}>
            <Timer size={13} aria-hidden="true" />
            {hud.timeLeft.toFixed(1)}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => (special ? battleController.skip() : battleController.retreat())}
        className="flex h-9 items-center gap-1 rounded-lg bg-soot-950/80 px-2.5 text-[13px] font-bold"
      >
        {special ? <SkipForward size={15} aria-hidden="true" /> : <Flag size={15} aria-hidden="true" />}
        {special ? '건너뛰기' : '후퇴'}
      </button>
    </>
  );
}

export function BattleStage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const farming = useUi((s) => s.hud.mode === 'stage');
  useEffect(() => (canvas.current ? battleController.attach(canvas.current) : undefined), []);
  return (
    <section aria-label="전투" className="relative h-[clamp(150px,31dvh,300px)] [@media(max-height:700px)]:h-[25dvh] shrink-0 overflow-hidden bg-soot-950">
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <div className="absolute inset-x-0 top-0 flex items-start gap-2 bg-linear-to-b from-black/60 to-transparent px-3 pt-2 pb-4">
        {farming ? <StageHud /> : <BossHud />}
        <SpeedButton />
      </div>
    </section>
  );
}
