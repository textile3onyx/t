import { hashText, mulberry32, pick, shuffle, type Rng } from '../lib/math';
import type { Reward } from './rewards';

export type CrestId = 'shield' | 'flame' | 'raven' | 'tower' | 'crown' | 'fang' | 'anvil' | 'star';
export const CRESTS: readonly CrestId[] = ['shield', 'flame', 'raven', 'tower', 'crown', 'fang', 'anvil', 'star'];
export const CREST_COLORS: readonly string[] = ['#8c2a1e', '#2f4a7a', '#2f6b4a', '#6a3f8c', '#8a5a1c', '#1f6a6a', '#5a5560', '#9a2f5a'];

export interface GuildDef {
  id: string;
  name: string;
  motto: string;
  crest: CrestId;
  color: string;
  level: number;
  /** 단원들의 성실함 0~1. 출석·기부가 잦아진다 */
  zeal: number;
}

export const GUILDS: readonly GuildDef[] = [
  { id: 'g-wall', name: '무너진성벽', motto: '출석만 해도 환영합니다. 말 걸면 대답합니다.', crest: 'tower', color: '#2f4a7a', level: 7, zeal: 0.8 },
  { id: 'g-crow', name: '까마귀둥지', motto: '토벌전 두 번은 꼭 돌아 주세요. 욕은 안 합니다.', crest: 'raven', color: '#5a5560', level: 9, zeal: 0.95 },
  { id: 'g-ember', name: '마지막불씨', motto: '초보 우대. 막히면 채팅에 물어보세요.', crest: 'flame', color: '#8c2a1e', level: 5, zeal: 0.7 },
  { id: 'g-anvil', name: '야간대장간', motto: '새벽에 상자 까는 사람들 모임.', crest: 'anvil', color: '#8a5a1c', level: 6, zeal: 0.75 },
  { id: 'g-star', name: '별세는감시탑', motto: '느긋하게, 대신 매일.', crest: 'star', color: '#6a3f8c', level: 8, zeal: 0.88 },
];

export const GUILD_FOUND_DIA = 300;
export const GUILD_NAME_MIN = 2;
export const GUILD_NAME_MAX = 8;
export const MEMBER_COUNT = 19;

// ── 단원 ───────────────────────────────────────────────────
export interface GuildMember {
  index: number;
  name: string;
  role: '단장' | '부단장' | '단원';
  /** 토벌 피해 배율. 내가 들어왔을 때의 피해가 1 */
  might: number;
  /** 하루 중 출석·기부·토벌을 하는 시각(0~1) */
  hour: number;
  zeal: number;
}

const MEMBER_NAMES = [
  '밤샘대장장이', '철벽할아범', '출석요정', '한손검장인', '새벽네시', '골렘친구', '버섯스프', '문지기둘째', '잿불호떡', '은퇴한기사',
  '느린화살', '방패뒤에숨기', '강화실패전문', '붉은목도리', '도끼빌려감', '졸린파수꾼', '열쇠세개', '무과금기사', '달밤산책', '고래아님',
  '성벽수리공', '까만고양이단', '등불지기', '모루앞의자', '말없는창병', '화로당번', '늦잠기사단', '감자스튜',
];

/** 단원 명단. 기사단 id가 같으면 언제나 같다. */
export function guildMembers(guildId: string, zeal: number): GuildMember[] {
  const rng: Rng = mulberry32(hashText(guildId));
  const names = shuffle(MEMBER_NAMES, rng).slice(0, MEMBER_COUNT);
  return names.map((name, index) => {
    // 1등은 내 입단 시점의 약 14배, 꼴찌는 절반. 그 사이를 고르게 벌린다.
    const t = 1 - index / (MEMBER_COUNT - 1);
    return {
      index,
      name,
      role: index === 0 ? '단장' : index < 3 ? '부단장' : '단원',
      might: 0.5 * 28 ** (t ** 1.15) * (0.94 + rng() * 0.12),
      hour: 0.02 + rng() * 0.9,
      zeal: Math.min(1, zeal * (0.75 + rng() * 0.4)),
    };
  });
}

export interface MemberDay {
  attended: boolean;
  donated: number;
  /** 오늘 토벌 최고 피해. 아직이면 0 */
  raid: number;
}

/** 단원들의 피해는 하루에 3%씩 자란다. */
const DAILY_GROWTH = 1.03;

/** day는 입단 뒤 지난 날짜 수, clock은 하루 중 지금 위치(0~1). 시간이 흐르면 차례로 출석·기부·토벌을 마친다. */
export function memberDay(guildId: string, m: GuildMember, day: number, clock: number, basis: number): MemberDay {
  const rng = mulberry32(hashText(`${guildId}:${m.index}:${day}`));
  const active = rng() < m.zeal;
  const attended = active && clock >= m.hour * 0.55;
  const donated = active && clock >= m.hour * 0.7 ? 5 + Math.floor(rng() * 4) * 5 : 0;
  const tries = active && clock >= m.hour * 0.85 ? 1 : 0;
  const raid = tries ? basis * m.might * DAILY_GROWTH ** Math.min(400, day) * (0.86 + rng() * 0.28) : 0;
  return { attended, donated, raid };
}

// ── 출석·기부·협동 상자 ──────────────────────────────────────
export const ATTEND_REWARD: Reward = { guildCoin: 20, dia: 20 };
export const DONATE = {
  gold: { times: 3, kills: 80, coin: 10, points: 10 },
  dia: { times: 3, dia: 50, coin: 30, points: 30 },
} as const;
export const ATTEND_POINTS = 5;

/** 오늘 기사단이 모은 활동 점수에 따라 열리는 협동 상자 */
export const COOP_CHESTS: readonly { at: number; reward: Reward }[] = [
  { at: 60, reward: { guildCoin: 10, haste: 1 } },
  { at: 140, reward: { guildCoin: 15, box: 4, stone: 8 } },
  { at: 240, reward: { guildCoin: 25, haste: 3, ticket: 1 } },
];

// ── 토벌전 ─────────────────────────────────────────────────
export const RAID = { tries: 2, time: 45, name: '잿더미 고대룡', breathEvery: 11 } as const;

/** 한 번 토벌할 때 받는 보상. 순위가 높을수록 주화가 는다. */
export function raidReward(place: number): Reward {
  return { guildCoin: 20 + Math.max(0, 21 - place) * 2, kills: 60 };
}

// ── 모루 승급 지원 ───────────────────────────────────────────
/** 단원 한 명이 도울 때마다 승급 전체 시간의 1%(최소 10초)가 줄어든다. 같은 승급에는 8시간마다 다시 부탁할 수 있다. */
export const HELP = { cut: 0.01, min: 10, cooldown: 8 * 3600_000, most: 10 } as const;

export interface Helper {
  name: string;
  /** 부탁한 뒤 도우러 오기까지(ms) */
  after: number;
  line: string;
}

const HELP_LINES = [
  '망치 한 번 보탭니다', '풀무 밟아 드렸어요', '제가 숯 넣고 갑니다', '모루 식기 전에 두드렸습니다', '도왔어요 저도 다음에 부탁드려요',
  '한 대 쳤습니다 깡!', '이 정도는 금방이죠', '지나가다 거들었습니다', '집게 잡아 드렸어요', '물 떠 왔습니다',
];

/** 부탁한 시각이 같으면 언제나 같은 단원이 같은 순서로 온다. 새로 고쳐도 이어진다. */
export function guildHelpers(guildId: string, zeal: number, at: number): Helper[] {
  const rng: Rng = mulberry32(hashText(`${guildId}:help:${at}`));
  const lines = shuffle(HELP_LINES, rng);
  let after = 2500 + rng() * 2500;
  return shuffle(guildMembers(guildId, zeal), rng)
    .filter((m) => rng() < m.zeal * 0.65)
    .slice(0, HELP.most)
    .map((m, i) => {
      const helper: Helper = { name: m.name, after, line: lines[i % lines.length] ?? '' };
      after += 5000 + rng() * 35_000;
      return helper;
    });
}

// ── 기술 ───────────────────────────────────────────────────
export type GuildSkillId = 'boss' | 'gold' | 'forge';
export const GUILD_SKILL_IDS: readonly GuildSkillId[] = ['boss', 'gold', 'forge'];
export const GUILD_SKILL_MAX = 20;

export const GUILD_SKILLS: Record<GuildSkillId, { name: string; desc: string; per: number }> = {
  boss: { name: '용의 급소', desc: '보스에게 주는 피해', per: 0.01 },
  gold: { name: '공동 금고', desc: '처치·방치 골드', per: 0.015 },
  forge: { name: '이어받는 망치', desc: '자동 단조 속도와 모루 승급 시간', per: 0.015 },
};

export function guildSkillCost(level: number): number {
  return 30 + level * 12;
}

export type GuildSkillLevels = Record<GuildSkillId, number>;
export function guildSkill(levels: GuildSkillLevels, id: GuildSkillId): number {
  return Math.min(GUILD_SKILL_MAX, levels[id]) * GUILD_SKILLS[id].per;
}

// ── 상점 ───────────────────────────────────────────────────
export interface GuildGood {
  id: string;
  name: string;
  price: number;
  /** 주간 한도. 칭호는 한 번만 */
  limit?: number;
  reward?: Reward;
  shards?: 'UR';
  title?: string;
}

export const GUILD_SHOP: readonly GuildGood[] = [
  { id: 's-haste', name: '단조 가속권 5장', price: 40, limit: 5, reward: { haste: 5 } },
  { id: 's-pickup', name: '픽업 소환권', price: 120, limit: 5, reward: { pickup: 1 } },
  { id: 's-box', name: '단조 상자 8개', price: 70, limit: 5, reward: { box: 8 } },
  { id: 's-ur', name: 'UR 조각 10개', price: 900, limit: 1, shards: 'UR' },
  { id: 's-memory', name: '고대의 기억 10개', price: 160, limit: 2, reward: { memory: 10 } },
  { id: 's-oath', name: '칭호: 방패를 겹친 자', price: 600, title: 'oathguard' },
  { id: 's-dragon', name: '칭호: 고대룡의 숙적', price: 1800, title: 'dragonbane' },
];

const TALK_NAMES = ['고대룡', '황금 골렘', '화로'];
/** 기사단 채팅에 흐르는 말 */
export function guildLine(rng: Rng): string {
  return pick([
    '오늘 토벌 두 번 다 돌았습니다', '협동 상자 마지막 칸 조금 남았어요', '출석 찍고 갑니다~', '기부 완료요', '이번 주 상점에 픽업권 사세요 이득임',
    `${pick(TALK_NAMES, rng)} 숨결 타이밍에 보호막 맞추니까 훨씬 오래 버티네요`, '고대룡은 방어력이 없어서 공격력만 올려도 됩니다', '단장님 오늘도 1등이시네', '저 오늘 처음으로 10등 안에 들었어요', '기사단 기술 망치부터 찍는 게 편해요',
    '폭주 게이지 채우고 토벌 들어가면 점수 더 나옵니다', '새로 오신 분 반갑습니다', '내일 접속 늦어요 미리 출석합니다', '토벌 덱은 보스덱 쓰는 거 맞죠?', '네 보스·던전덱으로 나가요', '전부 꾸준하시네 ㅎㅎ',
  ], rng);
}
