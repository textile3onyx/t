import type { Reward } from './rewards';
import { stageLabel } from './stages';

/** 숙제와 업적이 세는 행동. 누적·일일·주간 세 벌로 함께 쌓인다. */
export const COUNTER_IDS = [
  'kill', 'boss', 'challenge', 'growth', 'spend', 'forge', 'enhance', 'summon', 'star', 'tactic', 'dungeon', 'raid', 'arena', 'supply', 'full',
  'earnGold', 'earnBox', 'free', 'online',
] as const;
export type CounterId = (typeof COUNTER_IDS)[number];
export type Counts = Partial<Record<CounterId, number>>;

export interface QuestDef {
  id: string;
  name: string;
  counter: CounterId;
  target: number;
  points: number;
  reward: Reward;
  /** 바로가기 목적지 */
  go: GuideGo;
  /** 이 기능이 열려야 할 수 있다 */
  need?: 'summon' | 'dungeon' | 'arena' | 'tactic';
}

export type GuideGo =
  | 'battle' | 'growth' | 'forge' | 'enhance' | 'summon' | 'hero' | 'party' | 'dungeon' | 'raid' | 'arena' | 'tactic' | 'attend' | 'rank' | 'anvil' | 'quest' | 'shop';

/** 일일 8종. 던전이 잠겨 있어도 활약도 100을 채울 수 있게 합을 130으로 둔다. */
export const DAILY_QUESTS: readonly QuestDef[] = [
  { id: 'd1', name: '요괴 300마리 처치', counter: 'kill', target: 300, points: 20, reward: { kills: 60, dia: 20 }, go: 'battle' },
  { id: 'd2', name: '엽전 단련 30레벨', counter: 'growth', target: 30, points: 20, reward: { kills: 60, dia: 20 }, go: 'growth' },
  { id: 'd3', name: '신기 제작 20회', counter: 'forge', target: 20, points: 15, reward: { box: 8, dia: 20 }, go: 'forge' },
  { id: 'd4', name: '동료 소환 10회', counter: 'summon', target: 10, points: 15, reward: { ticket: 3 }, go: 'summon' },
  { id: 'd5', name: '장비 강화 5회', counter: 'enhance', target: 5, points: 15, reward: { stone: 12, dia: 10 }, go: 'enhance' },
  { id: 'd6', name: '보스 도전 3회', counter: 'challenge', target: 3, points: 15, reward: { kills: 40, haste: 1 }, go: 'battle' },
  { id: 'd7', name: '무료 보급 보따리 받기', counter: 'supply', target: 1, points: 10, reward: { dia: 30 }, go: 'attend' },
  { id: 'd8', name: '일일 던전 2회 클리어', counter: 'dungeon', target: 2, points: 20, reward: { haste: 2, dia: 30 }, go: 'dungeon', need: 'dungeon' },
];

export const WEEKLY_QUESTS: readonly QuestDef[] = [
  { id: 'w1', name: '요괴 4,000마리 처치', counter: 'kill', target: 4000, points: 20, reward: { kills: 600, dia: 150 }, go: 'battle' },
  { id: 'w2', name: '엽전 단련 300레벨', counter: 'growth', target: 300, points: 20, reward: { kills: 600, dia: 150 }, go: 'growth' },
  { id: 'w3', name: '신기 제작 250회', counter: 'forge', target: 250, points: 20, reward: { box: 50, haste: 5 }, go: 'forge' },
  { id: 'w4', name: '동료 소환 100회', counter: 'summon', target: 100, points: 20, reward: { ticket: 15 }, go: 'summon' },
  { id: 'w5', name: '일일 활약도 100점 4회', counter: 'full', target: 4, points: 20, reward: { dia: 400 }, go: 'quest' },
  { id: 'w6', name: '일일 던전 15회 클리어', counter: 'dungeon', target: 15, points: 20, reward: { haste: 8, memory: 10 }, go: 'dungeon', need: 'dungeon' },
];

export const CHEST_POINTS: readonly number[] = [20, 40, 60, 80, 100];
export const DAILY_CHESTS: readonly Reward[] = [
  { box: 5, kills: 40 }, { stone: 15, haste: 2 }, { ticket: 3, kills: 60 }, { box: 12, dia: 50, haste: 1 }, { ticket: 5, dia: 100, haste: 3 },
];
export const WEEKLY_CHESTS: readonly Reward[] = [
  { box: 25 }, { haste: 6, stone: 60 }, { ticket: 10 }, { dia: 300 }, { ticket: 20, dia: 500 },
];

// ── 업적: 단계가 끝없이 늘어난다 ─────────────────────────────
export interface AchievementDef {
  id: string;
  name: string;
  /** 'stage'·'hero'·'level'·'bond'·'trophy'는 누적 횟수가 아니라 현재 상태를 읽는다 */
  source: CounterId | 'stage' | 'hero' | 'level' | 'bond' | 'trophy';
  base: number;
  growth: number;
  step?: number;
  /** 목표가 한 번에 늘어나는 폭의 상한. 넘은 뒤로는 이만큼씩만 늘어 오래 하는 유저도 꾸준히 받는다. */
  cap?: number;
  reward: Reward;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  { id: 'kill', name: '요괴 처치', source: 'kill', base: 100, growth: 1.7, cap: 20000, reward: { dia: 30 } },
  { id: 'boss', name: '보스 처치', source: 'boss', base: 5, growth: 1, step: 5, reward: { dia: 40, box: 3 } },
  { id: 'stage', name: '스테이지 클리어', source: 'stage', base: 10, growth: 1, step: 10, reward: { dia: 100, ticket: 5 } },
  { id: 'level', name: '유저 레벨 달성', source: 'level', base: 10, growth: 1, step: 5, reward: { dia: 50 } },
  { id: 'growth', name: '엽전 단련 레벨', source: 'growth', base: 50, growth: 1.6, reward: { dia: 30 } },
  { id: 'spend', name: '엽전 소비', source: 'spend', base: 5000, growth: 4, reward: { dia: 30 } },
  { id: 'forge', name: '신기 제작', source: 'forge', base: 30, growth: 1.7, cap: 1000, reward: { dia: 30, haste: 1 } },
  { id: 'enhance', name: '장비 강화', source: 'enhance', base: 15, growth: 1.7, reward: { stone: 20, dia: 20 } },
  { id: 'summon', name: '동료 소환', source: 'summon', base: 30, growth: 1.8, reward: { ticket: 5 } },
  { id: 'hero', name: '동료 수집', source: 'hero', base: 5, growth: 1, step: 4, reward: { dia: 100 } },
  { id: 'star', name: '영웅 승급', source: 'star', base: 3, growth: 1, step: 4, reward: { ticket: 3, dia: 30 } },
  { id: 'bond', name: '인연 레벨 합계', source: 'bond', base: 1, growth: 1, step: 2, reward: { dia: 60, ticket: 2 } },
  { id: 'trophy', name: '트로피 신물 수집', source: 'trophy', base: 1, growth: 1, step: 2, reward: { memory: 12, dia: 60 } },
  { id: 'dungeon', name: '던전 클리어', source: 'dungeon', base: 5, growth: 1.8, reward: { dia: 50, haste: 1 } },
  { id: 'raid', name: '문파 토벌전', source: 'raid', base: 4, growth: 1.6, reward: { memory: 8, guildCoin: 40 } },
  { id: 'arena', name: '결투장 참가', source: 'arena', base: 5, growth: 1.6, reward: { dia: 60 } },
];

/** 유효 숫자 두 자리로 깔끔하게 반올림한다. */
function tidy(n: number): number {
  if (n < 100) return Math.round(n);
  const unit = Math.pow(10, Math.floor(Math.log10(n)) - 1);
  return Math.round(n / unit) * unit;
}

/** tier번째(0부터) 업적의 목표치 */
export function achievementTarget(def: AchievementDef, tier: number): number {
  if (def.step) return def.base + def.step * tier;
  const curve = (n: number) => tidy(Math.min(1e290, def.base * Math.pow(def.growth, n)));
  if (!def.cap) return curve(tier);
  const turn = Math.max(0, Math.ceil(Math.log(def.cap / (def.base * (def.growth - 1))) / Math.log(def.growth)));
  return tier <= turn ? curve(tier) : curve(turn) + def.cap * (tier - turn);
}

// ── 스테이지 패스 ───────────────────────────────────────────
export const PASS_LENGTH = 100;
const PASS_CYCLE: readonly Reward[] = [
  { box: 6 }, { dia: 60 }, { stone: 15 }, { ticket: 3 }, { dia: 100, haste: 2 },
];

/** i번째(0부터) 패스 칸: 두 스테이지마다 하나, 다섯 칸마다 큰 보상 */
export function passStep(i: number): { stage: number; reward: Reward; big: boolean } {
  const big = i % 5 === 4;
  const base = PASS_CYCLE[i % 5] ?? {};
  const loop = 1 + Math.floor(i / 10) * 0.5;
  const reward = Object.fromEntries(Object.entries(base).map(([k, v]) => [k, Math.round((v as number) * loop)])) as Reward;
  return { stage: (i + 1) * 2, reward, big };
}

// ── 접속 보상과 처치 보상 ─────────────────────────────────────
export type TrackId = 'online' | 'hunt';
export interface TrackStep { at: number; reward: Reward }

/**
 * 하루 동안 쌓은 만큼 한 칸씩 여는 보상. 현지 자정에 비운다.
 * - 접속 보상: 게임 화면을 켜 둔 시간(초). 짧게 끝나는 이벤트라서 3시간이면 모두 받는다.
 * - 처치 보상: 잡은 요괴 수. 2배속 중간 효율(막히는 날까지 쳐서 시간당 2,000마리 안팎)로 5시간쯤에 모두 받는다. 엽전(`kills`)은 지금 스테이지를 따라 커진다.
 */
export const TRACKS: Record<TrackId, { name: string; counter: CounterId; steps: readonly TrackStep[] }> = {
  online: {
    name: '접속 보상', counter: 'online',
    steps: [
      { at: 600, reward: { dia: 10, box: 5 } },
      { at: 1800, reward: { dia: 20, ticket: 1 } },
      { at: 3600, reward: { dia: 40, haste: 1 } },
      { at: 7200, reward: { dia: 80, ticket: 1, haste: 1 } },
      { at: 10800, reward: { dia: 120, ticket: 3 } },
    ],
  },
  hunt: {
    name: '처치 보상', counter: 'kill',
    steps: [
      { at: 500, reward: { dia: 10, kills: 20 } },
      { at: 1500, reward: { dia: 20, kills: 50 } },
      { at: 3000, reward: { dia: 40, ticket: 1, kills: 100 } },
      { at: 5000, reward: { dia: 70, ticket: 1, kills: 180 } },
      { at: 7500, reward: { dia: 120, ticket: 2, kills: 300 } },
      { at: 10000, reward: { dia: 200, ticket: 4, kills: 500 } },
    ],
  },
};
export const TRACK_IDS = ['online', 'hunt'] as const satisfies readonly TrackId[];

// ── 7일 출석과 무료 보급 ──────────────────────────────────────
export const ATTENDANCE: readonly Reward[] = [
  { box: 15 }, { ticket: 5 }, { dia: 200 }, { haste: 6 }, { box: 30 }, { dia: 300 }, { pickSR: 1 },
];
export const SUPPLY: Reward = { box: 10, kills: 120, ticket: 2, dia: 50 };

// ── 길잡이 임무 ────────────────────────────────────────────
/** push는 '스테이지 돌파 또는 보스 도전 n회'다. 벽에 막혀도 길잡이가 멈추지 않는다. */
export type GuideKind = CounterId | 'stage' | 'atk' | 'hp' | 'party' | 'anvil' | 'rank' | 'push';

export interface GuideQuest {
  index: number;
  kind: GuideKind;
  /** 누적형은 시작 시점(base)부터 센 횟수, 상태형은 도달해야 하는 값 */
  target: number;
  base: number;
  reward: Reward;
  /** push가 넘어야 하는 스테이지 */
  stage?: number;
}

/** first: 이 행동을 처음 배우는 임무. 튜토리얼에서 먼저 해 본 것도 센다. */
type Script = { kind: GuideKind; target: number; reward: Reward; first?: boolean };

/**
 * 처음 만나는 콘텐츠를 차례로 짚어 주는 고정 구간. 이후는 makeGuide가 끝없이 만든다.
 * 15·30번째를 끝내면 스테이지와 상관없이 출격 슬롯이 하나씩 열리므로, 30번째까지는 벽(1-10)을 넘지 않아도 할 수 있는 일로만 채운다.
 */
export const GUIDE_SCRIPT: readonly Script[] = [
  { first: true, kind: 'kill', target: 3, reward: { kills: 2 } },
  { kind: 'stage', target: 1, reward: { kills: 3 } },
  { kind: 'stage', target: 2, reward: { kills: 5 } },
  { kind: 'atk', target: 3, reward: { kills: 4 } },
  { kind: 'hp', target: 3, reward: { kills: 4 } },
  { kind: 'stage', target: 3, reward: { kills: 6 } },
  { kind: 'growth', target: 8, reward: { kills: 8 } },
  { kind: 'stage', target: 4, reward: { kills: 6 } },
  { first: true, kind: 'forge', target: 3, reward: { box: 3 } },
  { kind: 'kill', target: 30, reward: { box: 3 } },
  { kind: 'forge', target: 5, reward: { stone: 6 } },
  { first: true, kind: 'enhance', target: 2, reward: { box: 3 } },
  { kind: 'stage', target: 5, reward: { box: 4, dia: 30 } },
  { kind: 'growth', target: 12, reward: { kills: 15 } },
  { kind: 'kill', target: 40, reward: { box: 3, dia: 20 } },
  // ── #15: 2번 슬롯 ──
  { kind: 'stage', target: 6, reward: { kills: 10 } },
  { kind: 'stage', target: 7, reward: { dia: 50 } },
  { first: true, kind: 'summon', target: 10, reward: { kills: 15 } },
  { kind: 'party', target: 2, reward: { box: 5 } },
  { kind: 'kill', target: 60, reward: { stone: 8 } },
  { kind: 'stage', target: 8, reward: { kills: 20 } },
  { first: true, kind: 'free', target: 1, reward: { stone: 6 } },
  { kind: 'forge', target: 8, reward: { kills: 20 } },
  { kind: 'atk', target: 30, reward: { box: 6 } },
  { kind: 'enhance', target: 5, reward: { dia: 50 } },
  { kind: 'anvil', target: 2, reward: { haste: 2, box: 5 } },
  { kind: 'kill', target: 150, reward: { stone: 10 } },
  { kind: 'hp', target: 40, reward: { box: 6 } },
  { kind: 'forge', target: 15, reward: { kills: 40 } },
  { kind: 'enhance', target: 8, reward: { dia: 50, box: 5 } },
  // ── #30: 3번 슬롯 ──
  { kind: 'stage', target: 10, reward: { ticket: 5, dia: 100 } },
  { first: true, kind: 'supply', target: 1, reward: { dia: 50 } },
  { kind: 'party', target: 3, reward: { box: 8 } },
  { kind: 'stage', target: 11, reward: { kills: 40, dia: 30 } },
  { kind: 'rank', target: 1, reward: { ticket: 5, dia: 100 } },
];

export interface GuideContext {
  stage: number;
  counters: Counts;
  unlocked: readonly string[];
  keys: number;
  tries: number;
  /** 오늘 남은 토벌전 횟수. 문파가 없으면 0 */
  raids: number;
}

const STATE_KINDS: ReadonlySet<GuideKind> = new Set<GuideKind>(['stage', 'atk', 'hp', 'party', 'anvil', 'rank', 'push']);
export const isStateKind = (kind: GuideKind): boolean => STATE_KINDS.has(kind);

/** index번째 길잡이 임무. 고정 구간이 끝나면 여덟 가지 할 일이 조금씩 커지며 되풀이된다. */
export function makeGuide(index: number, ctx: GuideContext): GuideQuest {
  const from = (kind: GuideKind) => (isStateKind(kind) ? 0 : (ctx.counters[kind as CounterId] ?? 0));
  const script = GUIDE_SCRIPT[index];
  if (script) return { index, kind: script.kind, target: script.target, reward: script.reward, base: script.first ? 0 : from(script.kind) };
  const n = index - GUIDE_SCRIPT.length;
  const loop = Math.floor(n / 8);
  const open = (id: string) => ctx.unlocked.includes(id);
  const build = (kind: GuideKind, target: number, reward: Reward): GuideQuest => ({ index, kind, target, base: from(kind), reward });
  const kill = () => build('kill', Math.min(200, 50 + loop * 5), { kills: 40, dia: 10 });
  switch (n % 8) {
    case 0:
      return kill();
    case 1:
      return build('growth', Math.min(60, 10 + loop * 2), { ticket: 4, dia: 10 });
    case 2:
      return build('forge', Math.min(40, 8 + loop), { stone: Math.min(60, 10 + loop), dia: 10 });
    case 3:
      return { index, kind: 'push', target: 5, base: ctx.counters.challenge ?? 0, stage: ctx.stage, reward: { ticket: 4, kills: 60 } };
    case 4:
      return open('summon') ? build('summon', 10, { box: 6, dia: 10 }) : kill();
    case 5:
      return build('enhance', Math.min(10, 3 + Math.floor(loop / 3)), { box: 6, haste: 1 });
    case 6:
      return open('dungeon') && ctx.keys > 0 ? build('dungeon', 1, { dia: 30, haste: 1 }) : kill();
    default:
      if (open('arena') && ctx.tries > 0 && loop % 3 === 0) return build('arena', 1, { dia: 40 });
      if (ctx.raids > 0 && loop % 3 === 1) return build('raid', 1, { dia: 30, memory: 4 });
      if (open('tactic')) return build('tactic', 1, { scroll: 6, dia: 10 });
      return kill();
  }
}

const GUIDE_TEXT: Record<GuideKind, (n: number) => string> = {
  kill: (n) => `요괴 ${n}마리 처치`,
  boss: (n) => `보스 ${n}마리 처치`,
  challenge: (n) => `보스 ${n}회 도전`,
  growth: (n) => `엽전 단련 ${n}레벨 올리기`,
  spend: (n) => `엽전 ${n} 쓰기`,
  forge: (n) => `신기 제작 ${n}회`,
  enhance: (n) => `장비 강화 ${n}회`,
  summon: (n) => `동료 소환 ${n}회`,
  star: (n) => `영웅 승급 ${n}회`,
  tactic: (n) => `병법 연구 ${n}회`,
  dungeon: (n) => `일일 던전 ${n}회 클리어`,
  raid: (n) => `문파 토벌전 ${n}회 참가`,
  arena: (n) => `결투장 ${n}회 참가`,
  supply: () => '출석부에서 무료 보급 받기',
  free: () => '상점에서 무료 보급 받기',
  online: (n) => `게임 ${Math.round(n / 60)}분 켜 두기`,
  full: (n) => `활약도 100점 ${n}회`,
  earnGold: (n) => `엽전 ${n} 획득`,
  earnBox: (n) => `보따리 ${n}개 획득`,
  stage: (n) => `스테이지 ${stageLabel(n)} 클리어`,
  atk: (n) => `공격력 단련 Lv.${n}`,
  hp: (n) => `생명력 단련 Lv.${n}`,
  party: (n) => `출격 인원 ${n}명 채우기`,
  anvil: (n) => `화로 Lv.${n} 달성`,
  rank: () => '승급 시험 통과하기',
  push: (n) => `보스 ${n}회 도전`,
};

export function guideText(q: Pick<GuideQuest, 'kind' | 'target' | 'stage'>): string {
  if (q.kind === 'push') return `${stageLabel(q.stage ?? 1)} 돌파 또는 보스 ${q.target}회 도전`;
  return GUIDE_TEXT[q.kind](q.target);
}

export const GUIDE_GO: Record<GuideKind, GuideGo> = {
  kill: 'battle', boss: 'battle', challenge: 'battle', growth: 'growth', spend: 'growth', forge: 'forge', enhance: 'enhance', summon: 'summon',
  star: 'hero', tactic: 'tactic', dungeon: 'dungeon', raid: 'raid', arena: 'arena', supply: 'attend', full: 'quest', earnGold: 'battle',
  earnBox: 'battle', stage: 'battle', atk: 'growth', hp: 'growth', party: 'party', anvil: 'anvil', rank: 'rank', push: 'battle', free: 'shop', online: 'attend',
};
