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
  { id: 'ash', name: '잿더미 평원', monsters: ['ashSlime', 'cinderImp', 'soot'], boss: 'ogre' },
  { id: 'frost', name: '얼어붙은 협곡', monsters: ['frostWolf', 'iceWraith', 'frostSlime'], boss: 'drake' },
  { id: 'fungal', name: '독버섯 숲', monsters: ['sporeling', 'bogImp', 'mossWolf'], boss: 'treant' },
  { id: 'cathedral', name: '무너진 대성당', monsters: ['boneguard', 'husk', 'choirWraith'], boss: 'lich' },
  { id: 'abyss', name: '심연의 문턱', monsters: ['voidKnight', 'abyssBat', 'gloom'], boss: 'abyssOgre' },
];

export const STAGES_PER_CHAPTER = 10;
export const WAVES_PER_STAGE = 5;
export const BOSS_TIME = 45;

export function themeOf(stage: number): ThemeDef {
  const chapter = Math.floor((Math.max(1, stage) - 1) / STAGES_PER_CHAPTER);
  return THEMES[chapter % THEMES.length] as ThemeDef;
}

/** 23 → "3-3" */
export function stageLabel(stage: number): string {
  const s = Math.max(1, Math.floor(stage));
  return `${Math.floor((s - 1) / STAGES_PER_CHAPTER) + 1}-${((s - 1) % STAGES_PER_CHAPTER) + 1}`;
}

export function isChapterBoss(stage: number): boolean {
  return stage % STAGES_PER_CHAPTER === 0;
}

/**
 * 적 능력치 = 기준값 × 성장률^(s-1) × s^램프.
 * 램프는 초반 소환·단조로 전력이 급증하는 구간을 따라가고, 후반에는 지수항이 난이도를 정한다.
 */
export const ENEMY = {
  hp: { base: 95, growth: 1.1, ramp: 1 },
  atk: { base: 30, growth: 1.064, ramp: 0.9 },
  def: { base: 4, growth: 1.07, ramp: 0.8 },
  bossHp: 14, bossAtk: 1.9, bossDef: 1.3,
  chapterBossHp: 1.4, chapterBossAtk: 1.15,
} as const;

export interface EnemyScale {
  hp: number;
  atk: number;
  def: number;
}

/** 스테이지 환산 난이도 s(실수 가능)에서의 일반 몬스터 기준 능력치. 던전·모험·결투장도 이 곡선을 쓴다. */
export function enemyScale(s: number): EnemyScale {
  const n = Math.max(1, s);
  const curve = (c: { base: number; growth: number; ramp: number }) =>
    safe(c.base * powSafe(c.growth, n - 1) * powSafe(n, c.ramp));
  return { hp: curve(ENEMY.hp), atk: curve(ENEMY.atk), def: curve(ENEMY.def) };
}

/** 처치 1회당 골드 */
export function killGold(stage: number): number {
  return safe(14 * powSafe(1.1, Math.max(0, stage - 1)));
}

export function killExp(stage: number): number {
  return safe(4 * powSafe(1.06, Math.max(0, stage - 1)));
}

export function expToNext(level: number): number {
  return safe(Math.ceil(40 * powSafe(1.09, level - 1) + level * 20));
}

export const DROP = {
  box: 0.14,
  ticket: 0.012,
  scroll: 0.05,
  stone: 0.12,
  boss: { boxes: 6, tickets: 1, dia: 60, scrolls: 4, stones: 8, leaderShards: 2 },
  chapterBoss: { boxes: 20, tickets: 5, dia: 300, scrolls: 20, stones: 30, leaderShards: 6 },
} as const;

/** 방치 보상 초당 지급률 */
export const OFFLINE = {
  minSeconds: 60,
  maxSeconds: 12 * 3600,
  killsPerSecond: 0.3,
  boxesPerMinute: 1,
  ticketsPerHour: 1.5,
  scrollsPerHour: 8,
  stonesPerHour: 20,
} as const;
