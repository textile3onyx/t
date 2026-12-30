import { PASSIVE, type ClassId } from '../data/classes';
import { elementMultiplier, type ElementId } from '../data/elements';
import { FEVER } from '../data/fever';
import type { SkillDef, SkillEffect, SkillVfx, StatusKind } from '../data/heroes';
import type { MonsterShape } from '../data/monsters';
import type { ModKey, Mods } from '../data/mods';
import { clamp, pick, pickWeighted, safe, shuffle, type Rng } from '../lib/math';
import { columnDef, rowOf } from './formation';
import { capped } from './stats';

/** 전투 논리 틱(초). 렌더링 프레임과 무관하게 항상 이 간격으로 진행한다. */
export const TICK = 0.1;
/** '턴 시작' 효과의 간격(초) */
export const TURN_SEC = 2;

export type Side = 0 | 1;

export interface UnitInit {
  key: string;
  /** look는 장비 외형 열쇠(data/skins.ts). 주인공과 염탐한 유저에게만 있다 */
  sprite: { type: 'hero'; id: string; look?: string } | { type: 'monster'; shape: MonsterShape; color: string; accent: string };
  name: string;
  cls: ClassId | null;
  element: ElementId;
  cell: number;
  boss?: boolean;
  /** 그릴 때의 크기 배율 */
  size?: number;
  star?: number;
  atk: number;
  hp: number;
  def: number;
  critRate: number;
  critDmg: number;
  interval: number;
  skill: SkillDef | null;
  mods: Mods;
  /** 시작 체력 비율 */
  hpRatio?: number;
}

export interface Status {
  kind: StatusKind;
  left: number;
  val: number;
  stacks: number;
  src: number;
}

export interface Unit {
  uid: number;
  side: Side;
  init: UnitInit;
  hp: number;
  maxHp: number;
  shield: number;
  alive: boolean;
  attackIn: number;
  skillIn: number;
  skillCd: number;
  passiveIn: number;
  statuses: Status[];
  target: number;
  /** 타수 보호막(황금 골렘) */
  guard: { hits: number; max: number; openLeft: number } | null;
  /** 전투 통계: 준 피해, 받은 피해, 보호막이 막은 피해 */
  dealt: number;
  taken: number;
  absorbed: number;
}

export type DamageKind = 'basic' | 'skill' | 'counter' | 'dot' | 'proc';
export type TextTone = 'stun' | 'silence' | 'bleed' | 'burn' | 'counter' | 'block' | 'buff' | 'break';

export type BattleEvent =
  | { t: 'attack'; src: number; dst: number[]; style: 'melee' | 'magic' | 'heavy' }
  | { t: 'skill'; src: number; dst: number[]; name: string; vfx: SkillVfx }
  | { t: 'hit'; src: number; dst: number; amount: number; crit: boolean; kind: DamageKind; blocked: boolean; fixed?: boolean }
  | { t: 'text'; dst: number; text: string; tone: TextTone }
  | { t: 'heal'; dst: number; amount: number }
  | { t: 'shield'; dst: number }
  | { t: 'chain'; path: number[] }
  | { t: 'dagger'; src: number; dst: number }
  | { t: 'judgment'; dst: number[] }
  | { t: 'inferno'; dst: number[] }
  | { t: 'splash'; dst: number }
  | { t: 'fever'; on: boolean }
  | { t: 'death'; dst: number }
  | { t: 'revive'; dst: number }
  | { t: 'spawn'; uids: number[]; boss: boolean }
  | { t: 'waveClear'; index: number }
  | { t: 'end'; result: 'win' | 'lose' };

export type BattleRule = 'normal' | 'golem' | 'brazier' | 'ruins' | 'arena' | 'raid';

/** 잿불 폭주 상태. heat는 0~1, left는 남은 발동 시간(초) */
export interface Fever {
  heat: number;
  left: number;
  /** 가득 차면 스스로 터진다 */
  auto: boolean;
  hitAt: number;
}

export interface BattleConfig {
  /** 있으면 아군이 폭주 게이지를 쓴다. 전투가 바뀌어도 이어 받을 수 있다 */
  fever?: Pick<Fever, 'heat' | 'left' | 'auto'>;
  allies: UnitInit[];
  waves: UnitInit[][];
  rule?: BattleRule;
  /** 0이면 무제한 */
  timeLimit?: number;
  allyTeam?: Mods;
  enemyTeam?: Mods;
  /** 웨이브 사이 이동 시간 */
  intermission?: number;
  /** 웨이브를 정리할 때마다 회복하는 체력 비율 */
  waveHeal?: number;
  /** 황금 골렘 타수 보호막 */
  guardHits?: number;
  rng?: Rng;
}

interface QueuedHit {
  at: number;
  src: number;
  dst: number;
  coef: number;
  kind: DamageKind;
  aoe: boolean;
  first: boolean;
  effects: SkillEffect[];
  /** 스킬 타격이면 원본 기술과, 마지막 타격인지 */
  skill?: SkillDef;
  last?: boolean;
}

export interface Battle {
  t: number;
  turn: number;
  units: Unit[];
  waves: UnitInit[][];
  waveIndex: number;
  pause: number;
  over: 'win' | 'lose' | null;
  events: BattleEvent[];
  rule: BattleRule;
  timeLimit: number;
  team: [Mods, Mods];
  revives: [number, number];
  intermission: number;
  waveHeal: number;
  guardHits: number;
  cast: { name: string; left: number; total: number; count: number } | null;
  castIn: number;
  queue: QueuedHit[];
  rng: Rng;
  nextUid: number;
  fever: Fever | null;
}

export const GOLEM = { open: 6, exposed: 1.8 } as const;
/** 고대룡의 숨결: 토벌전에서 주기적으로 아군 전체를 태운다. 갈수록 뜨거워진다. */
export const BREATH = { every: 11, cast: 2.2, damage: 0.32, damageUp: 0.16, burn: 0.02, burnDur: 4 } as const;
export const BRAZIER = { every: 9, cast: 2.6, damage: 0.45, damageUp: 0.1, burn: 0.03, burnDur: 5, shieldTax: 0.12, single: 1.5, aoe: 0.4 } as const;
/** 결투장은 양쪽 모두 플레이어급 화력이라 피해를 줄여 진형과 패시브가 드러날 시간을 만든다. */
export const ARENA_DAMAGE = 0.2;
export const RUINS = { aoe: 1.6, single: 0.6 } as const;

const NO_MODS: Mods = {};

function mod(u: Unit, key: ModKey): number {
  return capped(u.init.mods, key);
}

export function team(b: Battle, side: Side): Mods {
  return b.team[side] ?? NO_MODS;
}

export function unitById(b: Battle, uid: number): Unit | undefined {
  return b.units.find((u) => u.uid === uid);
}

export function living(b: Battle, side: Side): Unit[] {
  return b.units.filter((u) => u.side === side && u.alive);
}

export function hasStatus(u: Unit, kind: StatusKind): boolean {
  return u.statuses.some((s) => s.kind === kind);
}

function statusSum(u: Unit, kind: StatusKind): number {
  let sum = 0;
  for (const s of u.statuses) if (s.kind === kind) sum += s.val * s.stacks;
  return sum;
}

function makeUnit(b: Battle, init: UnitInit, side: Side): Unit {
  const hp = Math.max(1, safe(init.hp, 1));
  const cdr = capped(init.mods, 'cdr');
  const skillCd = init.skill ? Math.max(1.5, init.skill.cd * (1 - cdr)) : 0;
  b.nextUid += 1;
  return {
    uid: b.nextUid,
    side,
    init,
    maxHp: hp,
    hp: Math.max(1, hp * clamp(init.hpRatio ?? 1, 0.01, 1)),
    shield: 0,
    alive: true,
    attackIn: 0.3 + b.rng() * 0.7,
    skillIn: skillCd * (0.45 + b.rng() * 0.2),
    skillCd,
    passiveIn: 0.2,
    statuses: [],
    target: 0,
    guard: b.rule === 'golem' && init.boss ? { hits: b.guardHits, max: b.guardHits, openLeft: 0 } : null,
    dealt: 0,
    taken: 0,
    absorbed: 0,
  };
}

export function createBattle(cfg: BattleConfig): Battle {
  const allyTeam = cfg.allyTeam ?? {};
  const enemyTeam = cfg.enemyTeam ?? {};
  const b: Battle = {
    t: 0, turn: 0, units: [], waves: cfg.waves, waveIndex: -1, pause: 0, over: null, events: [],
    rule: cfg.rule ?? 'normal', timeLimit: cfg.timeLimit ?? 0,
    team: [allyTeam, enemyTeam],
    revives: [Math.floor(allyTeam.revive ?? 0), Math.floor(enemyTeam.revive ?? 0)],
    intermission: cfg.intermission ?? 0.9, waveHeal: cfg.waveHeal ?? 0, guardHits: cfg.guardHits ?? 0,
    cast: null, castIn: cfg.rule === 'raid' ? BREATH.every : BRAZIER.every * 0.7, queue: [], rng: cfg.rng ?? Math.random, nextUid: 0,
    fever: cfg.fever ? { ...cfg.fever, hitAt: -1 } : null,
  };
  b.units = cfg.allies.map((u) => makeUnit(b, u, 0));
  if (b.units.length === 0) {
    b.over = 'lose';
    return b;
  }
  spawnNextWave(b);
  startShields(b, 0);
  startShields(b, 1);
  return b;
}

function startShields(b: Battle, side: Side): void {
  const ratio = team(b, side).startShield ?? 0;
  if (ratio <= 0) return;
  for (const u of living(b, side)) addShield(b, u, u.maxHp * ratio * (1 + mod(u, 'shieldPower')));
}

function spawnNextWave(b: Battle): boolean {
  const wave = b.waves[b.waveIndex + 1];
  if (!wave) return false;
  b.waveIndex += 1;
  b.units = b.units.filter((u) => u.side === 0);
  b.queue = [];
  const spawned = wave.map((u) => makeUnit(b, u, 1));
  b.units.push(...spawned);
  b.events.push({ t: 'spawn', uids: spawned.map((u) => u.uid), boss: spawned.some((u) => u.init.boss) });
  return true;
}

function addShield(b: Battle, u: Unit, amount: number): void {
  if (!u.alive || amount <= 0) return;
  u.shield = Math.min(u.maxHp * PASSIVE.shieldCap, safe(u.shield + amount));
  b.events.push({ t: 'shield', dst: u.uid });
}

function healUnit(b: Battle, u: Unit, amount: number, quiet = false): void {
  if (!u.alive || amount <= 0) return;
  const before = u.hp;
  u.hp = Math.min(u.maxHp, safe(u.hp + amount));
  if (!quiet && u.hp - before > u.maxHp * 0.01) b.events.push({ t: 'heal', dst: u.uid, amount: u.hp - before });
}

const CONTROL: ReadonlySet<StatusKind> = new Set<StatusKind>(['stun', 'silence']);
const HARMFUL: ReadonlySet<StatusKind> = new Set<StatusKind>(['stun', 'silence', 'bleed', 'burn', 'defDown', 'atkDown', 'slow', 'mark']);
const TONE: Partial<Record<StatusKind, { text: string; tone: TextTone }>> = {
  stun: { text: '기절', tone: 'stun' },
  silence: { text: '침묵', tone: 'silence' },
  bleed: { text: '출혈', tone: 'bleed' },
  burn: { text: '화상', tone: 'burn' },
  mark: { text: '표식', tone: 'break' },
  slow: { text: '둔화', tone: 'silence' },
  atkDown: { text: '약화', tone: 'silence' },
};
/** 자신이나 아군에게 걸 때 이름을 띄우는 강화 */
const BUFF_TEXT: Partial<Record<StatusKind, string>> = { taunt: '도발!', undying: '불사', sureCrit: '치명 확정', counterUp: '받아치기 태세' };

export function applyStatus(b: Battle, dst: Unit, src: Unit, e: SkillEffect, stacks = 1): void {
  if (!dst.alive) return;
  const hostile = dst.side !== src.side;
  if (hostile && b.rng() < mod(dst, 'statusResist')) return;
  // 보스는 행동 불가 효과의 지속 시간이 절반이다.
  const dur = CONTROL.has(e.kind) && dst.init.boss ? e.dur * 0.5 : e.dur;
  // 지속 피해는 건 사람의 공격력으로 고정해 초당 피해량을 저장한다.
  const dot = e.kind === 'bleed' || e.kind === 'burn';
  const val = dot ? safe(attackOf(b, src) * (e.val ?? 0.1) * (1 + (src.init.mods.dotDmg ?? 0))) : (e.val ?? 0);
  const same = dst.statuses.find((s) => s.kind === e.kind);
  if (same) {
    same.left = Math.max(same.left, dur);
    same.val = Math.max(same.val, val);
    if (e.kind === 'bleed') same.stacks = Math.min(PASSIVE.bleedMax, same.stacks + stacks);
  } else {
    dst.statuses.push({ kind: e.kind, left: dur, val, stacks: Math.min(PASSIVE.bleedMax, stacks), src: src.uid });
    const label = TONE[e.kind];
    if (label && hostile) b.events.push({ t: 'text', dst: dst.uid, text: label.text, tone: label.tone });
    const buff = BUFF_TEXT[e.kind];
    // 아군 전체에 거는 강화까지 띄우면 글자가 겹쳐 읽을 수 없다. 스킬 이름이 대신 알린다.
    if (buff && src === dst) b.events.push({ t: 'text', dst: dst.uid, text: buff, tone: 'buff' });
  }
}

/** 강화·보호막·잃은 체력 효과까지 반영한 현재 공격력 */
function attackOf(b: Battle, u: Unit): number {
  const tm = team(b, u.side);
  let mult = 1 + statusSum(u, 'atkUp') - Math.min(0.6, statusSum(u, 'atkDown'));
  if (u.shield > 0) mult += tm.shieldAtk ?? 0;
  mult += (1 - u.hp / u.maxHp) * (tm.lostHpAtk ?? 0);
  return safe(u.init.atk * mult);
}

/** 피해 한 번. 실제로 들어간 피해량을 돌려준다. */
function dealDamage(b: Battle, src: Unit, dst: Unit, coef: number, kind: DamageKind, aoe: boolean, skill?: SkillDef): number {
  if (!dst.alive || b.over) return 0;
  const sm = src.init.mods;
  const tm = team(b, src.side);

  // 황금 골렘: 보호막이 남아 있는 동안은 위력과 무관하게 1타로만 계산한다.
  if (dst.guard && dst.guard.openLeft <= 0) {
    if (kind === 'dot') return 0;
    // 보호막을 부수는 기술은 성벽을 여러 겹 깎는다.
    dst.guard.hits -= 1 + Math.round((skill?.breakShield ?? 0) * 10);
    b.events.push({ t: 'hit', src: src.uid, dst: dst.uid, amount: 1, crit: false, kind, blocked: true, fixed: true });
    if (dst.guard.hits <= 0) {
      dst.guard.hits = 0;
      dst.guard.openLeft = GOLEM.open;
      dst.statuses.push({ kind: 'stun', left: GOLEM.open * 0.6, val: 0, stacks: 1, src: src.uid });
      b.events.push({ t: 'text', dst: dst.uid, text: '성벽 붕괴!', tone: 'break' });
    }
    return 0;
  }

  if (skill?.breakShield && dst.shield > 0) {
    dst.shield = Math.max(0, dst.shield - dst.maxHp * skill.breakShield);
    if (dst.shield <= 0) b.events.push({ t: 'text', dst: dst.uid, text: '보호막 파괴', tone: 'break' });
  }

  const atk = attackOf(b, src);
  let mult = coef;
  if (kind === 'basic') mult *= 1 + (sm.basicDmg ?? 0);
  else if (kind === 'skill') mult *= 1 + (sm.skillDmg ?? 0);
  else if (kind === 'counter') mult *= 1 + (sm.counterDmg ?? 0);
  if (dst.init.boss) mult *= 1 + (sm.bossDmg ?? 0);
  if (dst.hp / dst.maxHp <= 0.35) mult *= 1 + (tm.execute ?? 0);
  if (skill?.execute && dst.hp / dst.maxHp <= skill.execute.under) mult *= 1 + skill.execute.bonus;
  mult *= 1 + Math.min(0.6, statusSum(dst, 'mark'));
  mult *= elementMultiplier(src.init.element, dst.init.element);
  mult *= 1 - capped(dst.init.mods, 'dmgReduce');
  if (dst.guard) mult *= GOLEM.exposed;
  if (b.rule === 'brazier' && dst.init.boss) mult *= aoe ? BRAZIER.aoe : BRAZIER.single;
  if (b.rule === 'arena') mult *= ARENA_DAMAGE;
  if (b.rule === 'ruins' && dst.side === 1) mult *= aoe ? RUINS.aoe : RUINS.single;

  const def = Math.max(0, dst.init.def * (1 + statusSum(dst, 'defUp') - Math.min(0.8, statusSum(dst, 'defDown'))));
  // atk/(atk+def): 규모가 커져도 비율만 남아 무한 성장에서 0이나 무한대로 튀지 않는다.
  const mitigation = atk / (atk + def + 1e-9);
  const crit = kind !== 'dot' && (skill?.crit === true || hasStatus(src, 'sureCrit') || b.rng() < src.init.critRate + (feverOn(b, src) ? FEVER.crit : 0));
  if (crit) mult *= 1 + src.init.critDmg;
  const amount = Math.max(1, safe(atk * mult * mitigation * (0.95 + b.rng() * 0.1), 1));

  applyDamage(b, src, dst, amount, crit, kind);
  if (src.side === 0 && kind !== 'dot' && kind !== 'proc') heatUp(b);

  const steal = mod(src, 'lifesteal') + (skill?.drain ?? 0);
  if (steal > 0 && src.alive) healUnit(b, src, amount * steal, true);
  if (crit && dst.alive && (tm.critBleed ?? 0) > 0) {
    applyStatus(b, dst, src, { kind: 'bleed', chance: 1, dur: PASSIVE.bleedDur, val: PASSIVE.bleedCoef }, tm.critBleed);
  }
  const thorns = statusSum(dst, 'thorns');
  if (thorns > 0 && src.alive && (kind === 'basic' || kind === 'skill')) {
    // 성벽이 남은 골렘에게는 반사도 1타로만 들어간다.
    if (src.guard && src.guard.openLeft <= 0) dealDamage(b, dst, src, 0.1, 'proc', false);
    else applyDamage(b, dst, src, Math.max(1, safe(amount * Math.min(0.8, thorns))), false, 'proc');
  }
  return amount;
}

function applyDamage(b: Battle, src: Unit | null, dst: Unit, amount: number, crit: boolean, kind: DamageKind): void {
  const absorbed = Math.min(dst.shield, amount);
  dst.shield -= absorbed;
  const rest = amount - absorbed;
  const before = dst.hp;
  dst.hp = safe(dst.hp - rest);
  if (dst.hp < 1 && hasStatus(dst, 'undying')) {
    dst.hp = 1;
    if (before > 1) b.events.push({ t: 'text', dst: dst.uid, text: '버텨냄!', tone: 'buff' });
  }
  // 넘친 피해는 세지 않는다. 그래야 비중 그래프가 실제 기여와 맞는다.
  const real = absorbed + Math.min(rest, Math.max(0, before));
  if (src) src.dealt = safe(src.dealt + real);
  dst.taken = safe(dst.taken + real - absorbed);
  dst.absorbed = safe(dst.absorbed + absorbed);
  b.events.push({ t: 'hit', src: src?.uid ?? 0, dst: dst.uid, amount, crit, kind, blocked: rest <= 0 });
  if (dst.hp <= 0) killUnit(b, dst);
}

function killUnit(b: Battle, u: Unit): void {
  if (b.revives[u.side] > 0) {
    b.revives[u.side] -= 1;
    u.hp = u.maxHp * 0.5;
    u.statuses = [];
    b.events.push({ t: 'revive', dst: u.uid });
    return;
  }
  u.hp = 0;
  u.shield = 0;
  u.alive = false;
  u.statuses = [];
  b.events.push({ t: 'death', dst: u.uid });
  if (u.side === 1 && b.fever && b.fever.left <= 0) b.fever.heat = Math.min(1, b.fever.heat + FEVER.perKill);
}

// ── 잿불 폭주 ───────────────────────────────────────────────
function feverOn(b: Battle, u: Unit): boolean {
  return u.side === 0 && (b.fever?.left ?? 0) > 0;
}

/** 아군의 타격이 게이지를 채운다. 연타 직업이 유리하지 않도록 간격을 둔다. */
function heatUp(b: Battle): void {
  const f = b.fever;
  if (!f || f.left > 0 || b.t - f.hitAt < FEVER.hitGap) return;
  f.hitAt = b.t;
  f.heat = Math.min(1, f.heat + FEVER.perHit);
}

/** 가득 찬 게이지를 터뜨린다. */
export function igniteFever(b: Battle): boolean {
  const f = b.fever;
  if (!f || b.over || f.left > 0 || f.heat < 1) return false;
  f.heat = 0;
  f.left = FEVER.time;
  b.events.push({ t: 'fever', on: true });
  return true;
}

function tickFever(b: Battle, dt: number): void {
  const f = b.fever;
  if (!f) return;
  if (f.left > 0) {
    f.left = Math.max(0, f.left - dt);
    if (f.left === 0) b.events.push({ t: 'fever', on: false });
  } else if (f.auto && f.heat >= 1 && b.pause <= 0) {
    igniteFever(b);
  }
}

/** 폭주 중의 일반 공격은 맞은 자리에서 화염이 터져 주변까지 태운다. */
function feverSplash(b: Battle, src: Unit, dst: Unit, coef: number): void {
  b.events.push({ t: 'splash', dst: dst.uid });
  if (dst.alive) dealDamage(b, src, dst, coef * FEVER.splash * 0.5, 'proc', false);
  for (const f of living(b, 1)) {
    if (f.uid !== dst.uid) dealDamage(b, src, f, coef * FEVER.splash, 'proc', true);
  }
}

/** 피격자가 받아치기를 시도한다. 반격·지속 피해·연쇄 효과에는 반응하지 않는다. */
function tryCounter(b: Battle, attacker: Unit, victim: Unit): void {
  if (!victim.alive || !attacker.alive || hasStatus(victim, 'stun')) return;
  if (b.rng() >= mod(victim, 'counterRate') + statusSum(victim, 'counterUp')) return;
  b.events.push({ t: 'text', dst: victim.uid, text: '받아치기!', tone: 'counter' });
  b.events.push({ t: 'attack', src: victim.uid, dst: [attacker.uid], style: 'melee' });
  dealDamage(b, victim, attacker, PASSIVE.counterCoef, 'counter', false);
  const heal = team(b, victim.side).counterHeal ?? 0;
  if (heal > 0) healUnit(b, victim, victim.maxHp * heal * (1 + mod(victim, 'healPower')));
}

function chooseByAggro(b: Battle, all: Unit[]): Unit {
  const taunting = all.filter((f) => hasStatus(f, 'taunt'));
  const foes = taunting.length > 0 ? taunting : all;
  const i = pickWeighted(foes.map((f) => columnDef(f.init.cell).aggro), b.rng);
  return foes[i] ?? (foes[0] as Unit);
}

function currentTarget(b: Battle, u: Unit): Unit | null {
  const foes = living(b, u.side === 0 ? 1 : 0);
  if (foes.length === 0) return null;
  // 적은 매번 어그로 비율대로 고르고, 아군은 한 대상을 쓰러질 때까지 집중한다.
  if (u.side === 0 && b.rule !== 'arena') {
    const kept = foes.find((f) => f.uid === u.target);
    if (kept) return kept;
  }
  const next = chooseByAggro(b, foes);
  u.target = next.uid;
  return next;
}

function enqueue(b: Battle, delay: number, src: Unit, dst: Unit, coef: number, kind: DamageKind, aoe: boolean, first: boolean, effects: SkillEffect[] = []): void {
  b.queue.push({ at: b.t + delay, src: src.uid, dst: dst.uid, coef, kind, aoe, first, effects });
}

const BLEED: SkillEffect = { kind: 'bleed', chance: PASSIVE.bleedChance, dur: PASSIVE.bleedDur, val: PASSIVE.bleedCoef };
const CONTROL_EFFECTS: SkillEffect[] = [
  { kind: 'silence', chance: PASSIVE.silenceChance, dur: PASSIVE.silenceDur },
  { kind: 'stun', chance: PASSIVE.stunChance, dur: PASSIVE.stunDur },
];

function basicAttack(b: Battle, u: Unit): void {
  const target = currentTarget(b, u);
  if (!target) return;
  const foes = living(b, u.side === 0 ? 1 : 0);
  const tm = team(b, u.side);
  if (u.init.cls === 'strategist') {
    b.events.push({ t: 'attack', src: u.uid, dst: foes.map((f) => f.uid), style: 'magic' });
    foes.forEach((f, i) => enqueue(b, 0.3, u, f, PASSIVE.strategistCoef, 'basic', true, i === 0, CONTROL_EFFECTS));
  } else if (u.init.cls === 'fighter') {
    b.events.push({ t: 'attack', src: u.uid, dst: [target.uid], style: 'melee' });
    for (let i = 0; i < PASSIVE.fighterHits; i++) {
      enqueue(b, 0.2 + i * 0.1, u, target, PASSIVE.fighterCoef, 'basic', false, i === 0, i === PASSIVE.fighterHits - 1 ? [BLEED] : []);
    }
  } else {
    b.events.push({ t: 'attack', src: u.uid, dst: [target.uid], style: u.init.boss ? 'heavy' : 'melee' });
    enqueue(b, 0.2, u, target, 1, 'basic', false, true);
  }
  if ((tm.extraHit ?? 0) > 0 && b.rng() < Math.min(1, tm.extraHit ?? 0)) enqueue(b, 0.5, u, target, 0.7, 'basic', false, false);
}

function castSkill(b: Battle, u: Unit, skill: SkillDef): void {
  const foes = living(b, u.side === 0 ? 1 : 0);
  if (foes.length === 0) return;
  let targets: Unit[];
  const main = currentTarget(b, u) ?? (foes[0] as Unit);
  switch (skill.target) {
    case 'all':
      targets = foes;
      break;
    case 'row':
      targets = foes.filter((f) => rowOf(f.init.cell) === rowOf(main.init.cell));
      break;
    case 'lowest':
      targets = [foes.reduce((a, f) => (f.hp < a.hp ? f : a))];
      break;
    default:
      targets = [main];
  }
  b.events.push({ t: 'skill', src: u.uid, dst: targets.map((f) => f.uid), name: skill.name, vfx: skill.vfx });
  const aoe = skill.target === 'all' || (skill.target === 'row' && targets.length > 1);
  const burn = team(b, u.side).skillBurn ?? 0;
  const effects = [...(skill.effects ?? [])];
  if (burn > 0) effects.push({ kind: 'burn', chance: 1, dur: 4, val: burn });
  for (let h = 0; h < skill.hits; h++) {
    const list = skill.target === 'random' ? [pick(foes, b.rng)] : targets;
    const coef = skill.coef * (1 + (skill.ramp ?? 0) * h);
    list.forEach((f, i) => b.queue.push({
      at: b.t + 0.4 + h * 0.12, src: u.uid, dst: f.uid, coef, kind: 'skill', aoe, first: h === 0 && i === 0,
      effects: h === 0 || skill.target === 'random' ? effects : [], skill, last: h === skill.hits - 1 && i === list.length - 1,
    }));
  }
  if (skill.revive) reviveOne(b, u.side, skill.revive);
  const allies = living(b, u.side);
  if (skill.cleanse) for (const a of allies) a.statuses = a.statuses.filter((s) => !HARMFUL.has(s.kind));
  if (skill.hasten) for (const a of allies) if (a !== u) a.skillIn -= skill.hasten;
  if (skill.guardOne) {
    const weakest = allies.reduce((x, a) => ((a.hp + a.shield) / a.maxHp < (x.hp + x.shield) / x.maxHp ? a : x), u);
    addShield(b, weakest, u.maxHp * skill.guardOne * (1 + mod(u, 'shieldPower')));
  }
  if (skill.shield) {
    const amount = u.maxHp * skill.shield * (1 + mod(u, 'shieldPower'));
    for (const a of allies) addShield(b, a, amount);
  }
  if (skill.heal) {
    const amount = u.maxHp * skill.heal * (1 + mod(u, 'healPower'));
    for (const a of allies) healUnit(b, a, amount);
  }
  for (const buff of skill.buffs ?? []) {
    for (const a of buff.self ? [u] : allies) applyStatus(b, a, u, { kind: buff.kind, chance: 1, dur: buff.dur, val: buff.val });
  }
}

/** 쓰러진 아군 중 가장 먼저 쓰러진 자리 하나를 일으킨다. */
function reviveOne(b: Battle, side: Side, ratio: number): void {
  const fallen = b.units.find((u) => u.side === side && !u.alive);
  if (!fallen) return;
  fallen.alive = true;
  fallen.hp = Math.max(1, fallen.maxHp * ratio);
  fallen.shield = 0;
  fallen.statuses = [];
  fallen.attackIn = 0.6;
  b.events.push({ t: 'revive', dst: fallen.uid });
}

/** 스킬 타격이 끝난 뒤의 기믹: 강화 제거, 지속 피해 폭발, 연쇄 번개, 재사용 */
function skillAftermath(b: Battle, src: Unit, dst: Unit, q: QueuedHit, skill: SkillDef): void {
  if (skill.dispel && dst.alive) {
    const kept = dst.statuses.filter((s) => HARMFUL.has(s.kind));
    if (kept.length < dst.statuses.length || dst.shield > 0) b.events.push({ t: 'text', dst: dst.uid, text: '강화 제거', tone: 'break' });
    dst.statuses = kept;
    dst.shield = 0;
  }
  if (skill.reset && !dst.alive) src.skillIn = Math.min(src.skillIn, 0.6);
  if (!q.last) return;
  const foes = living(b, src.side === 0 ? 1 : 0);
  if (skill.detonate) {
    const { kind, mult } = skill.detonate;
    for (const f of skill.target === 'single' || skill.target === 'lowest' ? [dst] : foes) {
      const dot = f.statuses.find((s) => s.kind === kind);
      if (!dot || !f.alive || (f.guard && f.guard.openLeft <= 0)) continue;
      f.statuses = f.statuses.filter((s) => s !== dot);
      b.events.push({ t: 'text', dst: f.uid, text: kind === 'burn' ? '화상 폭발' : '출혈 폭발', tone: kind });
      applyDamage(b, src, f, Math.max(1, safe(dot.val * dot.stacks * dot.left * mult)), false, 'proc');
    }
  }
  if (skill.chain) {
    const next = shuffle(foes.filter((f) => f.uid !== dst.uid && f.alive), b.rng).slice(0, skill.chain.count);
    // 적이 하나뿐이면 번개가 같은 적에게 되돌아온다.
    const path = next.length > 0 ? next : dst.alive ? [dst] : [];
    if (path.length > 0) b.events.push({ t: 'chain', path: [dst.uid, ...path.map((f) => f.uid)] });
    for (const f of path) dealDamage(b, src, f, skill.chain.coef, 'skill', next.length > 1);
  }
}

function resolveQueue(b: Battle): void {
  const due = b.queue.filter((q) => q.at <= b.t + 1e-6);
  if (due.length === 0) return;
  b.queue = b.queue.filter((q) => q.at > b.t + 1e-6);
  for (const q of due) {
    if (b.over) return;
    const src = unitById(b, q.src);
    let dst = unitById(b, q.dst);
    if (!src || !src.alive) continue;
    if (!dst?.alive) {
      // 다단히트 도중 대상이 쓰러지면 남은 타격은 다른 적에게 이어진다.
      if (q.aoe) continue;
      const foes = living(b, src.side === 0 ? 1 : 0);
      if (foes.length === 0) continue;
      dst = chooseByAggro(b, foes);
    }
    dealDamage(b, src, dst, q.coef, q.kind, q.aoe, q.skill);
    if (q.skill) skillAftermath(b, src, dst, q, q.skill);
    for (const e of q.effects) if (b.rng() < e.chance) applyStatus(b, dst, src, e);
    if (q.first || q.aoe) tryCounter(b, src, dst);
    if (q.kind === 'basic' && q.first) {
      tryChain(b, src);
      if (feverOn(b, src)) feverSplash(b, src, dst, q.coef * (src.init.cls === 'fighter' ? PASSIVE.fighterHits : 1));
    }
  }
}

function tryChain(b: Battle, src: Unit): void {
  const tm = team(b, src.side);
  if ((tm.chainChance ?? 0) <= 0 || !src.alive || b.rng() >= Math.min(1, tm.chainChance ?? 0)) return;
  const targets = shuffle(living(b, src.side === 0 ? 1 : 0), b.rng).slice(0, 3);
  if (targets.length === 0) return;
  b.events.push({ t: 'chain', path: [src.uid, ...targets.map((f) => f.uid)] });
  for (const f of targets) dealDamage(b, src, f, tm.chainCoef ?? 0.5, 'proc', false);
}

function startTurn(b: Battle): void {
  b.turn += 1;
  for (const side of [0, 1] as const) {
    const tm = team(b, side);
    const mates = living(b, side);
    const strongest = mates.reduce<Unit | null>((a, u) => (!a || u.init.atk > a.init.atk ? u : a), null);
    if (!strongest) continue;
    for (let i = 0; i < Math.floor(tm.daggers ?? 0); i++) {
      const foes = living(b, side === 0 ? 1 : 0);
      if (foes.length === 0) break;
      const foe = pick(foes, b.rng);
      b.events.push({ t: 'dagger', src: strongest.uid, dst: foe.uid });
      dealDamage(b, strongest, foe, 0.45, 'proc', false);
    }
    if ((tm.judgment ?? 0) > 0 && b.turn % 5 === 0) {
      const foes = living(b, side === 0 ? 1 : 0);
      b.events.push({ t: 'judgment', dst: foes.map((f) => f.uid) });
      for (const f of foes) dealDamage(b, strongest, f, tm.judgment ?? 0, 'proc', true);
    }
  }
}

function tickStatuses(b: Battle, u: Unit, dt: number): void {
  const secondPassed = Math.floor(b.t + 1e-6) > Math.floor(b.t - dt + 1e-6);
  for (const s of u.statuses) {
    s.left -= dt;
    if (!secondPassed || !u.alive) continue;
    if (s.kind === 'regen') healUnit(b, u, u.maxHp * s.val, true);
    if (s.kind === 'bleed' || s.kind === 'burn') {
      if (u.guard && u.guard.openLeft <= 0) continue;
      const src = unitById(b, s.src) ?? null;
      const amount = Math.max(1, safe(s.val * s.stacks * (1 - capped(u.init.mods, 'dmgReduce')), 1));
      applyDamage(b, src, u, amount, false, 'dot');
    }
  }
  u.statuses = u.statuses.filter((s) => s.left > 1e-6);
}

/** 꺼지지 않는 화로: 주기적인 전체 화상. 보호막이 있으면 화상을 막고 보호막만 깎인다. */
/** 화로의 전체 화상과 고대룡의 숨결. 규칙은 같고 수치와 보호막 판정만 다르다. */
function tickInferno(b: Battle, dt: number): void {
  const raid = b.rule === 'raid';
  const spell = raid ? BREATH : BRAZIER;
  const boss = living(b, 1).find((u) => u.init.boss);
  if (!boss) return;
  if (b.cast) {
    b.cast.left -= dt;
    if (b.cast.left > 0) return;
    const { count } = b.cast;
    b.cast = null;
    b.castIn = spell.every;
    const targets = living(b, 0);
    b.events.push({ t: 'inferno', dst: targets.map((u) => u.uid) });
    for (const u of targets) {
      // 화로는 보호막이 조금이라도 있으면 막는다. 숨결은 보호막 양만큼만 막는다.
      if (!raid && u.shield > 0) {
        u.shield = Math.max(0, u.shield - u.maxHp * BRAZIER.shieldTax);
        b.events.push({ t: 'text', dst: u.uid, text: '막아냄!', tone: 'block' });
      } else {
        applyDamage(b, boss, u, u.maxHp * (spell.damage + spell.damageUp * count), false, 'skill');
        if (u.alive) {
          u.statuses.push({ kind: 'burn', left: spell.burnDur, val: u.maxHp * spell.burn, stacks: 1, src: boss.uid });
          b.events.push({ t: 'text', dst: u.uid, text: '화상', tone: 'burn' });
        }
      }
    }
    return;
  }
  b.castIn -= dt;
  if (b.castIn <= 0) {
    const first = raid ? BREATH.every : BRAZIER.every * 0.7;
    const count = Math.max(0, Math.round((b.t - first) / (spell.every + spell.cast)));
    b.cast = { name: raid ? '고대룡의 숨결' : '전체 화상', left: spell.cast, total: spell.cast, count };
  }
}

function finish(b: Battle, result: 'win' | 'lose'): void {
  if (b.over) return;
  b.over = result;
  b.queue = [];
  b.events.push({ t: 'end', result });
}

export function hpRatio(b: Battle, side: Side): number {
  let hp = 0;
  let max = 0;
  for (const u of b.units) {
    if (u.side !== side) continue;
    hp += Math.max(0, u.hp);
    max += u.maxHp;
  }
  return max > 0 ? hp / max : 0;
}

/** 전투를 한 틱 진행한다. 발생한 연출 정보는 b.events에 쌓이며, 읽는 쪽이 비운다. */
export function stepBattle(b: Battle, dt = TICK): void {
  if (b.over) return;
  tickFever(b, dt);
  if (b.pause > 0) {
    // 폭주 중에는 다음 무리까지 뛰어간다.
    b.pause -= dt * ((b.fever?.left ?? 0) > 0 ? FEVER.speed : 1);
    if (b.pause <= 0) spawnNextWave(b);
    return;
  }
  b.t += dt;
  if (Math.floor(b.t / TURN_SEC + 1e-6) > b.turn) startTurn(b);
  resolveQueue(b);
  if (b.rule === 'brazier' || b.rule === 'raid') tickInferno(b, dt);

  for (const u of b.units) {
    if (!u.alive || b.over) continue;
    tickStatuses(b, u, dt);
    if (!u.alive) continue;
    if (u.guard && u.guard.openLeft > 0) {
      u.guard.openLeft -= dt;
      if (u.guard.openLeft <= 0) {
        u.guard.hits = u.guard.max;
        b.events.push({ t: 'text', dst: u.uid, text: '성벽 재건', tone: 'block' });
      }
    }
    if (u.init.cls === 'guardian') {
      u.passiveIn -= dt;
      if (u.passiveIn <= 0) {
        u.passiveIn += PASSIVE.guardianEvery;
        const amount = u.maxHp * PASSIVE.guardianShield * (1 + mod(u, 'shieldPower'));
        for (const a of living(b, u.side)) addShield(b, a, amount);
      }
    }
    if (hasStatus(u, 'stun')) continue;
    if (u.init.skill && !hasStatus(u, 'silence')) {
      u.skillIn -= dt;
      if (u.skillIn <= 0) {
        u.skillIn = u.skillCd;
        u.attackIn = Math.max(u.attackIn, 0.7);
        castSkill(b, u, u.init.skill);
        continue;
      }
    }
    u.attackIn -= dt;
    if (u.attackIn <= 0) {
      const speed = Math.max(0.4, 1 + mod(u, 'atkSpeed') + statusSum(u, 'haste') - statusSum(u, 'slow'));
      const rush = feverOn(b, u) ? FEVER.speed : 1;
      u.attackIn += Math.max(0.35 / rush, u.init.interval / speed / rush);
      basicAttack(b, u);
    }
  }

  if (living(b, 0).length === 0) {
    finish(b, 'lose');
    return;
  }
  if (living(b, 1).length === 0) {
    b.events.push({ t: 'waveClear', index: b.waveIndex });
    b.queue = [];
    if (b.waveHeal > 0) for (const u of living(b, 0)) healUnit(b, u, u.maxHp * b.waveHeal, true);
    if (b.waveIndex + 1 < b.waves.length) b.pause = b.intermission;
    else finish(b, 'win');
    return;
  }
  if (b.timeLimit > 0 && b.t >= b.timeLimit) {
    finish(b, b.rule === 'arena' && hpRatio(b, 0) > hpRatio(b, 1) ? 'win' : 'lose');
  }
}

/**
 * 전투 도중 성장·편성이 바뀌면 아군에 바로 반영한다. 체력 비율은 유지한다.
 * swap이 false면 새 영웅을 들이지 않고 능력치만 고친다(보스전 도중 교체로 회복하는 것을 막는다).
 */
export function syncAllies(b: Battle, inits: readonly UnitInit[], swap: boolean): void {
  const old = b.units.filter((u) => u.side === 0);
  const foes = b.units.filter((u) => u.side === 1);
  for (const u of old) {
    const init = inits.find((i) => i.key === u.init.key);
    if (!init) continue;
    const ratio = u.hp / u.maxHp;
    u.init = init;
    u.maxHp = Math.max(1, init.hp);
    u.hp = u.alive ? Math.max(1, u.maxHp * ratio) : 0;
    u.skillCd = init.skill ? Math.max(1.5, init.skill.cd * (1 - capped(init.mods, 'cdr'))) : 0;
  }
  if (!swap) return;
  const next = inits.map((init) => old.find((u) => u.init.key === init.key) ?? makeUnit(b, init, 0));
  b.units = [...next, ...foes];
}

/** 화면 없이 끝까지 계산한다. 건너뛰기와 밸런스 점검에 쓴다. */
export function runToEnd(b: Battle, maxSeconds = 180): 'win' | 'lose' {
  let guard = Math.ceil(maxSeconds / TICK) + 200;
  while (!b.over && guard > 0) {
    b.events.length = 0;
    stepBattle(b);
    guard -= 1;
  }
  if (!b.over) finish(b, 'lose');
  return b.over ?? 'lose';
}
