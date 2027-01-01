import { RAID } from '@/data/guild';
import { FastForward, Flag, SkipForward, Skull, Timer } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Broadcast } from '../chat/Broadcast';
import { ElementName } from '../hero/heroBits';
import { useFormat } from '../ui/bits';
import { DamageMeterPanel } from './DamageMeterPanel';
import { FeverGauge } from './FeverGauge';
import { BOSS_TIER, bossTier, stageLabel, themeOf, wavesFor } from '@/data/stages';
import { battleController } from '@/engine/battleController';
import { bossInfo } from '@/engine/recommend';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { QuickToggles, SideMenu } from './SideMenu';

function SpeedButton() {
  const speed = useGame((s) => s.speed);
  const toggle = useGame((s) => s.toggleSpeed);
  const fast = speed > 1;
  return (
    <button
      type="button"
      aria-pressed={fast}
      aria-label={`전투 속도 ${speed}배`}
      onClick={() => {
        play('tap');
        toggle();
      }}
      className={`flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] font-extrabold ${speed === 3 ? 'bg-linear-to-b from-[#ff8a4a] to-[#c23d12] text-white' : fast ? 'bg-gold text-[#3a2506]' : 'bg-soot-950/80 text-bone'}`}
    >
      <FastForward size={15} aria-hidden="true" />x{speed}
    </button>
  );
}

/** 지금 스테이지 보스의 약점 속성 */
function Weakness() {
  const stage = useGame((s) => s.stage);
  return <span className="shrink-0 text-xs leading-none font-bold text-bone-dim [text-shadow:0_1px_3px_#000]">약점 <ElementName id={bossInfo(stage).weak} /></span>;
}

function StageHud() {
  const stage = useGame((s) => s.stage);
  const waves = useGame((s) => s.waves);
  const autoBoss = useGame((s) => s.autoBoss);
  const setAutoBoss = useGame((s) => s.setAutoBoss);
  const need = wavesFor(stage);
  const ready = waves >= need;
  // 보스에게 진 뒤에는 사냥을 반복한다. 다시 도전할 수 있다는 것을 반짝여 알린다.
  const retry = ready && !autoBoss;
  const tier = BOSS_TIER[bossTier(stage)].name;
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2 font-display leading-none font-bold [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">
          <span className="text-[19px]">{stageLabel(stage)}</span>
          <span className="truncate text-[13px] text-bone-dim">{themeOf(stage).name}</span>
        </p>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex max-w-[132px] min-w-0 flex-1 gap-[3px]" role="progressbar" aria-label="웨이브" aria-valuenow={waves} aria-valuemin={0} aria-valuemax={need}>
            {Array.from({ length: need }, (_, i) => (
              <span key={i} className={`h-1.5 flex-1 ${i < waves ? 'bg-ember shadow-[inset_0_-2px_0_rgba(120,30,0,0.5)]' : 'bg-black/60'}`} />
            ))}
          </div>
          {retry && <Weakness />}
        </div>
      </div>
      <button
        type="button"
        disabled={!ready}
        onClick={() => {
          setAutoBoss(true);
          battleController.challengeBoss();
        }}
        className={`flex h-9 items-center gap-1 rounded-lg px-2.5 text-[13px] font-extrabold ${retry ? 'animate-retry bg-[#e0391c] text-white' : ready ? 'bg-ember-deep text-white shadow-[inset_0_1px_0_rgba(255,220,190,0.4)]' : 'bg-soot-950/80 text-bone-mute'}`}
      >
        <Skull size={15} aria-hidden="true" />
        {retry ? '보스 재도전' : tier}
      </button>
    </>
  );
}

function BossHud() {
  const hud = useUi((s) => s.hud);
  const special = hud.mode !== 'boss';
  const raid = hud.mode === 'raid';
  // 흑이무기는 쓰러지지 않으므로 체력 대신 남은 시간을 보여 준다.
  const gauge = raid ? Math.min(1, hud.timeLeft / RAID.time) : hud.foeHp;
  const f = useFormat();
  return (
    <>
      <div className="min-w-0 flex-1">
        <p className="truncate font-display text-base leading-tight font-bold [text-shadow:0_1px_4px_rgba(0,0,0,0.9)]">{raid ? <><span className="font-sans text-[13px] text-bone-dim">누적 피해</span> <span className="font-extrabold text-gold">{f(hud.score)}</span></> : special ? hud.title : hud.foeName}</p>
        <div className="mt-1 flex items-center gap-2">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-black/65" role="progressbar" aria-label={raid ? '남은 시간' : '적 체력'} aria-valuenow={Math.round(gauge * 100)} aria-valuemin={0} aria-valuemax={100}>
            <div className={`h-full rounded-full transition-[width] duration-150 ${raid ? 'bg-gold' : 'bg-[#ea5440]'}`} style={{ width: `${gauge * 100}%` }} />
          </div>
          {!special && <Weakness />}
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

/** folded면 자리만 접는다. 컨트롤러가 캔버스에 붙어 있으므로 떼어 내지 않는다. */
export function BattleStage({ folded }: { folded: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const farming = useUi((s) => s.hud.mode === 'stage');
  useEffect(() => (canvas.current ? battleController.attach(canvas.current) : undefined), []);
  // 빨려 든 재화가 닿을 때마다 그 재화 칸이 튀어 오른다.
  useEffect(() => {
    battleController.onCollect = (kind) => {
      if (kind !== 'gold' && kind !== 'gem') return;
      document.querySelector(`[data-purse="${kind === 'gold' ? 'gold' : 'dia'}"]`)?.animate(
        [{ transform: 'scale(1)' }, { transform: 'scale(1.07)', backgroundColor: '#4a2f12' }, { transform: 'scale(1)' }], { duration: 160, easing: 'ease-out' },
      );
    };
    return () => {
      battleController.onCollect = null;
    };
  }, []);
  return (
    <section aria-label="전투" data-tour="battle" hidden={folded} className="relative h-[clamp(196px,31dvh,300px)] [@media(max-height:700px)]:h-[clamp(176px,30dvh,204px)] shrink-0 overflow-hidden bg-soot-950">
      <canvas ref={canvas} className="absolute inset-0 size-full" />
      <div className="absolute inset-x-0 top-0 flex items-start gap-2 bg-linear-to-b from-black/60 to-transparent px-3 pt-2 pb-4">
        {farming ? <StageHud /> : <BossHud />}
        <SpeedButton />
      </div>
      <Broadcast />
      <DamageMeterPanel />
      <SideMenu />
      <QuickToggles />
      <FeverGauge />
    </section>
  );
}
