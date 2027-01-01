import { powSafe, safe } from '../lib/math';

export type ThemeId = 'ash' | 'frost' | 'fungal' | 'cathedral' | 'abyss';

export interface ThemeDef {
  id: ThemeId;
  name: string;
  monsters: string[];
  boss: string;
}

/** 10스테이지마다 다음 지역으로, 50스테이지 이후에는 처음부터 다시 순환한다. */
export const THEMES: readonly ThemeDef[] = [
  { id: 'ash', name: '자정 기와거리', monsters: ['ashSlime', 'cinderImp', 'soot'], boss: 'ogre' },
  { id: 'frost', name: '얼음 나루', monsters: ['frostWolf', 'iceWraith', 'frostSlime'], boss: 'drake' },
  { id: 'fungal', name: '독버섯 당산숲', monsters: ['sporeling', 'bogImp', 'mossWolf'], boss: 'treant' },
  { id: 'cathedral', name: '무너진 절터', monsters: ['boneguard', 'husk', 'choirWraith'], boss: 'lich' },
  { id: 'abyss', name: '황천 문턱', monsters: ['voidKnight', 'abyssBat', 'gloom'], boss: 'abyssOgre' },
];

export const STAGES_PER_CHAPTER = 10;

/** 보스를 부르기까지 정리할 웨이브 수. 첫 두 스테이지는 짧게 지나가고 두 번째 지역부터 길어진다. */
export function wavesFor(stage: number): number {
  return stage <= 2 ? 3 : stage <= 5 ? 5 : stage <= STAGES_PER_CHAPTER ? 7 : 10;
}

export function themeOf(stage: number): ThemeDef {
  const chapter = Math.floor((Math.max(1, stage) - 1) / STAGES_PER_CHAPTER);
  return THEMES[chapter % THEMES.length] as ThemeDef;
}

/** 23 → "3-3" */
export function stageLabel(stage: number): string {
  const s = Math.max(1, Math.floor(stage));
  return `${Math.floor((s - 1) / STAGES_PER_CHAPTER) + 1}-${((s - 1) % STAGES_PER_CHAPTER) + 1}`;
}

export type BossTier = 'normal' | 'mid' | 'chapter';

/** X-5는 중보스, X-10은 챕터 보스 */
export function bossTier(stage: number): BossTier {
  const n = stage % STAGES_PER_CHAPTER;
  return n === 0 ? 'chapter' : n === 5 ? 'mid' : 'normal';
}

/** 보스 등급별 배율과 제한 시간(초). 일반 보스를 1로 본다. */
export const BOSS_TIER: Record<BossTier, { name: string; hp: number; atk: number; time: number; size: number }> = {
  normal: { name: '보스', hp: 1, atk: 1, time: 40, size: 1.9 },
  mid: { name: '중보스', hp: 2.3, atk: 2.3, time: 40, size: 2.15 },
  chapter: { name: '챕터 보스', hp: 4, atk: 4, time: 30, size: 2.5 },
};

/**
 * 적 능력치 = 기준값 × early^(min(s, knee)-1) × late^(max(0, s-knee)).
 * 처음 두 지역은 급경사로 단련과 장비 단조를 강요하고, 그 뒤로는 장비와 동료가 따라갈 수 있는 기울기로 눕는다.
 * 보스는 여기에 일반 보스 배율(bossHp·bossAtk)과 BOSS_TIER를 곱한다. 5·10스테이지마다 벽이 생긴다.
 */
export const ENEMY = {
  knee: 15,
  hp: { base: 40, early: 1.366, late: 1.18 },
  atk: { base: 10, early: 1.267, late: 1.14 },
  def: { base: 2, early: 1.236, late: 1.13 },
  bossHp: 10, bossAtk: 1.25, bossDef: 1.2,
} as const;

export interface EnemyScale {
  hp: number;
  atk: number;
  def: number;
}

/** 스테이지 환산 난이도 s(실수 가능)에서의 일반 요괴 기준 능력치. 던전·결투장·토벌전도 이 곡선을 쓴다. */
export function enemyScale(s: number): EnemyScale {
  const n = Math.max(1, s);
  const curve = (c: { base: number; early: number; late: number }) =>
    safe(c.base * powSafe(c.early, Math.min(n, ENEMY.knee) - 1) * powSafe(c.late, Math.max(0, n - ENEMY.knee)));
  return { hp: curve(ENEMY.hp), atk: curve(ENEMY.atk), def: curve(ENEMY.def) };
}

/** 처치 엽전·경험치와 레벨업 요구량의 지수 곡선 */
export const INCOME = {
  gold: { base: 3, growth: 1.15 },
  exp: { base: 4, growth: 1.06 },
  level: { base: 30, growth: 1.1, linear: 20 },
} as const;

/** 처치 1회당 엽전 */
export function killGold(stage: number): number {
  return safe(INCOME.gold.base * powSafe(INCOME.gold.growth, Math.max(0, stage - 1)));
}

export function killExp(stage: number): number {
  return safe(INCOME.exp.base * powSafe(INCOME.exp.growth, Math.max(0, stage - 1)));
}

export function expToNext(level: number): number {
  return safe(Math.ceil(INCOME.level.base * powSafe(INCOME.level.growth, level - 1) + level * INCOME.level.linear));
}

/** 처치 드랍 확률과 보스 보상. 아직 열리지 않은 콘텐츠의 재화는 떨어지지 않는다. */
export const DROP = {
  box: 0.035,
  ticket: 0.002,
  scroll: 0.02,
  stone: 0.05,
  bossGold: 12,
  boss: {
    normal: { box: 2, ticket: 0, dia: 10, scroll: 2, stone: 3, memory: 0, leaderShards: 1 },
    mid: { box: 5, ticket: 2, dia: 40, scroll: 5, stone: 8, memory: 4, leaderShards: 2 },
    chapter: { box: 12, ticket: 5, dia: 150, scroll: 12, stone: 20, memory: 12, leaderShards: 4 },
  } satisfies Record<BossTier, { box: number; ticket: number; dia: number; scroll: number; stone: number; memory: number; leaderShards: number }>,
} as const;

/** 챕터 보스를 처음 쓰러뜨렸을 때 더 얹어 주는 여의주 */
export const chapterFirstDia = (chapter: number): number => Math.min(600, 100 + 50 * chapter);

/** 방치 보상 지급률 */
export const OFFLINE = {
  minSeconds: 60,
  maxSeconds: 12 * 3600,
  killsPerSecond: 0.14,
  boxesPerMinute: 0.2,
  ticketsPerHour: 0.5,
  scrollsPerHour: 3,
  stonesPerHour: 6,
} as const;
