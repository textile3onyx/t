import type { ClassId } from '../data/classes';
import type { TerrainId } from '../data/terrain';
import type { AiMode, BattleDef, FactionId, Objective, PassiveDef, Side, SkillDef, Weather } from '../data/types';

export interface Buff {
  name: string;
  atk: number;
  def: number;
  /** 이 부대의 차례가 끝날 때마다 하나씩 준다 */
  turns: number;
}

export interface Unit {
  uid: number;
  kind: string;
  side: Side;
  name: string;
  cls: ClassId;
  faction: FactionId;
  sprite: string;
  hero: boolean;
  vital: boolean;
  boss: boolean;
  tag: string;
  elite: number;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  mov: number;
  rmin: number;
  rmax: number;
  x: number;
  y: number;
  /** 이번 차례에 자리를 옮겼다 */
  moved: boolean;
  /** 이번 차례의 행동을 마쳤다 */
  done: boolean;
  ai: AiMode;
  asleep: boolean;
  /** 계책을 다시 쓸 때까지 남은 차례 */
  cd: number;
  skill: SkillDef | null;
  passive: PassiveDef | null;
  buffs: Buff[];
  alive: boolean;
  escaped: boolean;
  /** 이번 차례에 추격을 이미 썼다 */
  pursued: boolean;
}

export interface Battle {
  def: BattleDef;
  w: number;
  h: number;
  tiles: TerrainId[];
  units: Unit[];
  nextUid: number;
  turn: number;
  phase: Side;
  result: 'win' | 'lose' | null;
  reason: string;
  objective: Objective;
  goalText: string;
  /** 쓰러뜨린 적, 잃은 아군, 달아난 적 */
  kills: number;
  losses: number;
  escaped: number;
  /** 유인전에서 치른 교전 */
  lure: number;
  /** 목표 칸을 지켜 낸 적의 차례 */
  held: number;
  /** 물이 불어 여울이 끊긴 남은 차례 */
  flood: number;
  stratagemUsed: boolean;
  weather: Weather | null;
  /** 이미 벌어진 대본 */
  fired: boolean[];
  /** 적의 차례에 아직 움직이지 않은 부대 */
  order: number[];
  exits: number[];
  base: number[];
  seize: number[];
}

/** 엔진이 남기는 사건. 화면은 이것을 차례대로 재생한다. */
export type Ev =
  | { t: 'phase'; side: Side; turn: number }
  | { t: 'move'; uid: number; path: number[] }
  | {
      t: 'attack'; uid: number; target: number; dmg: number; edge: 1 | 0 | -1; kill: boolean;
      counter: boolean; skill: string | null;
    }
  | { t: 'hurt'; uid: number; dmg: number; kill: boolean; cause: 'flood' | 'cold' | 'collapse' }
  | { t: 'heal'; uid: number; amount: number }
  | { t: 'buff'; uid: number; text: string; good: boolean }
  | { t: 'skill'; uid: number; name: string }
  | { t: 'again'; uid: number; text: string }
  | { t: 'spawn'; uid: number }
  | { t: 'escape'; uid: number }
  | { t: 'wake'; uids: number[] }
  | { t: 'say'; who: string; name: string; sprite: string; faction: FactionId | null; text: string }
  | { t: 'banner'; text: string; sub: string; tone: 'info' | 'good' | 'bad' }
  | { t: 'tiles' }
  | { t: 'flood'; on: boolean }
  | { t: 'weather'; kind: Weather | null }
  | { t: 'objective' }
  | { t: 'end'; result: 'win' | 'lose'; reason: string };
