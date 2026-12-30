import type { Reward } from './rewards';

export type TabId = 'forge' | 'party' | 'growth' | 'summon' | 'adventure' | 'dungeon';

export type FeatureId =
  | 'growth' | 'forge' | 'summon' | 'slot2' | 'menu' | 'slot3' | 'promotion' | 'tactic' | 'slot4' | 'dungeon' | 'slot5' | 'adventure' | 'arena';

export interface FeatureDef {
  id: FeatureId;
  /** 이 스테이지를 클리어하면 열린다 */
  stage: number;
  name: string;
  desc: string;
  tab?: TabId;
  grant?: Reward;
}

/** 스테이지 돌파에 따라 하나씩 열리는 콘텐츠. 순서가 곧 해금 순서다. */
export const FEATURES: readonly FeatureDef[] = [
  { id: 'growth', stage: 2, name: '성장', desc: '골드로 공격력과 생명력을 단련합니다.', tab: 'growth' },
  { id: 'forge', stage: 4, name: '모루 단조', desc: '낡은 상자를 두드려 장비를 만듭니다.', tab: 'forge', grant: { box: 5 } },
  { id: 'summon', stage: 7, name: '동료 소환', desc: '소환권으로 함께 싸울 용병을 부릅니다.', tab: 'summon', grant: { ticket: 10 } },
  { id: 'slot2', stage: 7, name: '편성과 2번 출격 슬롯', desc: '두 번째 자리에 동료를 세울 수 있습니다.', tab: 'party' },
  { id: 'menu', stage: 10, name: '퀘스트·업적·패스·출석', desc: '전투 화면 왼쪽에 매일 할 일이 모입니다.', grant: { dia: 200 } },
  { id: 'slot3', stage: 10, name: '3번 출격 슬롯', desc: '세 번째 자리가 열렸습니다.', tab: 'party' },
  { id: 'promotion', stage: 11, name: '주인공 승급전', desc: '1:1 시험에서 이기면 계급이 오릅니다.' },
  { id: 'tactic', stage: 15, name: '병법 연구', desc: '병법서로 파티 전체를 강화합니다.', tab: 'growth', grant: { scroll: 15 } },
  { id: 'slot4', stage: 15, name: '4번 출격 슬롯', desc: '네 번째 자리가 열렸습니다.', tab: 'party' },
  { id: 'dungeon', stage: 20, name: '일일 던전', desc: '매일 열쇠 3개로 재화를 모읍니다.', tab: 'dungeon' },
  { id: 'slot5', stage: 25, name: '5번 출격 슬롯', desc: '마지막 자리까지 열렸습니다.', tab: 'party' },
  { id: 'adventure', stage: 25, name: '모험', desc: '예순 날의 원정에서 유물을 찾습니다.', tab: 'adventure' },
  { id: 'arena', stage: 31, name: '결투장', desc: '다른 원정대와 5:5로 겨룹니다.', tab: 'dungeon' },
];

export const FEATURE_IDS: readonly FeatureId[] = FEATURES.map((f) => f.id);
export const FEATURE_MAP: ReadonlyMap<FeatureId, FeatureDef> = new Map(FEATURES.map((f) => [f.id, f]));

/** 하단 탭을 여는 기능 */
export const TAB_FEATURE: Record<TabId, FeatureId> = {
  forge: 'forge', party: 'slot2', growth: 'growth', summon: 'summon', adventure: 'adventure', dungeon: 'dungeon',
};

const SLOT_FEATURES: readonly FeatureId[] = ['slot2', 'slot3', 'slot4', 'slot5'];

export function slotFeature(slot: number): FeatureDef | undefined {
  const id = SLOT_FEATURES[slot - 1];
  return id ? FEATURE_MAP.get(id) : undefined;
}

/** 열려 있는 출격 슬롯 수(1~5) */
export function openSlots(unlocked: readonly FeatureId[]): number {
  return 1 + SLOT_FEATURES.filter((id) => unlocked.includes(id)).length;
}

/** 스테이지 cleared까지 클리어했을 때 열려 있어야 하는 기능 */
export function featuresAt(cleared: number): FeatureId[] {
  return FEATURES.filter((f) => cleared >= f.stage).map((f) => f.id);
}
