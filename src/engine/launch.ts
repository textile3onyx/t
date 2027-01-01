import { arenaPower, ARENA_TIME, FOE_OFFSETS, tierOf } from '../data/arena';
import { DUNGEONS, type DungeonReward } from '../data/dungeons';
import { ELEMENTS } from '../data/elements';
import { RAID } from '../data/guild';
import { rankFirstDia, rankOf, TRIAL } from '../data/ranks';
import { REWARD_NAME, rewardEntries, type Reward } from '../data/rewards';
import { RELIC_MAP } from '../data/relics';
import { killGold, themeOf, type ThemeId } from '../data/stages';
import { formatNumber } from '../lib/format';
import { useGame } from '../store/gameStore';
import type { ArenaState, DungeonId } from '../store/types';
import { useUi } from '../store/uiStore';
import { battleController } from './battleController';
import { arenaFoe, arenaUnits, partyUnits, trialBoss, type ArenaFoe } from './encounterBuilder';
import { raidConfig, raidScore } from './guild';
import { trialReady } from './progress';
import { partyOf } from './stats';
import { floorFoe } from './tower';

const DUNGEON_THEME: Record<DungeonId, ThemeId> = { golem: 'cathedral', brazier: 'ash', ruins: 'fungal' };

export function rewardLines(r: DungeonReward): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [];
  if (r.gold) lines.push({ label: '엽전', value: formatNumber(r.gold) });
  if (r.scroll) lines.push({ label: '병법서', value: formatNumber(r.scroll) });
  if (r.stone) lines.push({ label: '강화석', value: formatNumber(r.stone) });
  if (r.box) lines.push({ label: '도깨비 보따리', value: formatNumber(r.box) });
  if (r.haste) lines.push({ label: '풀무질 부적', value: formatNumber(r.haste) });
  if (r.memory) lines.push({ label: '고대의 기억', value: formatNumber(r.memory) });
  return lines;
}

function gainLines(reward: Reward, stage: number): { label: string; value: string }[] {
  return rewardEntries(reward).map(([key, n]) => ({ label: REWARD_NAME[key], value: `+${formatNumber(key === 'kills' ? Math.ceil(n * killGold(stage)) : n)}` }));
}

/** 일일던전 도전. 스테이지·보스덱이 그대로 나간다. 열쇠는 이겼을 때만 줄어든다. */
export function launchDungeon(id: DungeonId, level: number): boolean {
  const s = useGame.getState();
  if (s.dungeons[id].keys < 1) return false;
  const def = DUNGEONS[id];
  const party = partyOf(s, 'stage');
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
      const lines: { label: string; value: string }[] = [];
      if (won) {
        const { reward, trophies } = useGame.getState().dungeonCleared(id, level);
        lines.push(...rewardLines(reward), ...trophies.map((t) => ({ label: '트로피', value: RELIC_MAP.get(t)?.name ?? '' })));
      }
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
      const first = next > useGame.getState().firsts.rank;
      if (won) useGame.getState().trialCleared();
      const lines = won
        ? [
            { label: '계급', value: `${rankOf(next - 1).name} → ${def.name}` },
            { label: '내 캐릭터 능력치', value: `×${def.mult}` },
            ...(first ? [{ label: '여의주', value: `+${rankFirstDia(next)}` }] : []),
          ]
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
        { label: '여의주', value: `+${dia}` },
        { label: '결투 주화', value: `+${coin}` },
      ];
      if (after.id !== before.id) lines.push({ label: '등급', value: `${before.name} → ${after.name}` });
      useUi.setState({ result: { mode: 'arena', won, title: `vs ${foe.name}`, lines } });
    },
  });
}

/** 요괴 탑의 다음 층. 도전 횟수 제한이 없고, 지면 그때의 전투력을 적어 두었다가 강해졌을 때 알린다. */
export function launchTower(): boolean {
  const s = useGame.getState();
  const foe = floorFoe(s.tower.best + 1);
  const { floor, trait } = foe.plan;
  const party = partyOf(s, 'stage');
  return battleController.startSpecial({
    mode: 'tower',
    title: `요괴 탑 ${floor}층`,
    sub: `${foe.name} · 약점 ${ELEMENTS[foe.weak].name} · ${trait.name}`,
    foeName: foe.name,
    theme: foe.theme,
    config: { allies: partyUnits(party), allyTeam: party.teamMods, waves: [foe.units], rule: 'tower', timeLimit: foe.time },
    onEnd: (won) => {
      const reward = won ? useGame.getState().towerCleared(floor) : null;
      if (!won) useGame.getState().towerLost();
      useUi.setState({ result: { mode: 'tower', won, title: `요괴 탑 ${floor}층`, lines: reward ? gainLines(reward, s.stage) : [], weak: foe.weak } });
    },
  });
}

/** 문파 토벌전. 45초 동안 흑이무기에게 준 피해가 점수다. 쓰러지거나 시간이 다해도 그때까지의 피해가 남는다. */
export function launchRaid(): boolean {
  const s = useGame.getState();
  if (!s.guild.id || s.guild.today.tries >= RAID.tries) return false;
  return battleController.startSpecial({
    mode: 'raid',
    title: '문파 토벌전',
    sub: `${RAID.name} · ${RAID.time}초 동안 피해를 재는 전투`,
    foeName: RAID.name,
    theme: 'ash',
    config: raidConfig(s),
    onEnd: (_won, battle) => {
      const damage = raidScore(battle);
      const { place, before, reward } = useGame.getState().raidDone(damage);
      const lines = [
        { label: '누적 피해', value: formatNumber(damage) },
        { label: '문파 순위', value: before === place ? `${place}위` : `${before}위 → ${place}위` },
        ...gainLines(reward, s.stage),
      ];
      useUi.setState({ result: { mode: 'raid', won: true, title: '토벌전 결과', lines, raid: { place, before } } });
    },
  });
}
