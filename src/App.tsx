import { useEffect, useState } from 'react';
import { BattleStage } from './components/battle/BattleStage';
import { GuideBar } from './components/battle/GuideBar';
import { StageStrip } from './components/battle/StageStrip';
import { BottomNav } from './components/BottomNav';
import { ChatDrawer } from './components/chat/ChatDrawer';
import { ChatTicker } from './components/chat/ChatTicker';
import { PeekSheet } from './components/chat/PeekSheet';
import { GuildSheet } from './components/guild/GuildSheet';
import { AchievementSheet } from './components/homework/AchievementSheet';
import { BenefitSheet } from './components/homework/BenefitSheet';
import { QuestSheet } from './components/homework/QuestSheet';
import { RankSheet } from './components/homework/RankSheet';
import { OathModal } from './components/profile/OathModal';
import { ProfileSheet } from './components/profile/ProfileSheet';
import { OfferPopup } from './components/offer/OfferPopup';
import { EventSheet } from './components/event/EventSheet';
import { PowerSave } from './components/PowerSave';
import { RoadMap } from './components/RoadMap';
import { SkinSheet } from './components/skin/SkinSheet';
import { TierToast } from './components/TierToast';
import { CpToast, Toasts } from './components/Toasts';
import { TopBar } from './components/TopBar';
import { BattleResultSheet } from './components/modals/BattleResultSheet';
import { GainPopup, NoticeSheet, UnlockPopup } from './components/modals/Celebrations';
import { ItemTip } from './components/ui/ItemTip';
import { OfflineSheet } from './components/modals/OfflineSheet';
import { SettingsSheet } from './components/modals/SettingsSheet';
import { FieldTab } from './components/tabs/FieldTab';
import { GrowthTab } from './components/tabs/GrowthTab';
import { HeroTab } from './components/tabs/HeroTab';
import { HomeTab } from './components/tabs/HomeTab';
import { ShopTab } from './components/tabs/ShopTab';
import { SummonTab } from './components/tabs/SummonTab';
import { TourOverlay } from './components/tour/TourOverlay';
import { TAB_FEATURE } from './data/features';
import { useAutoForge } from './hooks/useAutoForge';
import { useGameClock } from './hooks/useGameClock';
import { useWorldChat } from './hooks/useWorldChat';
import { unlockMusic } from './core/music';
import { unlockSound } from './core/sound';
import { useMusic } from './hooks/useMusic';
import { useGame } from './store/gameStore';
import { useUi, type SheetId, type TabId } from './store/uiStore';

const TABS: Record<TabId, () => React.JSX.Element> = {
  forge: HomeTab,
  party: HeroTab,
  growth: GrowthTab,
  summon: SummonTab,
  field: FieldTab,
  shop: ShopTab,
};

const SHEETS: Record<SheetId, () => React.JSX.Element> = {
  quest: QuestSheet,
  achievement: AchievementSheet,
  benefit: BenefitSheet,
  rank: RankSheet,
  settings: SettingsSheet,
  profile: ProfileSheet,
  skins: SkinSheet,
  guild: GuildSheet,
};

export function App() {
  useGameClock();
  useAutoForge();
  useMusic();
  useWorldChat();
  const tab = useUi((s) => s.tab);
  const need = TAB_FEATURE[tab];
  const open = useGame((s) => need === null || s.unlocked.includes(need));
  // 영웅 탭은 화면을 넓게 쓴다. 전투는 접힌 채로 계속된다.
  const folded = tab === 'party' && open;
  const sheet = useUi((s) => s.sheet);
  const Tab = open ? TABS[tab] : RoadMap;
  // 창들은 이 자리로 포털된다. 자리가 생기기 전에 그리면 접속하자마자 떠야 할 창이 사라진다.
  const [overlay, setOverlay] = useState<HTMLElement | null>(null);
  const SheetView = sheet ? SHEETS[sheet] : null;

  useEffect(() => {
    const unlock = () => {
      unlockSound();
      unlockMusic();
    };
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
        <BattleStage folded={folded} />
        {folded && <StageStrip />}
        <GuideBar />
        <main key={open ? tab : 'road'} className="relative min-h-0 flex-1 animate-fade" aria-live="off">
          <Tab />
        </main>
        <ChatTicker />
        <BottomNav />
        <div ref={setOverlay} id="overlay-root" className="pointer-events-none absolute inset-0 z-30 overflow-hidden" />
        <CpToast />
        <Toasts />
        <TierToast />
        {overlay && (
          <>
            <OfflineSheet />
            <BattleResultSheet />
            {SheetView && <SheetView key={sheet} />}
            <ChatDrawer />
            <PeekSheet />
            <NoticeSheet />
            <UnlockPopup />
            <OfferPopup />
            <EventSheet />
          </>
        )}
        <GainPopup />
        <ItemTip />
        <TourOverlay />
        <OathModal />
        <PowerSave />
      </div>
    </div>
  );
}
