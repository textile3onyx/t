import { play } from '@/core/sound';
import { marketAlert, trackDue } from '@/engine/progress';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Sheet } from '../ui/Sheet';
import { Segmented } from '../ui/bits';
import { MarketView } from './MarketView';
import { OnlineView } from './OnlineView';

/** 이벤트 창. 아이콘을 눌렀을 때만 연다. */
export function EventSheet() {
  const view = useUi((s) => s.event);
  const due = useGame((s) => trackDue(s.daily, 'online').length > 0);
  const ripe = useGame(marketAlert);
  if (!view) return null;
  return (
    <Sheet title="이벤트" onClose={() => useUi.setState({ event: null })}>
      <Segmented
        className="mb-2.5"
        label="이벤트 고르기"
        value={view}
        onChange={(event) => { play('tap'); useUi.setState({ event }); }}
        options={[{ value: 'market', label: '도깨비 장터', badge: ripe }, { value: 'online', label: '접속 보상', badge: due }]}
      />
      {view === 'market' ? <MarketView /> : <OnlineView />}
    </Sheet>
  );
}
