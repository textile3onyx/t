import { BRAZIER, GOLEM, RUINS, type BattleConfig, type UnitInit } from '../engine/battle';
import { bossUnit, monsterUnit, placeMonsters } from '../engine/encounterBuilder';
import { pick, safe, type Rng } from '../lib/math';
import type { DungeonId } from '../store/types';
import { getMonster } from './monsters';
import { enemyScale, killGold, THEMES } from './stages';

export const DUNGEON_IDS: readonly DungeonId[] = ['golem', 'brazier', 'ruins'];
export const DAILY_KEYS = 3;

export interface DungeonReward {
  gold?: number;
  scroll?: number;
  stone?: number;
  box?: number;
  haste?: number;
  /** 신물을 강화하는 고대의 기억 */
  memory?: number;
}

export interface DungeonDef {
  id: DungeonId;
  name: string;
  gimmick: string;
  tip: string;
  color: string;
  time: number;
  rewardName: string;
  reward: (level: number) => DungeonReward;
  build: (level: number, rng: Rng) => Pick<BattleConfig, 'waves' | 'rule' | 'timeLimit' | 'guardHits' | 'waveHeal' | 'intermission'>;
}

/** 던전 단계의 스테이지 환산 난이도 */
export function dungeonPower(level: number): number {
  return 15 + (level - 1) * 2.5;
}

/** 세 던전 모두 풀무질 부적을 함께 준다. */
export function dungeonHaste(level: number): number {
  return 1 + Math.floor(level / 5);
}

/** 세 던전 모두 고대의 기억을 함께 준다. */
export function dungeonMemory(level: number): number {
  return 2 + Math.floor(level / 3);
}

export function golemGuardHits(level: number): number {
  return Math.min(240, 36 + level * 5);
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

export const DUNGEONS: Record<DungeonId, DungeonDef> = {
  golem: {
    id: 'golem', name: '황금 장승의 돌담', color: '#e8b64a', time: 60, rewardName: '엽전',
    gimmick: `돌담이 서 있는 동안 모든 타격은 1로 고정된다. 타수를 다 깎으면 ${GOLEM.open}초 동안 무너져 ${pct(GOLEM.exposed)} 피해를 받는다.`,
    tip: '난타하는 번개야차, 받아치는 퇴마검객을 세워 타수를 늘리세요.',
    reward: (level) => ({ gold: safe(killGold(dungeonPower(level) + 3) * 480), haste: dungeonHaste(level), memory: dungeonMemory(level) }),
    build: (level) => ({
      rule: 'golem', timeLimit: 60, guardHits: golemGuardHits(level),
      waves: [[bossUnit('goldGolem', enemyScale(dungeonPower(level)), { hp: 13, atk: 1.6 }, 2.4)]],
    }),
  },
  brazier: {
    id: 'brazier', name: '꺼지지 않는 불가마', color: '#ff7a3a', time: 75, rewardName: '병법서',
    gimmick: `${BRAZIER.every}초마다 전체 화상(최대 생명력 ${pct(BRAZIER.damage)} 이상)을 뿜는다. 보호막이 있으면 막아낸다. 광역 피해는 ${pct(BRAZIER.aoe)}만, 단일 피해는 ${pct(BRAZIER.single)} 들어간다.`,
    tip: '금강역사의 보호막으로 버티고 단일 폭딜을 집중하세요.',
    reward: (level) => ({ scroll: Math.floor(12 + level * 5), haste: dungeonHaste(level), memory: dungeonMemory(level) }),
    build: (level) => ({
      rule: 'brazier', timeLimit: 75,
      waves: [[bossUnit('brazier', enemyScale(dungeonPower(level)), { hp: 26, atk: 1.2 }, 2.3)]],
    }),
  },
  ruins: {
    id: 'ruins', name: '옛 절터 방어전', color: '#7fc7a0', time: 60, rewardName: '강화석·도깨비 보따리',
    gimmick: `60초 안에 여덟 무리를 모두 쓰러뜨려야 한다. 광역 피해는 ${pct(RUINS.aoe)}, 단일 피해는 ${pct(RUINS.single)} 들어간다.`,
    tip: '음양술사와 전체 스킬로 한꺼번에 쓸어 담으세요.',
    reward: (level) => ({ stone: Math.floor(30 + level * 9), box: Math.floor(10 + level * 2), haste: dungeonHaste(level), memory: dungeonMemory(level) }),
    build: (level, rng) => {
      const scale = enemyScale(dungeonPower(level));
      const theme = THEMES[(level - 1) % THEMES.length] ?? THEMES[0]!;
      const waves = Array.from({ length: 8 }, (_, i): UnitInit[] => {
        const ids = Array.from({ length: 6 + Math.floor(i / 3) }, () => pick(theme.monsters, rng));
        return placeMonsters(ids, rng).map(({ id, cell }) => monsterUnit(getMonster(id), scale, cell, { hp: 0.62, atk: 0.42 }, 0.9));
      });
      return { rule: 'ruins', timeLimit: 60, waves, intermission: 0.5, waveHeal: 0.05 };
    },
  },
};
