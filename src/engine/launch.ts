import { arenaPower, ARENA_TIME, FOE_OFFSETS, tierOf } from '../data/arena';
import { DUNGEONS, type DungeonReward } from '../data/dungeons';
import { RAID } from '../data/guild';
import { rankOf, TRIAL } from '../data/ranks';
import { REWARD_NAME, rewardEntries } from '../data/rewards';
import { killGold, THEMES, themeOf, type ThemeId } from '../data/stages';
import { formatNumber } from '../lib/format';
import { useGame } from '../store/gameStore';
import type { ArenaState, DungeonId } from '../store/types';
import { useUi } from '../store/uiStore';
import { adventureFoes, runMods, type AdventureRun } from './adventure';
import { battleController } from './battleController';
import { arenaFoe, arenaUnits, partyUnits, trialBoss, type ArenaFoe } from './encounterBuilder';
import { raidConfig, raidScore } from './guild';
import { trialReady } from './progress';
import { computeParty, partyOf } from './stats';

const DUNGEON_THEME: Record<DungeonId, ThemeId> = { golem: 'cathedral', brazier: 'ash', ruins: 'fungal' };

export function rewardLines(r: DungeonReward): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [];
  if (r.gold) lines.push({ label: '골드', value: formatNumber(r.gold) });
  if (r.scroll) lines.push({ label: '병법서', value: formatNumber(r.scroll) });
  if (r.stone) lines.push({ label: '강화석', value: formatNumber(r.stone) });
  if (r.box) lines.push({ label: '단조 상자', value: formatNumber(r.box) });
  if (r.haste) lines.push({ label: '단조 가속권', value: formatNumber(r.haste) });
  return lines;
}

/** 일일던전 도전. 보스·던전덱을 자동으로 쓴다. 열쇠는 이겼을 때만 줄어든다. */
export function launchDungeon(id: DungeonId, level: number): boolean {
  const s = useGame.getState();
  if (s.dungeons[id].keys < 1) return false;
  const def = DUNGEONS[id];
  const party = partyOf(s, 'boss');
  const built = def.build(level, Math.random);
  return battleController.startSpecial({
    mode: 'dungeon',
    title: `${def.name} ${level}단계`,
    sub: def.tip,
    foeName: def.name,
    theme: DUNGEON_THEME[id],
    config: { allies: partyUnits(party), allyTeam: party.teamMods, ...built },
    onEnd: (won) => {
      const title = `${def.name} ${level}단계`;
      const lines = won ? rewardLines(useGame.getState().dungeonCleared(id, level)) : [];
      useUi.setState({ result: { mode: 'dungeon', won, title, lines, dungeon: id } });
    },
  });
}

/** 주인공 승급 시험. 동료 없이 1:1로 싸우고 이기면 계급이 오른다. */
export function launchTrial(): boolean {
  const s = useGame.getState();
  if (!trialReady(s)) return false;
  const next = s.rank + 1;
  const def = rankOf(next);
  const party = partyOf(s, 'stage');
  const solo = { ...party, members: party.members.filter((m) => m.hero.leader) };
  return battleController.startSpecial({
    mode: 'trial',
    title: '승급 시험',
    sub: `${def.name}에 도전`,
    foeName: def.trial?.name ?? '',
    theme: themeOf(s.stage).id,
    config: { allies: partyUnits(solo), allyTeam: party.teamMods, waves: [trialBoss(next)], timeLimit: TRIAL.time },
    onEnd: (won) => {
      if (won) useGame.getState().trialCleared();
      const lines = won
        ? [{ label: '계급', value: `${rankOf(next - 1).name} → ${def.name}` }, { label: '내 캐릭터 능력치', value: `×${def.mult}` }]
        : [];
      useUi.setState({ result: { mode: 'trial', won, title: `${def.name} 승급 시험`, lines } });
    },
  });
}

/** 지금 목록에 보이는 결투 상대 3명 */
export function arenaFoes(arena: Pick<ArenaState, 'seed' | 'listScore'>): ArenaFoe[] {
  return FOE_OFFSETS.map((offset, i) => {
    const score = Math.max(0, arena.listScore + offset);
    return arenaFoe(arena.seed, i, arena.listScore, arenaPower(score), score);
  });
}

export function launchArena(foe: ArenaFoe): boolean {
  const s = useGame.getState();
  if (s.arena.tries < 1) return false;
  const party = partyOf(s, 'arena');
  return battleController.startSpecial({
    mode: 'arena',
    title: `결투 · ${foe.name}`,
    sub: `${tierOf(foe.score).name} ${foe.score}점`,
    foeName: foe.name,
    theme: 'cathedral',
    config: {
      allies: partyUnits(party), allyTeam: party.teamMods, waves: [arenaUnits(foe).units], rule: 'arena', timeLimit: ARENA_TIME,
    },
    onEnd: (won) => {
      const before = tierOf(useGame.getState().arena.score);
      const { delta, dia, coin } = useGame.getState().arenaResult(foe.index, foe.score, won);
      const after = tierOf(useGame.getState().arena.score);
      const lines = [
        { label: '승점', value: delta >= 0 ? `+${delta}` : `${delta}` },
        { label: '레드 다이아', value: `+${dia}` },
        { label: '결투 주화', value: `+${coin}` },
      ];
      if (after.id !== before.id) lines.push({ label: '등급', value: `${before.name} → ${after.name}` });
      useUi.setState({ result: { mode: 'arena', won, title: `vs ${foe.name}`, lines } });
    },
  });
}

/** 기사단 토벌전. 45초 동안 고대룡에게 준 피해가 점수다. 쓰러지거나 시간이 다해도 그때까지의 피해가 남는다. */
export function launchRaid(): boolean {
  const s = useGame.getState();
  if (!s.guild.id || s.guild.today.tries >= RAID.tries) return false;
  return battleController.startSpecial({
    mode: 'raid',
    title: '기사단 토벌전',
    sub: `${RAID.name} · ${RAID.time}초 동안 피해를 재는 전투`,
    foeName: RAID.name,
    theme: 'ash',
    config: raidConfig(s),
    onEnd: (_won, _hp, battle) => {
      const damage = raidScore(battle);
      const { place, before, reward } = useGame.getState().raidDone(damage);
      const lines = [
        { label: '누적 피해', value: formatNumber(damage) },
        { label: '기사단 순위', value: before === place ? `${place}위` : `${before}위 → ${place}위` },
        ...rewardEntries(reward).map(([key, n]) => ({ label: REWARD_NAME[key], value: `+${formatNumber(key === 'kills' ? Math.ceil(n * killGold(s.stage)) : n)}` })),
      ];
      useUi.setState({ result: { mode: 'raid', won: true, title: '토벌전 결과', lines, raid: { place, before } } });
    },
  });
}

/** 모험의 대기 중인 전투를 연다. 스테이지덱에 이번 모험의 기술과 축복을 더해 싸운다. */
export function launchAdventure(run: AdventureRun): boolean {
  if (run.pending?.type !== 'battle') return false;
  const foes = adventureFoes(run, run.pending.kind, Math.random);
  const party = computeParty(useGame.getState(), 'stage', runMods(run));
  const theme = THEMES[Math.floor((run.day - 1) / 12) % THEMES.length] ?? THEMES[0];
  return battleController.startSpecial({
    mode: 'adventure',
    title: foes.title,
    sub: run.pending.kind === 'boss' ? `Day ${run.day} 문지기` : `Day ${run.day}`,
    foeName: foes.title,
    theme: theme?.id ?? 'ash',
    config: { allies: partyUnits(party, run.hp), allyTeam: party.teamMods, waves: [foes.units], timeLimit: foes.time },
    onEnd: (won, hp) => useGame.getState().adventureBattleEnd(won, hp),
  });
}
