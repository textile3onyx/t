import {
  guildHelpers, HELP, type Helper,
  ATTEND_POINTS, COOP_CHESTS, DONATE, GUILD_SKILL_IDS, GUILD_SKILL_MAX, guildMembers, guildSkillCost, GUILDS, memberDay, RAID,
  type GuildMember, type MemberDay,
} from '../data/guild';
import { ENEMY, enemyScale } from '../data/stages';
import { mulberry32 } from '../lib/math';
import { localDayKey } from '../lib/time';
import type { GuildState, SaveState } from '../store/types';
import { createBattle, runToEnd, type Battle, type BattleConfig, type UnitInit } from './battle';
import { partyUnits } from './encounterBuilder';
import { partyOf } from './stats';

/** 토벌 대상. 방어력이 없고 생명력은 사실상 끝이 없어, 준 피해가 그대로 점수가 된다. */
export function dragon(stage: number): UnitInit {
  const scale = enemyScale(Math.max(1, stage - 1));
  return {
    key: 'elderDragon',
    sprite: { type: 'monster', shape: 'imugi', color: '#3a3158', accent: '#ff5722' },
    name: RAID.name, cls: null, element: 'dark', cell: 4, boss: true, size: 2.7,
    atk: scale.atk * ENEMY.bossAtk * 0.9, hp: 1e200, def: 0,
    critRate: 0.1, critDmg: 0.5, interval: 1.7,
    skill: { name: '흑이무기 발톱', cd: 7, target: 'row', hits: 2, coef: 0.75, effects: [{ kind: 'defDown', chance: 0.4, dur: 4, val: 0.2 }], vfx: 'slash' },
    mods: { statusResist: 0.5 },
  };
}

export function raidConfig(s: SaveState, heat = 0): BattleConfig {
  const party = partyOf(s, 'stage');
  return {
    allies: partyUnits(party), allyTeam: party.teamMods, waves: [[dragon(s.stage)]], rule: 'raid', timeLimit: RAID.time,
    fever: { heat, left: 0, auto: s.settings.autoFever },
  };
}

/** 토벌 점수: 아군이 흑이무기에게 준 피해의 합 */
export function raidScore(b: Battle): number {
  return b.units.reduce((sum, u) => sum + (u.side === 0 ? u.dealt : 0), 0);
}

/** 입단할 때 내 전력을 재서 문파원들의 피해를 맞춘다. */
export function measureBasis(s: SaveState): number {
  const b = createBattle({ ...raidConfig(s), rng: mulberry32(7) });
  runToEnd(b, RAID.time + 5);
  return Math.max(1, raidScore(b));
}

// ── 문파원들의 하루 ───────────────────────────────────────────
const dayStart = (t: number): number => new Date(t).setHours(0, 0, 0, 0);

export interface MemberRow extends GuildMember, MemberDay {}

export function guildZeal(g: GuildState): number {
  return GUILDS.find((d) => d.id === g.id)?.zeal ?? 0.8;
}

/** 지금 시각까지 문파원들이 한 일. 같은 시각이면 언제나 같은 값이다. */
export function guildRoster(g: GuildState, now = Date.now()): MemberRow[] {
  if (!g.id) return [];
  const day = Math.max(0, Math.round((dayStart(now) - dayStart(g.joined)) / 86400000));
  const clock = (now - dayStart(now)) / 86400000;
  const seed = `${g.id}:${g.name}`;
  return guildMembers(seed, guildZeal(g)).map((m) => ({ ...m, ...memberDay(seed, m, day, clock, g.basis) }));
}

/** 오늘 문파 전체의 활동 점수 */
export function guildPoints(g: GuildState, now = Date.now()): number {
  const mine = (g.today.attended ? ATTEND_POINTS : 0) + g.today.gold * DONATE.gold.points + g.today.dia * DONATE.dia.points;
  return guildRoster(g, now).reduce((sum, m) => sum + (m.attended ? ATTEND_POINTS : 0) + m.donated, mine);
}

export interface RaidRow {
  name: string;
  role: string;
  damage: number;
  me: boolean;
}

/** 토벌 순위표. 문파원은 오늘 돌기 전이면 어제까지의 실력으로 자리를 잡아 둔다. */
export function raidBoard(g: GuildState, nick: string, now = Date.now()): RaidRow[] {
  const yesterday = guildRoster(g, dayStart(now) - 60000);
  const rows: RaidRow[] = guildRoster(g, now).map((m, i) => ({
    name: m.name, role: m.role, me: false,
    damage: m.raid || yesterday[i]?.raid || g.basis * m.might * 0.85,
  }));
  rows.push({ name: nick, role: g.id === 'own' ? '문주' : '문파원', damage: g.today.best || g.best, me: true });
  return rows.sort((a, b) => b.damage - a.damage);
}

export function raidPlace(g: GuildState, damage: number, now = Date.now()): number {
  return 1 + raidBoard(g, '', now).filter((r) => !r.me && r.damage > damage).length;
}

/** 문파 레벨: 추천 문파의 기본 레벨에 함께 쌓은 점수를 더한다. */
export function guildLevel(g: GuildState, now = Date.now()): number {
  const base = GUILDS.find((d) => d.id === g.id)?.level ?? 1;
  const days = Math.max(0, (now - g.joined) / 86400000);
  return base + Math.floor(Math.sqrt((g.points + days * 260) / 600));
}

// ── 화로 승급 지원 ───────────────────────────────────────────
/** 지금 승급에 도우러 오는 문파원들. 부탁하지 않았거나 이미 끝난 승급이면 비어 있다. */
export function helpersOf(s: Pick<SaveState, 'guild' | 'anvilLevel' | 'anvilEnd'>): Helper[] {
  const { id, name, help } = s.guild;
  if (!id || !help || help.anvil !== s.anvilLevel || s.anvilEnd <= 0) return [];
  return guildHelpers(`${id}:${name}`, guildZeal(s.guild), help.at);
}

/** 다시 부탁할 수 있을 때까지 남은 시간(ms). 새 승급을 시작하면 바로 부탁할 수 있다. */
export function helpWait(s: Pick<SaveState, 'guild' | 'anvilLevel'>, now = Date.now()): number {
  const { help } = s.guild;
  return help && help.anvil === s.anvilLevel ? Math.max(0, help.at + HELP.cooldown - now) : 0;
}

/** 오늘 직접 싸운 기록이 있으면 남은 토벌을 그 피해로 끝낼 수 있다. */
export const raidSweepable = (g: GuildState): boolean => g.id !== null && g.today.tries > 0 && g.today.tries < RAID.tries && g.today.best > 0;

// ── 할 일 ──────────────────────────────────────────────────
export function guildChestsReady(g: GuildState, now = Date.now()): number {
  if (!g.id) return 0;
  const points = guildPoints(g, now);
  return COOP_CHESTS.filter((c, i) => i >= g.today.chests && points >= c.at).length;
}

export function guildSkillReady(g: GuildState): boolean {
  return GUILD_SKILL_IDS.some((id) => g.skills[id] < GUILD_SKILL_MAX && g.coin >= guildSkillCost(g.skills[id]));
}

const fresh = (g: GuildState): boolean => g.today.key === localDayKey();

/** 받을 것이 있거나 지금 할 수 있을 때만 켠다. */
export function guildAlert(s: SaveState): boolean {
  const g = s.guild;
  if (!g.id) return true;
  if (!fresh(g)) return false;
  return !g.today.attended || g.today.tries < RAID.tries || guildSkillReady(g) || guildChestsReady(g) > 0;
}
