import { useEffect } from 'react';
import { BattleStage } from './components/battle/BattleStage';
import { BottomNav } from './components/BottomNav';
import { CpToast, Toasts } from './components/Toasts';
import { TopBar } from './components/TopBar';
import { BattleResultSheet } from './components/modals/BattleResultSheet';
import { OfflineSheet } from './components/modals/OfflineSheet';
import { SettingsSheet } from './components/modals/SettingsSheet';
import { AdventureTab } from './components/tabs/AdventureTab';
import { DungeonTab } from './components/tabs/DungeonTab';
import { ForgeTab } from './components/tabs/ForgeTab';
import { GrowthTab } from './components/tabs/GrowthTab';
import { PartyTab } from './components/tabs/PartyTab';
import { SummonTab } from './components/tabs/SummonTab';
import { useAutoForge } from './hooks/useAutoForge';
import { useGameClock } from './hooks/useGameClock';
import { unlockSound } from './lib/sound';
import { useUi, type TabId } from './store/uiStore';

const TABS: Record<TabId, () => React.JSX.Element> = {
  forge: ForgeTab,
  party: PartyTab,
  growth: GrowthTab,
  summon: SummonTab,
  adventure: AdventureTab,
  dungeon: DungeonTab,
};

export function App() {
  useGameClock();
  useAutoForge();
  const tab = useUi((s) => s.tab);
  const Tab = TABS[tab];

  useEffect(() => {
    const unlock = () => unlockSound();
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  return (
    <div className="flex h-dvh justify-center bg-soot-950">
      <div className="relative flex h-dvh w-full max-w-[430px] flex-col overflow-hidden bg-soot-900 sm:shadow-[0_0_60px_rgba(0,0,0,0.7)]">
        <TopBar />
        <BattleStage />
        <main key={tab} className="relative min-h-0 flex-1 animate-fade" aria-live="off">
          <Tab />
        </main>
        <BottomNav />
        <div id="overlay-root" className="pointer-events-none absolute inset-0 z-30 overflow-hidden" />
        <CpToast />
        <Toasts />
        <OfflineSheet />
        <BattleResultSheet />
        <SettingsSheet />
      </div>
    </div>
  );
}
