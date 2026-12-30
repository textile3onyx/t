import { ADV_RARITY, ADV_SKILL_MAP, ADV_SKILLS, type AdvRarity } from '../data/advSkills';
import { ENCOUNTERS, ENCOUNTER_MAP, type EncounterDef } from '../data/encounters';
import { getBoss, getMonster } from '../data/monsters';
import { addMods, scaleMods, type Mods } from '../data/mods';
import { enemyScale, killGold, THEMES } from '../data/stages';
import { clamp, pick, pickWeighted, type Rng } from '../lib/math';
import type { UnitInit } from './battle';
import { bossUnit, monsterUnit, placeMonsters } from './encounterBuilder';

export const LAST_DAY = 60;
export const BOSS_DAYS: readonly number[] = [15, 30, 45, 60];
const LOG_LIMIT = 160;

export type AdvTone = 'plain' | 'good' | 'bad' | 'battle' | 'gold' | 'boss';
export type AdvIconId =
  | 'sun' | 'campfire' | 'altar' | 'merchant' | 'chest' | 'ambush' | 'swords' | 'spring' | 'trap' | 'teacher'
  | 'book' | 'mimic' | 'fairy' | 'dice' | 'grave' | 'storm' | 'anvil' | 'mushroom' | 'wagon' | 'statue' | 'star'
  | 'mirror' | 'levelup' | 'skull' | 'crown' | 'flag';

export interface AdvLog {
  id: number;
  day: number;
  icon: AdvIconId;
  title: string;
  text: string;
  tone: AdvTone;
}

export type AdvBattleKind = 'normal' | 'elite' | 'boss' | 'mimic' | 'mirror' | 'caravan';

export type AdvPending =
  | { type: 'choice'; encounter: string }
  | { type: 'skill'; reason: 'level' | 'gift' | 'boss'; options: string[] }
  | { type: 'battle'; kind: AdvBattleKind };

export interface AdvLoot {
  gold: number;
  box: number;
  ticket: number;
  dia: number;
  memory: number;
}

export interface AdventureRun {
  chapter: number;
  day: number;
  /** 파티 전체가 공유하는 체력 비율 0~1 */
  hp: number;
  level: number;
  exp: number;
  coins: number;
  skills: Record<string, number>;
  /** 사건으로 얻은 이번 모험 한정 능력치 */
  boons: Mods;
  log: AdvLog[];
  pending: AdvPending | null;
  /** 이어서 열릴 스킬 선택 */
  picks: ('level' | 'gift' | 'boss')[];
  loot: AdvLoot;
  recent: string[];
  bosses: number;
  status: 'active' | 'win' | 'lose';
  seq: number;
}

export interface AdvContext {
  rng: Rng;
  /** 편성에 있는 직업. 일부 사건의 결과를 바꾼다. */
  classes: ReadonlySet<string>;
  stage: number;
}

export function newRun(chapter: number): AdventureRun {
  const run: AdventureRun = {
    chapter, day: 0, hp: 1, level: 1, exp: 0, coins: 30, skills: {}, boons: {}, log: [], pending: null, picks: ['gift'],
    loot: { gold: 0, box: 0, ticket: 0, dia: 0, memory: 0 }, recent: [], bosses: 0, status: 'active', seq: 0,
  };
  addLog(run, 'flag', '원정 시작', '화로의 불씨를 나눠 들고 성문을 나섰다. 예순 날 뒤의 새벽을 보러 간다.', 'plain');
  return run;
}

export function addLog(run: AdventureRun, icon: AdvIconId, title: string, text: string, tone: AdvTone): void {
  run.seq += 1;
  run.log.push({ id: run.seq, day: run.day, icon, title, text, tone });
  if (run.log.length > LOG_LIMIT) run.log.splice(0, run.log.length - LOG_LIMIT);
}

export function expNeed(level: number): number {
  return 30 + level * 9;
}

export function gainExp(run: AdventureRun, amount: number): void {
  run.exp += amount;
  while (run.exp >= expNeed(run.level)) {
    run.exp -= expNeed(run.level);
    run.level += 1;
    run.picks.push('level');
    addLog(run, 'levelup', `모험 레벨 ${run.level}`, '새로운 기술의 실마리를 잡았다.', 'good');
  }
}

export function changeHp(run: AdventureRun, delta: number): void {
  // 사건만으로는 쓰러지지 않는다. 패배는 전투에서만 난다.
  run.hp = clamp(run.hp + delta, 0.01, 1);
}

export function runMods(run: AdventureRun): Mods {
  const list: Mods[] = [run.boons];
  for (const [id, stacks] of Object.entries(run.skills)) {
    const def = ADV_SKILL_MAP.get(id);
    if (def) list.push(scaleMods(def.mods, stacks));
  }
  return addMods(...list);
}

function rollSkills(run: AdventureRun, rng: Rng, reason: 'level' | 'gift' | 'boss'): string[] {
  const order: AdvRarity[] = ['common', 'rare', 'legend', 'mythic'];
  const boost = reason === 'boss' ? [0, 1, 3, 5] : reason === 'gift' ? [0.6, 1.3, 1.6, 1.6] : [1, 1, 1, 1];
  const out: string[] = [];
  for (let i = 0; i < 3; i++) {
    const open = ADV_SKILLS.filter((s) => (run.skills[s.id] ?? 0) < s.max && !out.includes(s.id));
    if (open.length === 0) break;
    const weights = order.map((r, k) => (open.some((s) => s.rarity === r) ? ADV_RARITY[r].weight * (boost[k] ?? 1) : 0));
    const rarity = order[pickWeighted(weights, rng)];
    const pool = open.filter((s) => s.rarity === rarity);
    out.push(pick(pool.length > 0 ? pool : open, rng).id);
  }
  return out;
}

/** 대기 중인 스킬 선택이 있으면 선택 화면을 연다. */
export function settle(run: AdventureRun, rng: Rng): void {
  while (!run.pending && run.status === 'active' && run.picks.length > 0) {
    const reason = run.picks.shift() ?? 'level';
    const options = rollSkills(run, rng, reason);
    if (options.length > 0) run.pending = { type: 'skill', reason, options };
  }
}

function chooseEncounter(run: AdventureRun, rng: Rng): EncounterDef {
  const open = ENCOUNTERS.filter((e) => run.day >= (e.minDay ?? 1) && !run.recent.includes(e.id));
  const list = open.length > 0 ? open : ENCOUNTERS;
  return list[pickWeighted(list.map((e) => e.weight), rng)] ?? pick(list, rng);
}

/** [다음 날 진행] */
export function advanceDay(prev: AdventureRun, ctx: AdvContext): AdventureRun {
  if (prev.pending || prev.status !== 'active' || prev.day >= LAST_DAY) return prev;
  const run = structuredClone(prev);
  run.day += 1;
  gainExp(run, 9);
  if (BOSS_DAYS.includes(run.day)) {
    const name = bossOf(run).name;
    addLog(run, 'skull', `${run.day}일째의 문지기`, `길 끝에서 ${name}이(가) 기다리고 있다.`, 'boss');
    run.pending = { type: 'battle', kind: 'boss' };
    return run;
  }
  const enc = chooseEncounter(run, ctx.rng);
  run.recent = [...run.recent, enc.id].slice(-4);
  addLog(run, enc.icon, enc.name, pick(enc.texts, ctx.rng), enc.battle ? 'battle' : 'plain');
  if (enc.battle) run.pending = { type: 'battle', kind: enc.battle };
  else if (enc.choices) run.pending = { type: 'choice', encounter: enc.id };
  else if (enc.auto) {
    const result = enc.auto(run, ctx);
    addLog(run, enc.icon, enc.name, result.text, result.tone);
    gainExp(run, 0);
  }
  settle(run, ctx.rng);
  return run;
}

export function choose(prev: AdventureRun, index: number, ctx: AdvContext): AdventureRun {
  if (prev.pending?.type !== 'choice') return prev;
  const enc = ENCOUNTER_MAP.get(prev.pending.encounter);
  const choice = enc?.choices?.[index];
  if (!enc || !choice || (choice.cost ?? 0) > prev.coins) return prev;
  const run = structuredClone(prev);
  run.pending = null;
  run.coins -= choice.cost ?? 0;
  const result = choice.run(run, ctx);
  addLog(run, enc.icon, choice.label, result.text, result.tone);
  gainExp(run, 0); // 사건이 더한 경험치로 레벨업을 판정한다
  settle(run, ctx.rng);
  return run;
}

export function pickSkill(prev: AdventureRun, id: string, ctx: AdvContext): AdventureRun {
  if (prev.pending?.type !== 'skill' || !prev.pending.options.includes(id)) return prev;
  const def = ADV_SKILL_MAP.get(id);
  if (!def) return prev;
  const run = structuredClone(prev);
  run.pending = null;
  const stacks = Math.min(def.max, (run.skills[id] ?? 0) + 1);
  run.skills[id] = stacks;
  addLog(run, 'levelup', `${def.name}${stacks > 1 ? ` ${stacks}중첩` : ''}`, def.desc, 'good');
  settle(run, ctx.rng);
  return run;
}

/** 모험 일차의 스테이지 환산 난이도 */
export function adventurePower(chapter: number, day: number): number {
  return Math.max(1, (chapter - 1) * 8 - 2 + day * 0.4);
}

function bossOf(run: AdventureRun): { id: string; name: string } {
  const index = Math.max(0, BOSS_DAYS.findIndex((d) => run.day <= d));
  const theme = THEMES[(run.chapter - 1 + index) % THEMES.length] ?? THEMES[0]!;
  return { id: theme.boss, name: getBoss(theme.boss).name };
}

export function adventureFoes(run: AdventureRun, kind: AdvBattleKind, rng: Rng): { title: string; units: UnitInit[]; time: number } {
  const scale = enemyScale(adventurePower(run.chapter, run.day));
  const theme = THEMES[Math.floor((run.day - 1) / 12) % THEMES.length] ?? THEMES[0]!;
  const many = (n: number, mult: { hp: number; atk: number }) => {
    const ids = Array.from({ length: n }, () => pick(theme.monsters, rng));
    return placeMonsters(ids, rng).map(({ id, cell }) => monsterUnit(getMonster(id), scale, cell, mult));
  };
  switch (kind) {
    case 'boss': {
      const boss = bossOf(run);
      return { title: boss.name, units: [bossUnit(boss.id, scale, { hp: 13, atk: 1.8 }, 2.2)], time: 60 };
    }
    case 'elite': {
      const id = pick(theme.monsters, rng);
      const elite = monsterUnit(getMonster(id), scale, 4, { hp: 5.5, atk: 1.7 }, 1.55);
      elite.name = `정예 ${elite.name}`;
      const guards = placeMonsters([pick(theme.monsters, rng), pick(theme.monsters, rng)], rng)
        .filter((g) => g.cell !== 4)
        .map(({ id: gid, cell }) => monsterUnit(getMonster(gid), scale, cell));
      return { title: '정예 전투', units: [elite, ...guards], time: 60 };
    }
    case 'mimic':
      return { title: '미믹', units: [monsterUnit(getMonster('mimic'), scale, 5, { hp: 4.5, atk: 1.6 }, 1.5)], time: 60 };
    case 'mirror':
      return { title: '그림자 거울', units: [monsterUnit(getMonster('mirror'), scale, 4, { hp: 7, atk: 1.9 }, 1.7)], time: 60 };
    case 'caravan':
      return { title: '마차 습격단', units: many(5, { hp: 1.1, atk: 1 }), time: 60 };
    default:
      return { title: '조우 전투', units: many(3 + (run.day > 30 ? 1 : 0), { hp: 1.2, atk: 1 }), time: 60 };
  }
}

/** 전투 결과를 모험에 반영한다. hp는 전투가 끝난 시점의 파티 체력 비율. */
export function finishBattle(prev: AdventureRun, won: boolean, hp: number, ctx: AdvContext): AdventureRun {
  if (prev.pending?.type !== 'battle') return prev;
  const kind = prev.pending.kind;
  const run = structuredClone(prev);
  run.pending = null;
  if (!won) {
    run.hp = 0;
    run.status = 'lose';
    addLog(run, 'skull', '원정 중단', `${run.day}일째, 더 나아갈 수 없었다. 모은 것을 챙겨 돌아간다.`, 'bad');
    return run;
  }
  run.hp = clamp(hp, 0.01, 1);
  let after = 0.03;
  for (const [id, stacks] of Object.entries(run.skills)) after += (ADV_SKILL_MAP.get(id)?.afterHeal ?? 0) * stacks;
  changeHp(run, after);
  const gold = killGold(ctx.stage);
  const hpText = `남은 체력 ${Math.round(run.hp * 100)}%.`;
  switch (kind) {
    case 'boss':
      run.bosses += 1;
      run.loot.gold += gold * 80;
      run.loot.box += 12;
      run.loot.dia += 120;
      run.loot.ticket += 2;
      run.coins += 60;
      changeHp(run, 0.35);
      addLog(run, 'crown', '문지기 격파', `길이 열렸다. 하룻밤을 쉬며 체력 35%를 회복했다.`, 'boss');
      run.picks.push('boss');
      gainExp(run, 45);
      break;
    case 'elite':
      run.loot.gold += gold * 25;
      run.loot.box += 4;
      run.coins += 30;
      addLog(run, 'swords', '정예 격파', `주화 30닢과 상자 4개를 챙겼다. ${hpText}`, 'good');
      gainExp(run, 32);
      break;
    case 'mimic':
      run.loot.gold += gold * 40;
      run.loot.box += 8;
      run.coins += 40;
      addLog(run, 'chest', '미믹의 배 속', `상자 8개와 주화 40닢이 나왔다. ${hpText}`, 'gold');
      gainExp(run, 24);
      break;
    case 'mirror':
      run.loot.memory += 6;
      addLog(run, 'mirror', '거울이 깨졌다', `조각마다 다른 기억이 비친다. 고대의 기억 6개를 얻었다. ${hpText}`, 'good');
      run.picks.push('boss');
      gainExp(run, 30);
      break;
    case 'caravan':
      run.loot.gold += gold * 20;
      run.loot.ticket += 1;
      run.coins += 45;
      addLog(run, 'wagon', '마차를 구했다', `상인이 소환권 1장과 주화 45닢을 쥐여 주었다. ${hpText}`, 'gold');
      gainExp(run, 24);
      break;
    default:
      run.loot.gold += gold * 10;
      run.loot.box += 1;
      run.coins += 12;
      addLog(run, 'swords', '승리', `주화 12닢을 주웠다. ${hpText}`, 'good');
      gainExp(run, 16);
  }
  if (run.day >= LAST_DAY) {
    run.status = 'win';
    run.picks = [];
    run.pending = null;
    addLog(run, 'flag', '예순 번째 새벽', '재가 걷히고 해가 떴다. 원정대가 돌아간다.', 'boss');
    return run;
  }
  settle(run, ctx.rng);
  return run;
}

export interface AdvRewards extends AdvLoot {
  relics: number;
}

/** 도달 일차 보상: 고대의 기억은 일차에 비례하고, 유물은 넘긴 문지기 수만큼 받는다. */
export function runRewards(run: AdventureRun): AdvRewards {
  const reached = run.status === 'lose' ? Math.max(0, run.day - 1) : run.day;
  return {
    ...run.loot,
    memory: run.loot.memory + Math.floor(reached * (0.6 + 0.2 * run.chapter)),
    relics: run.bosses,
  };
}
