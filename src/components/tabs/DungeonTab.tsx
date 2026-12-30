import { Lock } from 'lucide-react';
import { DUNGEON_IDS } from '@/data/dungeons';
import { FEATURE_MAP } from '@/data/features';
import { stageLabel } from '@/data/stages';
import { arenaAlert, isOpen } from '@/engine/progress';
import { ensureOpen } from '@/hooks/navigate';
import { play } from '@/lib/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { ArenaPanel } from '../dungeon/ArenaPanel';
import { DungeonList } from '../dungeon/DungeonList';
import { Segmented } from '../ui/bits';

export function DungeonTab() {
  const open = useGame((s) => s.unlocked.includes('arena'));
  const wanted = useUi((s) => s.dungeonView);
  const view = open ? wanted : 'daily';
  const keys = useGame((s) => DUNGEON_IDS.some((id) => s.dungeons[id].keys > 0));
  const arena = useGame((s) => isOpen(s, 'arena') && arenaAlert(s));
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-2.5">
        <Segmented
          label="던전과 결투장"
          value={view}
          onChange={(v) => {
            if (v === 'arena' && !ensureOpen('arena')) return;
            play('tap');
            useUi.setState({ dungeonView: v });
          }}
          options={[
            { value: 'daily', label: '일일던전', badge: keys && view !== 'daily' },
            { value: 'arena', label: open ? '결투장' : <span className="inline-flex items-center gap-1"><Lock size={12} aria-hidden="true" />결투장 {stageLabel(FEATURE_MAP.get('arena')?.stage ?? 1)}</span>, badge: arena && view !== 'arena' },
          ]}
        />
      </div>
      <div className="scroll-y min-h-0 flex-1 px-3 pt-2.5 pb-4">{view === 'daily' ? <DungeonList /> : <ArenaPanel />}</div>
    </div>
  );
}
