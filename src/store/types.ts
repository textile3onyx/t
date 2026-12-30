import type { Equip, PartId } from '../data/equipment';
import type { GrowthId } from '../data/growth';
import type { UnitMode } from '../lib/format';
import type { AdventureRun } from '../engine/adventure';

export type PresetId = 'stage' | 'boss' | 'arena';
export const PRESET_IDS: readonly PresetId[] = ['stage', 'boss', 'arena'];
export const PRESET_NAME: Record<PresetId, string> = {
  stage: '스테이지덱',
  boss: '보스·던전덱',
  arena: '결투장덱',
};

export const SLOT_COUNT = 5;

export interface Preset {
  /** 출격 슬롯 1~5의 영웅. 장비와 강화는 이 슬롯 번호에 귀속된다. */
  heroes: (string | null)[];
  /** 각 슬롯이 서 있는 칸(0~8). 칸 번호 = 행 * 3 + 열, 열 0 후열 · 1 중열 · 2 전열 */
  cells: number[];
  /** 유물 장착 칸: 어처구니 1 + 고대의 유물 2 */
  relics: (string | null)[];
}

export interface HeroState {
  star: number;
  shards: number;
}

export interface SlotGear {
  items: Partial<Record<PartId, Equip>>;
  enhance: Record<PartId, number>;
}

export type DungeonId = 'golem' | 'brazier' | 'ruins';

export interface DungeonState {
  best: number;
  keys: number;
}

export interface ArenaState {
  score: number;
  tries: number;
  wins: number;
  losses: number;
  /** 상대 목록을 만드는 시드. 새로고침하면 바뀐다. */
  seed: number;
  /** 목록을 만들 때의 내 승점. 한 판 이겨도 남은 상대가 바뀌지 않게 고정한다. */
  listScore: number;
  beaten: number[];
  dailyClaimed: boolean;
  /** 최초 달성 보상을 받은 가장 높은 티어 번호 */
  tierClaimed: number;
}

export interface AutoForge {
  on: boolean;
  gradeOn: boolean;
  grade: number;
  cpOn: boolean;
  /** 전투력 비교 기준: 선택한 슬롯 또는 5개 슬롯 전체 */
  scope: 'slot' | 'all';
}

export interface Settings {
  sound: boolean;
  volume: number;
  unit: UnitMode;
}

/** LocalStorage에 저장되는 전체 상태 */
export interface SaveState {
  userLevel: number;
  userExp: number;
  gold: number;
  dia: number;
  ticket: number;
  box: number;
  stone: number;
  scroll: number;
  memory: number;

  stage: number;
  waves: number;
  autoBoss: boolean;
  speed: 1 | 2;

  heroes: Record<string, HeroState>;
  presets: Record<PresetId, Preset>;
  gear: SlotGear[];
  selectedSlot: number;

  anvilLevel: number;
  anvilExp: number;
  boxesOpened: number;
  pending: Equip | null;
  autoForge: AutoForge;

  growth: Record<GrowthId, number>;
  tactics: Record<string, number>;
  summonCount: number;
  relics: Record<string, number>;

  adventure: { chapter: number; bestDay: number; run: AdventureRun | null };
  dungeons: Record<DungeonId, DungeonState>;
  arena: ArenaState;

  day: string;
  lastSeen: number;
  settings: Settings;
}
