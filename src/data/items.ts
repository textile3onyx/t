import { DUNGEONS } from './dungeons';
import { REWARD_NAME } from './rewards';

/** 화면에 아이콘으로 나오는 재화와 아이템 */
export type ItemId =
  | 'gold' | 'dia' | 'box' | 'ticket' | 'stone' | 'scroll' | 'memory' | 'key' | 'exp' | 'haste' | 'guildCoin'
  | 'pickup' | 'duel' | 'essence' | 'mileage' | 'pickSR' | 'pickSSR' | 'pickUR';

export interface ItemInfo {
  name: string;
  /** 어디에 쓰는지 */
  use: string;
  /** 어디서 얻는지. 지금 얻을 곳이 없으면 비운다 */
  from?: string;
}

const N = REWARD_NAME;

/** 아이콘에 손을 대거나 마우스를 올리면 뜨는 설명. 이름은 보상 이름표(`REWARD_NAME`)와 같은 것을 쓴다. */
export const ITEMS: Record<ItemId, ItemInfo> = {
  gold: { name: N.kills, use: '엽전 단련, 장비 강화, 화로 승급에 씁니다.', from: `요괴 처치, 방치 보상, ${DUNGEONS.golem.name}` },
  dia: { name: N.dia, use: '동료 소환과 상점에서 쓰고, 화로 승급을 바로 끝낼 수 있습니다.', from: '보스 토벌, 임무, 업적, 출석' },
  box: { name: N.box, use: '벼리기 탭에서 열면 장비가 나옵니다.', from: `요괴 처치, 무료 보급, ${DUNGEONS.ruins.name}` },
  ticket: { name: N.ticket, use: '상시 소환을 여의주 없이 한 번 합니다.', from: '보스 토벌, 임무, 방치 보상, 결투장' },
  stone: { name: N.stone, use: '출격 슬롯의 장비를 강화합니다.', from: `요괴 처치, 방치 보상, ${DUNGEONS.ruins.name}` },
  scroll: { name: N.scroll, use: '성장 탭의 병법 연구에 씁니다.', from: `요괴 처치, 방치 보상, ${DUNGEONS.brazier.name}` },
  memory: { name: N.memory, use: '신물을 강화합니다.', from: '중보스와 챕터 보스, 일일던전' },
  key: { name: N.key, use: '일일던전에서 이기거나 소탕할 때 하나씩 씁니다.', from: '던전마다 매일 3개 충전, 상점' },
  exp: { name: '경험치', use: '가득 차면 내 레벨이 오르고 기본 능력치가 커집니다.', from: '요괴 처치, 방치 보상' },
  haste: { name: N.haste, use: '한 장이 화로 승급 시간을 5분 줄입니다.', from: '일일던전, 활약도 보따리, 암시장, 문파' },
  guildCoin: { name: N.guildCoin, use: '문파 기술을 익히고 문파 상점에서 씁니다.', from: '문파 출석, 기부, 토벌전' },
  pickup: { name: N.pickup, use: '픽업 소환을 여의주 없이 한 번 합니다.', from: '암시장, 교환소, 문파 상점, 특가' },
  duel: { name: N.coin, use: '상점의 교환소에서 씁니다.', from: '결투장' },
  essence: { name: N.essence, use: '상점의 교환소에서 씁니다.', from: '★5 동료의 남는 조각을 교환소에서 바꿉니다' },
  mileage: { name: '소환 마일리지', use: '모으면 원하는 등급의 동료를 확정으로 부릅니다.', from: '상시 소환 1회에 1점' },
  pickSR: { name: N.pickSR, use: 'SR 동료 한 명을 확정으로 부릅니다.', from: '7일 출석, 소환 레벨 보상' },
  pickSSR: { name: N.pickSSR, use: 'SSR 동료 한 명을 확정으로 부릅니다.', from: '소환 레벨 보상' },
  pickUR: { name: N.pickUR, use: 'UR 동료 한 명을 확정으로 부릅니다.' },
};
