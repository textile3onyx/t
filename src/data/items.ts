import { DUNGEONS } from './dungeons';
import { RARITY } from './heroes';
import { REWARD_NAME } from './rewards';
import { PICKUP_LEVEL } from './summon';

/** 화면에 아이콘으로 나오는 재화와 아이템 */
export type ItemId =
  | 'gold' | 'dia' | 'box' | 'ticket' | 'stone' | 'scroll' | 'memory' | 'key' | 'exp' | 'haste' | 'guildCoin'
  | 'pickup' | 'duel' | 'essence' | 'mileage' | 'crate' | 'pickSR' | 'pickSSR' | 'pickUR';

export interface ItemInfo {
  name: string;
  /** 카드의 이름과 그림 칸을 물들이는 색 */
  color: string;
  /** 어디에 쓰는지 */
  use: string;
  /** 어디서 얻는지. 지금 얻을 곳이 없으면 비운다 */
  from: readonly string[];
}

const N = REWARD_NAME;

/** 아이콘에 손을 대거나 마우스를 올리면 뜨는 아이템 카드의 내용. 이름은 보상 이름표(`REWARD_NAME`)와 같은 것을 쓴다. */
export const ITEMS: Record<ItemId, ItemInfo> = {
  gold: { name: N.kills, color: '#ffc940', use: '엽전 단련, 장비 강화, 화로 승급에 씁니다.', from: ['요괴 처치', '방치 보상', DUNGEONS.golem.name] },
  dia: { name: N.dia, color: '#ff6b88', use: '동료 소환과 상점에서 쓰고, 화로 승급을 바로 끝낼 수 있습니다.', from: ['보스 토벌', '임무', '업적', '출석', '접속 보상'] },
  box: { name: N.box, color: '#ff8a5c', use: '홈에서 열면 장비가 나옵니다.', from: ['요괴 처치', '무료 보급', DUNGEONS.ruins.name] },
  ticket: { name: N.ticket, color: '#c3a2ff', use: '상시 소환을 여의주 없이 한 번 합니다.', from: ['보스 토벌', '임무', '방치 보상', '결투장', '접속 보상'] },
  stone: { name: N.stone, color: '#a4d6ec', use: '출격 슬롯의 장비를 강화합니다.', from: ['요괴 처치', '방치 보상', DUNGEONS.ruins.name] },
  scroll: { name: N.scroll, color: '#f0d9a4', use: '성장 탭의 병법 연구에 씁니다.', from: ['요괴 처치', '방치 보상', DUNGEONS.brazier.name] },
  memory: { name: N.memory, color: '#8fecd6', use: '신물을 강화합니다.', from: ['중보스', '챕터 보스', '일일던전'] },
  key: { name: N.key, color: '#f0c368', use: '일일던전에서 이기거나 소탕할 때 하나씩 씁니다.', from: ['던전마다 매일 3개', '상점'] },
  exp: { name: '경험치', color: '#8fd2f5', use: '가득 차면 내 레벨이 오르고 기본 능력치가 커집니다.', from: ['요괴 처치', '방치 보상'] },
  haste: { name: N.haste, color: '#ffe08a', use: '한 장이 화로 승급 시간을 5분 줄입니다.', from: ['일일던전', '활약도 보따리', '암시장', '문파'] },
  guildCoin: { name: N.guildCoin, color: '#2ce6d8', use: '문파 기술을 익히고 문파 상점에서 씁니다.', from: ['문파 출석', '기부', '토벌전'] },
  pickup: { name: N.pickup, color: '#ff8a5c', use: `픽업 소환을 여의주 없이 한 번 합니다. 픽업 소환은 소환 레벨 ${PICKUP_LEVEL}에 열립니다.`, from: ['암시장', '교환소', '문파 상점', '특가'] },
  duel: { name: N.coin, color: '#f0a873', use: '상점의 교환소에서 씁니다.', from: ['결투장'] },
  essence: { name: N.essence, color: '#cdb6ff', use: '상점의 교환소에서 씁니다.', from: ['★6 이상 승급', '★20 동료의 남는 조각'] },
  mileage: { name: '소환 마일리지', color: '#c9b6ff', use: '모으면 원하는 등급의 동료를 확정으로 부릅니다.', from: ['상시 소환 1회에 1점'] },
  crate: { name: '나무 궤', color: '#e0a866', use: '도깨비 장터에서 물건과 바꿉니다. 장이 걷히면 하나가 여의주 2개로 바뀝니다.', from: ['무료 보급', '요괴 처치', '보스 도전', '일일던전', '토벌전', '결투장'] },
  pickSR: { name: N.pickSR, color: RARITY.SR.color, use: 'SR 동료 한 명을 확정으로 부릅니다.', from: ['7일 출석', '소환 레벨 보상', '도깨비 장터'] },
  pickSSR: { name: N.pickSSR, color: RARITY.SSR.color, use: 'SSR 동료 한 명을 확정으로 부릅니다.', from: ['소환 레벨 보상'] },
  pickUR: { name: N.pickUR, color: RARITY.UR.color, use: 'UR 동료 한 명을 확정으로 부릅니다.', from: [] },
};
