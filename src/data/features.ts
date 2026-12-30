import type { Reward } from './rewards';
import { stageLabel } from './stages';

export type TabId = 'forge' | 'party' | 'growth' | 'summon' | 'field' | 'shop';

export type FeatureId =
  | 'growth' | 'forge' | 'slot2' | 'summon' | 'shop' | 'menu' | 'slot3' | 'promotion' | 'tactic' | 'guild' | 'slot4' | 'dungeon' | 'adventure' | 'slot5' | 'arena';

export interface FeatureDef {
  id: FeatureId;
  /** 이 스테이지를 클리어하면 열린다 */
  stage: number;
  /** 길잡이 임무를 여기까지 끝내도 열린다. 출격 슬롯에만 있다. */
  guide?: number;
  name: string;
  desc: string;
  tab?: TabId;
  grant?: Reward;
}

/** 스테이지 돌파에 따라 하나씩 열리는 콘텐츠. 순서가 곧 해금 순서다. */
export const FEATURES: readonly FeatureDef[] = [
  { id: 'growth', stage: 2, name: '성장', desc: '골드로 공격력과 생명력을 단련합니다.', tab: 'growth' },
  { id: 'forge', stage: 4, name: '모루 단조', desc: '낡은 상자를 두드려 장비를 만듭니다.', tab: 'forge', grant: { box: 5 } },
  { id: 'slot2', stage: 6, guide: 15, name: '2번 출격 슬롯', desc: '혼자 걷던 길에 한 사람 몫의 자리가 생겼습니다.', tab: 'party' },
  { id: 'summon', stage: 7, name: '동료 소환', desc: '소환권으로 함께 싸울 용병을 부릅니다.', tab: 'summon', grant: { ticket: 10 } },
  { id: 'shop', stage: 8, name: '상점', desc: '매일 무료 보급을 받고 특가 물건을 고릅니다.', tab: 'shop' },
  { id: 'menu', stage: 10, name: '퀘스트·업적·패스·출석', desc: '전투 화면 왼쪽에 매일 할 일이 모입니다.', grant: { dia: 200 } },
  { id: 'slot3', stage: 10, guide: 30, name: '3번 출격 슬롯', desc: '전열과 후열을 나눌 수 있는 인원입니다.', tab: 'party' },
  { id: 'promotion', stage: 11, name: '주인공 승급전', desc: '1:1 시험에서 이기면 계급이 오릅니다.' },
  { id: 'tactic', stage: 15, name: '병법 연구', desc: '병법서로 파티 전체를 강화합니다.', tab: 'growth', grant: { scroll: 15 } },
  { id: 'guild', stage: 15, name: '기사단', desc: '스무 명이 함께 고대룡을 토벌하고 주화를 모읍니다.' },
  { id: 'slot4', stage: 20, guide: 55, name: '4번 출격 슬롯', desc: '속성 시너지를 노려 볼 만합니다.', tab: 'party' },
  { id: 'dungeon', stage: 20, name: '전장과 일일 던전', desc: '매일 열쇠 3개로 재화를 모읍니다.', tab: 'field' },
  { id: 'adventure', stage: 25, name: '모험', desc: '예순 날의 원정에서 유물을 찾습니다.', tab: 'field' },
  { id: 'slot5', stage: 30, guide: 80, name: '5번 출격 슬롯', desc: '원정대의 마지막 자리까지 채웁니다.', tab: 'party' },
  { id: 'arena', stage: 31, name: '결투장', desc: '다른 원정대와 5:5로 겨룹니다.', tab: 'field' },
];

export const FEATURE_IDS: readonly FeatureId[] = FEATURES.map((f) => f.id);
export const FEATURE_MAP: ReadonlyMap<FeatureId, FeatureDef> = new Map(FEATURES.map((f) => [f.id, f]));

/** 하단 탭을 여는 기능 */
export const TAB_FEATURE: Record<TabId, FeatureId> = {
  forge: 'forge', party: 'slot2', growth: 'growth', summon: 'summon', field: 'dungeon', shop: 'shop',
};

export const SLOT_FEATURES: readonly FeatureId[] = ['slot2', 'slot3', 'slot4', 'slot5'];
export const isSlotFeature = (id: FeatureId): boolean => SLOT_FEATURES.includes(id);

/** slot(0부터)을 여는 기능. 1번 슬롯은 처음부터 열려 있어 없다. */
export function slotFeature(slot: number): FeatureDef | undefined {
  const id = SLOT_FEATURES[slot - 1];
  return id ? FEATURE_MAP.get(id) : undefined;
}

/** 열려 있는 출격 슬롯 수(1~5). 앞 슬롯이 닫혀 있으면 뒤 슬롯도 닫힌 것으로 본다. */
export function openSlots(unlocked: readonly FeatureId[]): number {
  let n = 1;
  for (const id of SLOT_FEATURES) {
    if (!unlocked.includes(id)) break;
    n += 1;
  }
  return n;
}

/** 스테이지를 cleared까지, 길잡이 임무를 guide개 끝냈을 때 열려 있어야 하는 기능 */
export function featuresAt(cleared: number, guide: number): FeatureId[] {
  return FEATURES.filter((f) => cleared >= f.stage || (f.guide !== undefined && guide >= f.guide)).map((f) => f.id);
}

/** 잠긴 기능의 해금 조건 문구 */
export function unlockText(def: FeatureDef): string {
  const stage = `스테이지 ${stageLabel(def.stage)} 클리어`;
  return def.guide ? `${stage} 또는 길잡이 임무 #${def.guide} 달성` : stage;
}
