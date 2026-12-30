import { mergeRewards, type Reward, type RewardKey } from './rewards';

/** 특가의 정가. 상점에서 같은 물건을 살 때 드는 레드 다이아로 환산한다(1개당). */
export const DIA_VALUE: Partial<Record<RewardKey, number>> = {
  kills: 0.15, dia: 1, ticket: 100, box: 12, stone: 3, scroll: 7.5, haste: 13, pickup: 150, relicTicket: 200, key: 150, memory: 20, pickSR: 3000,
};

export function rewardValue(r: Reward): number {
  let sum = 0;
  for (const k of Object.keys(r) as RewardKey[]) sum += (DIA_VALUE[k] ?? 0) * (r[k] ?? 0);
  return Math.round(sum);
}

export type OfferKind = 'chapter' | 'firstSR' | 'firstSSR' | 'firstUR' | 'anvil4' | 'anvil7' | 'anvil10' | 'stuck' | 'rank' | 'guild';

export interface OfferDef {
  kind: OfferKind;
  name: string;
  line: string;
  color: string;
  /** level은 챕터 번호나 계급 번호. 나머지는 1 */
  reward: (level: number) => Reward;
  /** 정가 ÷ 판매가 */
  ratio: number;
}

const up = (n: number, level: number, step: number, max: number) => Math.min(max, Math.round(n + (level - 1) * step));

/** 조건을 처음 채운 순간 한 번 뜨고 두 시간 뒤에 사라진다. */
export const OFFERS: Record<OfferKind, OfferDef> = {
  chapter: {
    kind: 'chapter', name: '토벌대장의 전리품', line: '챕터 보스가 지키던 수레가 통째로 남았습니다.', color: '#ffb347', ratio: 8,
    reward: (c) => ({ pickup: up(3, c, 1, 8), box: up(15, c, 5, 50), haste: up(6, c, 2, 20) }),
  },
  firstSR: {
    kind: 'firstSR', name: '영웅의 첫 봉급', line: '이름난 용병이 합류했습니다. 먹이고 입힐 물자가 필요합니다.', color: '#b583ea', ratio: 10,
    reward: () => ({ ticket: 6, stone: 40, box: 15 }),
  },
  firstSSR: {
    kind: 'firstSSR', name: '전설을 맞는 연회', line: '전설이 문을 두드린 날에만 여는 창고입니다.', color: '#f0b849', ratio: 10,
    reward: () => ({ pickup: 8, ticket: 10, stone: 80 }),
  },
  firstUR: {
    kind: 'firstUR', name: '신화의 봉헌물', line: '왕국 전체가 소식을 듣고 보내온 공물입니다.', color: '#ff5d5d', ratio: 12,
    reward: () => ({ pickup: 15, relicTicket: 5, box: 60, haste: 20 }),
  },
  anvil4: {
    kind: 'anvil4', name: '뜨거운 모루 보급', line: '영웅 등급이 열렸습니다. 불이 식기 전에 두드리세요.', color: '#ff8a4a', ratio: 9,
    reward: () => ({ box: 35, haste: 10, stone: 30 }),
  },
  anvil7: {
    kind: 'anvil7', name: '장인의 밤샘 작업', line: '전설 등급을 노리는 대장장이에게 풀무와 상자를 보냅니다.', color: '#ff8a4a', ratio: 10,
    reward: () => ({ box: 60, haste: 24, stone: 60 }),
  },
  anvil10: {
    kind: 'anvil10', name: '신화를 두드리는 자', line: '신화 등급에 손이 닿았습니다. 마지막 망치질까지 책임집니다.', color: '#ff5d5d', ratio: 12,
    reward: () => ({ box: 120, haste: 48, stone: 120 }),
  },
  stuck: {
    kind: 'stuck', name: '벽 앞의 지원 보급', line: '세 번 연달아 쓰러졌습니다. 후방에서 물자를 보냈습니다.', color: '#7fd0ff', ratio: 8,
    reward: () => ({ kills: 150, box: 12, stone: 20 }),
  },
  rank: {
    kind: 'rank', name: '서임 축하 하사품', line: '새 계급에 어울리는 장비를 갖추라는 하사품입니다.', color: '#a9e88a', ratio: 9,
    reward: (r) => ({ box: up(20, r, 5, 50), stone: up(30, r, 15, 120), ticket: up(3, r, 1, 8) }),
  },
  guild: {
    kind: 'guild', name: '입단 환영 꾸러미', line: '새 단원에게만 열어 주는 기사단 창고입니다.', color: '#79d6c4', ratio: 9,
    reward: () => ({ box: 20, haste: 8, ticket: 4 }),
  },
};

export const OFFER_KINDS = Object.keys(OFFERS) as OfferKind[];
/** 특가가 유지되는 시간(ms)과 한 번에 띄워 두는 최대 개수 */
export const OFFER_LIFE = 2 * 3600 * 1000;
export const OFFER_MAX = 4;
/** 하루에 쓸 수 있는 무료 광고 시청 티켓 */
export const AD_TICKETS = 2;
export const AD_SECONDS = 3;
/** 보스에게 연달아 이만큼 지면 지원 보급이 뜬다. 하루 한 번 */
export const STUCK_LOSSES = 3;

export interface OfferView {
  def: OfferDef;
  reward: Reward;
  value: number;
  price: number;
  /** 효율(%). 정가 ÷ 판매가 × 100 */
  rate: number;
}

/** id는 `종류:단계` */
export function offerView(id: string): OfferView | null {
  const [kind, level] = id.split(':');
  const def = OFFERS[kind as OfferKind];
  if (!def) return null;
  const reward = mergeRewards([def.reward(Math.max(1, Number(level) || 1))]);
  const value = rewardValue(reward);
  const price = Math.max(1, Math.floor(value / def.ratio));
  // 값을 내림하므로 실제 효율은 언제나 표시한 값 이상이다.
  return { def, reward, value, price, rate: def.ratio * 100 };
}

// ── 가상 광고 ───────────────────────────────────────────────
/** 화면 속 세계의 광고. 실제 상품이나 회사는 나오지 않는다. */
export const ADS: readonly { title: string; line: string; tag: string }[] = [
  { title: '칠칠맞은 대장간', line: '망치를 놓쳐도 웃으며 다시 만들어 드립니다.', tag: '성벽 남문 앞 · 해 뜰 때부터' },
  { title: '허수아비 대여소', line: '밤새 대신 서 있습니다. 까마귀는 별도 문의.', tag: '보초 근무자 우대' },
  { title: '잿물 온천', line: '골렘도 들어갈 수 있는 큰 탕이 새로 열렸습니다.', tag: '갑옷은 벗고 입장해 주세요' },
  { title: '늑대단 이삿짐', line: '성이 무너지기 전에 부르세요. 무너진 뒤는 두 배.', tag: '계단 추가 요금 없음' },
];
