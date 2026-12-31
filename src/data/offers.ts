import { mergeRewards, type Reward, type RewardKey } from './rewards';

/** 특가의 정가. 상점에서 같은 물건을 살 때 드는 여의주로 환산한다(1개당). */
export const DIA_VALUE: Partial<Record<RewardKey, number>> = {
  kills: 0.15, dia: 1, ticket: 100, box: 12, stone: 3, scroll: 7.5, haste: 13, pickup: 150, key: 150, memory: 20, pickSR: 3000,
};

export function rewardValue(r: Reward): number {
  let sum = 0;
  for (const k of Object.keys(r) as RewardKey[]) sum += (DIA_VALUE[k] ?? 0) * (r[k] ?? 0);
  return Math.round(sum);
}

export type OfferKind = 'chapter' | 'wall' | 'firstSSR' | 'firstUR' | 'anvil5';

/** 같은 챕터 보스에게 이만큼 연속으로 지면 막힘 특가가 켜진다. */
export const WALL_LOSSES = 3;

export interface OfferDef {
  kind: OfferKind;
  name: string;
  line: string;
  color: string;
  /** level은 챕터 번호. 나머지는 1 */
  reward: (level: number) => Reward;
  /** 정가 ÷ 판매가 */
  ratio: number;
}

const up = (n: number, level: number, step: number, max: number) => Math.min(max, Math.round(n + (level - 1) * step));

/** 조건을 처음 채운 순간 전투 화면 옆 아이콘에 불이 들어오고 두 시간 뒤에 사라진다. 창은 스스로 뜨지 않는다. */
export const OFFERS: Record<OfferKind, OfferDef> = {
  chapter: {
    kind: 'chapter', name: '토벌대장의 전리품', line: '챕터 보스가 지키던 수레가 통째로 남았습니다.', color: '#ffb347', ratio: 8,
    reward: (c) => ({ pickup: up(3, c, 1, 8), box: up(15, c, 5, 50), haste: up(6, c, 2, 20) }),
  },
  // 양을 두 배로 늘리면 2-10이 목표보다 빨리 뚫린다. 벽을 넘겨 주는 것이 아니라 거드는 정도로 둔다.
  // 막힌 자리에서 바로 쓰는 성장 재화만 담는다. 동료와 소환권은 넣지 않는다. 병법서는 병법이 열린 2챕터부터다.
  wall: {
    kind: 'wall', name: '벽 앞의 보급 수레', line: '세 번 막힌 문 앞으로 대장간 식구들이 수레를 끌고 왔습니다.', color: '#2ce6d8', ratio: 10,
    reward: (c) => ({ stone: up(30, c, 20, 200), box: up(8, c, 5, 40), haste: up(3, c, 2, 12), ...(c > 1 ? { scroll: up(10, c, 5, 50) } : {}) }),
  },
  firstSSR: {
    kind: 'firstSSR', name: '전설을 맞는 연회', line: '전설이 문을 두드린 날에만 여는 창고입니다.', color: '#ffc940', ratio: 10,
    reward: () => ({ pickup: 8, ticket: 10, stone: 80 }),
  },
  firstUR: {
    kind: 'firstUR', name: '신화의 봉헌물', line: '팔도의 도깨비가 소식을 듣고 보내온 공물입니다.', color: '#ff5d5d', ratio: 12,
    reward: () => ({ pickup: 15, memory: 50, box: 60, haste: 20 }),
  },
  anvil5: {
    kind: 'anvil5', name: '장인의 밤샘 작업', line: '여기부터는 몇 시간씩 걸립니다. 풀무와 보따리를 넉넉히 보냅니다.', color: '#ff8a4a', ratio: 10,
    reward: () => ({ box: 45, haste: 18, stone: 50 }),
  },
};

export const OFFER_KINDS = Object.keys(OFFERS) as OfferKind[];
/** 특가가 유지되는 시간(ms)과 한 번에 띄워 두는 최대 개수 */
export const OFFER_LIFE = 2 * 3600 * 1000;
export const OFFER_MAX = 4;
/** 하루에 쓸 수 있는 무료 광고 시청 티켓 */
export const AD_TICKETS = 2;
export const AD_SECONDS = 3;

export interface OfferView {
  def: OfferDef;
  reward: Reward;
  value: number;
  price: number;
  /** 효율(%). 정가 ÷ 판매가 × 100 */
  rate: number;
}

/** id는 `종류:단계`. 픽업 소환이 아직 잠겨 있으면 픽업 소환권 대신 같은 값의 소환권을 담는다. */
export function offerView(id: string, pickup = true): OfferView | null {
  const [kind, level] = id.split(':');
  const def = OFFERS[kind as OfferKind];
  if (!def) return null;
  const base = def.reward(Math.max(1, Number(level) || 1));
  const { pickup: passes = 0, ...rest } = base;
  const reward = mergeRewards(pickup || !passes ? [base] : [rest, { ticket: Math.ceil((passes * (DIA_VALUE.pickup ?? 0)) / (DIA_VALUE.ticket ?? 1)) }]);
  const value = rewardValue(reward);
  const price = Math.max(1, Math.floor(value / def.ratio));
  // 값을 내림하므로 실제 효율은 언제나 표시한 값 이상이다.
  return { def, reward, value, price, rate: def.ratio * 100 };
}

// ── 가상 광고 ───────────────────────────────────────────────
/** 화면 속 세계의 광고. 실제 상품이나 회사는 나오지 않는다. */
export const ADS: readonly { title: string; line: string; tag: string }[] = [
  { title: '칠칠맞은 대장간', line: '방망이를 놓쳐도 웃으며 다시 만들어 드립니다.', tag: '장터 남문 앞 · 해 뜰 때부터' },
  { title: '허수아비 대여소', line: '밤새 대신 서 있습니다. 까마귀는 별도 문의.', tag: '보초 근무자 우대' },
  { title: '잿물 온천', line: '장승도 들어갈 수 있는 큰 탕이 새로 열렸습니다.', tag: '두정갑은 벗고 입장해 주세요' },
  { title: '두꺼비 이삿짐', line: '헌 집 무너지기 전에 부르세요. 무너진 뒤는 두 배.', tag: '계단 추가 요금 없음' },
];
