import { DUNGEON_IDS } from '@/data/dungeons';
import { tierIndex } from '@/data/arena';
import { play } from '@/lib/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { ArenaPanel } from '../dungeon/ArenaPanel';
import { DungeonList } from '../dungeon/DungeonList';
import { Segmented } from '../ui/bits';

export function DungeonTab() {
  const view = useUi((s) => s.dungeonView);
  const keys = useGame((s) => DUNGEON_IDS.some((id) => s.dungeons[id].keys > 0));
  const arena = useGame((s) => !s.arena.dailyClaimed || tierIndex(s.arena.score) > s.arena.tierClaimed);
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-2.5">
        <Segmented
          label="던전과 결투장"
          value={view}
          onChange={(v) => { play('tap'); useUi.setState({ dungeonView: v }); }}
          options={[
            { value: 'daily', label: '일일던전', badge: keys && view !== 'daily' },
            { value: 'arena', label: '결투장', badge: arena && view !== 'arena' },
          ]}
        />
      </div>
      <div className="scroll-y min-h-0 flex-1 px-3 pt-2.5 pb-4">{view === 'daily' ? <DungeonList /> : <ArenaPanel />}</div>
    </div>
  );
}
