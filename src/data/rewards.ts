/** 퀘스트·업적·패스·출석·해금이 공통으로 쓰는 보상 꾸러미 */
export interface Reward {
  /** 현재 스테이지 처치 골드의 몇 배인지. 후반에도 골드 보상이 낡지 않는다. */
  kills?: number;
  dia?: number;
  ticket?: number;
  box?: number;
  stone?: number;
  scroll?: number;
  memory?: number;
  haste?: number;
  /** 픽업 소환권, 유물 소환권 */
  pickup?: number;
  relicTicket?: number;
  /** 결투장 주화, 영웅의 정수(교환소) */
  coin?: number;
  essence?: number;
  /** 기사단 주화 */
  guildCoin?: number;
  /** 모든 던전 열쇠 */
  key?: number;
  /** 등급 확정 소환권 */
  pickSR?: number;
  pickSSR?: number;
  pickUR?: number;
}

export const REWARD_KEYS = ['kills', 'dia', 'ticket', 'pickup', 'relicTicket', 'box', 'stone', 'scroll', 'memory', 'haste', 'key', 'coin', 'essence', 'guildCoin', 'pickSR', 'pickSSR', 'pickUR'] as const;
export type RewardKey = (typeof REWARD_KEYS)[number];

export const REWARD_NAME: Record<RewardKey, string> = {
  kills: '골드', dia: '레드 다이아', ticket: '소환권', box: '단조 상자', stone: '강화석', scroll: '병법서', memory: '고대의 기억',
  haste: '단조 가속권', pickup: '픽업 소환권', relicTicket: '유물 소환권', coin: '결투 주화', essence: '영웅의 정수', guildCoin: '기사단 주화', key: '던전 열쇠', pickSR: 'SR 확정권', pickSSR: 'SSR 확정권', pickUR: 'UR 확정권',
};

/** 들어 있는 항목만 순서대로 */
export function rewardEntries(r: Reward): [RewardKey, number][] {
  return REWARD_KEYS.flatMap((k): [RewardKey, number][] => (r[k] ? [[k, r[k]]] : []));
}

export function mergeRewards(list: readonly Reward[]): Reward {
  const out: Reward = {};
  for (const r of list) for (const k of REWARD_KEYS) if (r[k]) out[k] = (out[k] ?? 0) + (r[k] ?? 0);
  return out;
}
