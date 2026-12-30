import { monthlyReady } from '@/engine/progress';
import { play } from '@/core/sound';
import { surplusEssence, useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { BuffPanel } from '../shop/BuffPanel';
import { DealsPanel } from '../shop/DealsPanel';
import { ExchangePanel } from '../shop/ExchangePanel';
import { PackPanel } from '../shop/PackPanel';
import { Segmented } from '../ui/bits';

const PANEL = { deals: DealsPanel, exchange: ExchangePanel, buffs: BuffPanel, packs: PackPanel };

export function ShopTab() {
  const view = useUi((s) => s.shopView);
  const free = useGame((s) => !s.shop.free);
  const monthly = useGame((s) => monthlyReady(s));
  const surplus = useGame((s) => surplusEssence(s.heroes) > 0);
  const Panel = PANEL[view];
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-2.5">
        <Segmented
          label="상점"
          value={view}
          onChange={(v) => { play('tap'); useUi.setState({ shopView: v }); }}
          options={[
            { value: 'deals', label: '일일 특가', badge: free && view !== 'deals' },
            { value: 'exchange', label: '교환소', badge: surplus && view !== 'exchange' },
            { value: 'buffs', label: '버프·패스', badge: monthly && view !== 'buffs' },
            { value: 'packs', label: '패키지' },
          ]}
        />
      </div>
      <div key={view} className="scroll-y min-h-0 flex-1 animate-fade px-3 pt-2.5 pb-4"><Panel /></div>
    </div>
  );
}
