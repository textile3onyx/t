import { FEATURE_MAP, slotFeature, TAB_FEATURE, unlockText, type FeatureId, type TabId } from '@/data/features';
import type { GuideGo } from '@/data/quests';
import type { Reward } from '@/data/rewards';
import { wavesFor } from '@/data/stages';
import { battleController } from '@/engine/battleController';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi, type SheetId } from '@/store/uiStore';

/** 잠긴 기능이면 해금 조건을 알리고 false를 돌려준다. */
export function ensureOpen(id: FeatureId): boolean {
  if (useGame.getState().unlocked.includes(id)) return true;
  const def = FEATURE_MAP.get(id);
  play('error');
  if (def) useUi.getState().toast(`${def.name}: ${unlockText(def)} 시 열립니다.`, 'bad');
  return false;
}

export function openTab(tab: TabId): boolean {
  const need = TAB_FEATURE[tab];
  if (need && !ensureOpen(need)) return false;
  useUi.getState().setTab(tab);
  return true;
}

/** 잠긴 출격 슬롯(0부터)의 해금 조건을 알린다. */
export function lockedToast(slot: number): void {
  const def = slotFeature(slot);
  play('error');
  if (def) useUi.getState().toast(`${slot + 1}번 슬롯: ${unlockText(def)} 시 열립니다.`, 'bad');
}

/** 팝업을 여는 데 필요한 기능. 프로필과 설정은 처음부터 열린다. */
const SHEET_FEATURE: Partial<Record<SheetId, FeatureId>> = {
  quest: 'menu', achievement: 'menu', benefit: 'menu', rank: 'promotion', skins: 'forge', guild: 'guild',
};

export function openSheet(sheet: SheetId): boolean {
  const need = SHEET_FEATURE[sheet];
  if (need && !ensureOpen(need)) return false;
  useUi.setState({ sheet });
  return true;
}

function toBattle(): void {
  const s = useGame.getState();
  if (s.waves >= wavesFor(s.stage)) {
    s.setAutoBoss(true);
    battleController.challengeBoss();
  } else {
    useUi.getState().toast(`웨이브를 ${wavesFor(s.stage) - s.waves}번 더 정리하면 보스가 나타납니다.`);
  }
}

/** 길잡이와 임무의 바로가기 */
export function goTo(go: GuideGo): void {
  play('tap');
  switch (go) {
    case 'battle':
      return toBattle();
    case 'tactic':
      if (ensureOpen('tactic') && openTab('growth')) useUi.setState({ growthView: 'tactic' });
      return;
    case 'growth':
      if (openTab('growth')) useUi.setState({ growthView: 'gold' });
      return;
    case 'forge':
      if (ensureOpen('forge')) openTab('forge');
      return;
    case 'anvil':
      if (ensureOpen('forge') && openTab('forge')) useUi.setState({ anvilOpen: true });
      return;
    case 'enhance':
      if (ensureOpen('forge') && openTab('forge')) useUi.setState({ enhanceOpen: true });
      return;
    case 'hero':
      if (openTab('party')) useUi.setState({ heroView: 'heroes' });
      return;
    case 'party':
      if (openTab('party')) useUi.setState({ heroView: 'party' });
      return;
    case 'dungeon':
      if (openTab('field')) useUi.setState({ fieldView: 'daily' });
      return;
    case 'arena':
      if (ensureOpen('arena') && openTab('field')) useUi.setState({ fieldView: 'arena' });
      return;
    case 'raid':
      if (openSheet('guild')) useUi.setState({ guildView: 'raid' });
      return;
    case 'shop':
      if (openTab('shop')) useUi.setState({ shopView: 'deals' });
      return;
    case 'attend':
      if (openSheet('benefit')) useUi.setState({ benefitView: 'attend' });
      return;
    case 'quest':
    case 'rank':
      openSheet(go);
      return;
    default:
      openTab(go);
  }
}

/** 보상을 받았다는 표시를 화면 가운데에 잠깐 띄운다. null이면 받을 것이 없었다는 뜻이다. */
export function showGain(reward: Reward | null, title = '보상 획득'): boolean {
  if (!reward) {
    play('error');
    return false;
  }
  play('coin');
  useUi.setState({ gained: { id: Date.now(), title, reward } });
  return true;
}
