import { Lock } from 'lucide-react';
import { FEATURE_MAP, type FeatureId } from '@/data/features';
import { stageLabel } from '@/data/stages';
import { adventureAlert, arenaAlert, dungeonAlert, isOpen } from '@/engine/progress';
import { ensureOpen } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi, type UiState } from '@/store/uiStore';
import { ArenaPanel } from '../dungeon/ArenaPanel';
import { DungeonList } from '../dungeon/DungeonList';
import { Segmented } from '../ui/bits';
import { AdventureTab } from './AdventureTab';

type View = UiState['fieldView'];
const VIEWS: { id: View; feature: FeatureId; label: string }[] = [
  { id: 'adventure', feature: 'adventure', label: '모험' },
  { id: 'daily', feature: 'dungeon', label: '일일던전' },
  { id: 'arena', feature: 'arena', label: '결투장' },
];

/** 전장: 모험, 일일던전, 결투장을 한 탭에 모은다. */
export function FieldTab() {
  const unlocked = useGame((s) => s.unlocked);
  const wanted = useUi((s) => s.fieldView);
  const isReady = (v: View) => unlocked.includes(VIEWS.find((x) => x.id === v)?.feature ?? 'dungeon');
  const view = isReady(wanted) ? wanted : 'daily';
  const alerts: Record<View, boolean> = {
    adventure: useGame(adventureAlert),
    daily: useGame(dungeonAlert),
    arena: useGame((s) => isOpen(s, 'arena') && arenaAlert(s)),
  };
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-2.5">
        <Segmented
          label="전장"
          value={view}
          onChange={(v) => {
            const def = VIEWS.find((x) => x.id === v);
            if (!def || !ensureOpen(def.feature)) return;
            play('tap');
            useUi.setState({ fieldView: v });
          }}
          options={VIEWS.map((v) => ({
            value: v.id,
            label: isReady(v.id) ? v.label : <span className="inline-flex items-center gap-1"><Lock size={12} aria-hidden="true" />{v.label} {stageLabel(FEATURE_MAP.get(v.feature)?.stage ?? 1)}</span>,
            badge: isReady(v.id) && alerts[v.id] && view !== v.id,
          }))}
        />
      </div>
      {view === 'adventure' ? (
        <div className="min-h-0 flex-1"><AdventureTab /></div>
      ) : (
        <div className="scroll-y min-h-0 flex-1 px-3 pt-2.5 pb-4">{view === 'daily' ? <DungeonList /> : <ArenaPanel />}</div>
      )}
    </div>
  );
}
