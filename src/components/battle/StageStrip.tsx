import { ChevronRight, Swords } from 'lucide-react';
import { BOSS_TIER, bossTier, stageLabel, wavesFor } from '@/data/stages';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 전투 화면을 접었을 때 남는 한 줄. 뒤에서 이어지는 싸움의 진행을 보여 주고, 누르면 전투 화면으로 돌아간다. */
export function StageStrip() {
  const stage = useGame((s) => s.stage);
  const waves = useGame((s) => s.waves);
  const mode = useUi((s) => s.hud.mode);
  const title = useUi((s) => s.hud.title);
  const left = useUi((s) => Math.ceil(s.hud.timeLeft));
  const foeHp = useUi((s) => s.hud.foeHp);
  const need = wavesFor(stage);
  const hunting = mode === 'stage';
  const name = mode === 'boss' || hunting ? stageLabel(stage) : title;
  const state = hunting ? `사냥 중 ${waves}/${need}` : `${mode === 'boss' ? `${BOSS_TIER[bossTier(stage)].name}전` : '전투 중'} ${left}초`;
  return (
    <button
      type="button"
      onClick={() => { play('tap'); useUi.getState().setTab('forge'); }}
      aria-label={`${name} ${state}. 전투 화면 보기`}
      className="flex h-8 w-full shrink-0 items-center gap-2 bg-soot-950 pr-2 pl-3 text-[13px] hover:bg-soot-900"
    >
      <Swords size={14} className="shrink-0 text-ember" aria-hidden="true" />
      <b className="truncate">{name}</b>
      <span className="shrink-0 text-bone-dim">{state}</span>
      <span className="block h-1.5 min-w-6 flex-1 overflow-hidden rounded-full bg-black/70" aria-hidden="true">
        <span className={`block h-full rounded-full ${hunting ? 'bg-ember' : 'bg-[#ea5440]'}`} style={{ width: `${(hunting ? waves / need : foeHp) * 100}%` }} />
      </span>
      <span className="flex shrink-0 items-center text-xs font-semibold text-bone-mute">전투 보기<ChevronRight size={15} aria-hidden="true" /></span>
    </button>
  );
}
