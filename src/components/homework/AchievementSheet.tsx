import { ACHIEVEMENTS, type AchievementDef } from '@/data/quests';
import { stageLabel } from '@/data/stages';
import { achievementState, ALERTS } from '@/engine/progress';
import { showGain } from '@/hooks/navigate';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { RewardLine } from '../ui/rewardView';
import { Sheet } from '../ui/Sheet';
import { Bar, useFormat } from '../ui/bits';

function Row({ def }: { def: AchievementDef }) {
  const state = useGame((s) => s);
  const f = useFormat();
  const st = achievementState(state, def);
  const show = (n: number) => (def.source === 'stage' ? (n < 1 ? '-' : stageLabel(n)) : n < 10000 ? Math.floor(n).toLocaleString('en-US') : f(n));
  return (
    <li className={`flex items-center gap-3 rounded-xl py-2.5 pr-2.5 pl-3 ${st.ready && !st.done ? 'bg-[#172039]' : 'bg-soot-800'}`}>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2 text-sm font-bold">
          <span className="truncate">{def.name}</span>
          <span className="shrink-0 text-xs text-ember">{st.done ? '모두 달성' : `${st.tier + 1}단계`}</span>
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <Bar value={st.value / st.target} color={st.ready ? '#2ce6d8' : '#ff5722'} className="h-1.5 flex-1" label={def.name} />
          <span className="text-xs text-bone-dim">{show(st.value)}/{show(st.target)}</span>
        </div>
        <RewardLine reward={def.reward} size={14} className="mt-1.5 text-[13px]" />
      </div>
      <Button size="md" variant={st.ready && !st.done ? 'primary' : 'secondary'} className="w-[68px] shrink-0 !px-0" sfx={null} disabled={!st.ready || st.done} onClick={() => showGain(state.claimAchievements(def.id), `${def.name} ${st.tier + 1}단계`)}>
        {st.done ? '완료' : st.ready ? '받기' : '진행 중'}
      </Button>
    </li>
  );
}

export function AchievementSheet() {
  const ready = useGame(ALERTS.achievement);
  const claim = useGame((s) => s.claimAchievements);
  return (
    <Sheet
      title="업적"
      onClose={() => useUi.setState({ sheet: null })}
      footer={<Button size="lg" variant="primary" className="w-full" sfx={null} disabled={!ready} onClick={() => showGain(claim(), '업적 일괄 수령')}>일괄 수령</Button>}
    >
      <p className="mb-2 text-[13px] text-bone-dim">단계를 넘을 때마다 다음 목표가 이어집니다.</p>
      <ul className="space-y-1.5">{ACHIEVEMENTS.map((a) => <Row key={a.id} def={a} />)}</ul>
    </Sheet>
  );
}
