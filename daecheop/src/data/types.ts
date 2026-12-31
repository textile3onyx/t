import type { ClassId } from './classes';
import type { TerrainId } from './terrain';

export type FactionId = 'goguryeo' | 'sui' | 'tang' | 'goryeo' | 'khitan';
export type Side = 'ally' | 'enemy';
export type Theme = 'summer' | 'autumn' | 'winter' | 'thaw' | 'night';
export type Weather = 'blizzard' | 'southwind';

/**
 * 적의 움직임.
 * attack 가장 가까운 상대를 쫓는다 · hold 누가 닿을 때까지 자리를 지킨다 · guard 끝까지 자리를 뜨지 않는다
 * goal 목표 칸으로 밀고 간다 · flee 탈출 칸으로 달아난다
 */
export type AiMode = 'attack' | 'hold' | 'guard' | 'goal' | 'flee';

/** 장수의 계책. 쓰고 나면 `cd`차례를 쉰다. */
export type SkillDef = { name: string; cd: number; text: string } & (
  /** 붙어 있는 적 모두를 벤다. 반격받지 않는다. */
  | { kind: 'whirl'; mult: number }
  /** 한 부대를 세게 친다. 반격받지 않는다. */
  | { kind: 'strike'; rmin: number; rmax: number; mult: number }
  /** 한 부대의 공격과 방어를 깎는다. 행동을 쓰지 않는다. */
  | { kind: 'taunt'; range: number; atk: number; def: number; turns: number }
  /** 둘레의 아군을 북돋우고 병력을 채운다. */
  | { kind: 'rally'; radius: number; atk: number; heal: number; turns: number }
  /** 행동을 마친 아군 하나를 다시 움직이게 한다. */
  | { kind: 'command'; range: number }
);

/** 늘 켜져 있는 특성 */
export type PassiveDef = { name: string; text: string } & (
  /** 둘레의 아군이 강해진다 */
  | { kind: 'aura'; radius: number; atk: number; def: number }
  /** 붙어 있는 적의 공격이 무뎌진다 */
  | { kind: 'dread'; atk: number }
  /** 적을 쓰러뜨리면 차례마다 한 번 다시 움직인다 */
  | { kind: 'pursuit' }
);

export interface UnitKind {
  id: string;
  name: string;
  cls: ClassId;
  faction: FactionId;
  sprite: string;
  /** 병종 기본값에 더하는 능력치 */
  hp?: number;
  atk?: number;
  def?: number;
  mov?: number;
  rmin?: number;
  rmax?: number;
  hero?: boolean;
  /** 벼슬이나 자리 */
  title?: string;
  /** 한 줄 소개. 기록에 근거한 것만 적는다. */
  bio?: string;
  skill?: SkillDef;
  passive?: PassiveDef;
}

export interface Placement {
  kind: string;
  x: number;
  y: number;
  ai?: AiMode;
  /** 0 보통 · 1 정예 · 2 최정예 */
  elite?: number;
  /** 대본이 이 부대를 가리킬 이름 */
  tag?: string;
  /** 쓰러지면 패배 */
  vital?: boolean;
  boss?: boolean;
  /** 잠들어 있다. 맞거나 곁에서 싸움이 나면 깬다. */
  asleep?: boolean;
  /** 처음부터 지쳐 있는 부대의 병력 비율(0~1) */
  worn?: number;
}

export type Objective =
  /** 적을 모두 물리친다 */
  | { kind: 'rout' }
  /** `tag`가 붙은 적장을 물리친다 */
  | { kind: 'boss'; tag: string }
  /** 적 `need`부대를 물리친다. `maxEscape`보다 많이 달아나면 진다. */
  | { kind: 'kills'; need: number; maxEscape: number }
  /** `turns`차례를 버틴다 */
  | { kind: 'survive'; turns: number }
  /** `count`번 싸워 준 뒤 주장이 탈출 칸에 닿는다 */
  | { kind: 'lure'; count: number }
  /** 목표 칸을 모두 차지한 채 적의 차례를 `hold`번 넘긴다 */
  | { kind: 'seize'; hold: number };

export type Stratagem = { name: string; text: string; from: number } & (
  /** 여울과 강기슭의 모든 부대가 피해를 입고, `turns`차례 동안 여울이 끊긴다 */
  | { kind: 'flood'; ford: number; low: number; turns: number }
  /** 숨겨 둔 부대가 나타나 바로 움직인다 */
  | { kind: 'ambush'; units: Placement[] }
);

export type Trigger =
  | { at: 'start' }
  | { at: 'turn'; turn: number }
  | { at: 'death'; tag: string }
  | { at: 'lure' }
  | { at: 'stratagem' }
  | { at: 'seized' }
  | { at: 'wake' };

export type Step =
  | { say: string; who: string }
  | { banner: string; sub?: string; tone?: 'info' | 'good' | 'bad' }
  | { spawn: Placement[]; side: Side }
  | { tiles: { x: number; y: number; to: TerrainId }[] }
  | { hurt: [number, number][]; amount: number }
  | { weather: Weather | null }
  | { wake: true }
  | { ai: AiMode; tag: string }
  | { objective: Objective; text: string };

export interface ScriptEvent {
  when: Trigger;
  steps: Step[];
}

export interface BattleDef {
  id: string;
  chapter: number;
  title: string;
  /** 기록의 연월 */
  date: string;
  place: string;
  theme: Theme;
  /** 한 줄이 한 행. 글자는 `GLYPH`를 따른다. */
  map: string[];
  allies: Placement[];
  enemies: Placement[];
  objective: Objective;
  /** 화면에 적는 승리 조건 */
  goalText: string;
  loseText: string;
  /** 아군이 닿아야 하거나(유인·점령) 적이 달아나는(탈출) 칸 */
  exits?: [number, number][];
  /** 적이 밟으면 지는 칸 */
  base?: [number, number][];
  /** 차지해야 하는 칸 */
  seize?: [number, number][];
  /** 이 차례를 넘기면 진다 */
  turnLimit?: number;
  stratagem?: Stratagem;
  script: ScriptEvent[];
  /** 전투 앞의 이야기 */
  briefing: string[];
  /** 이기고 난 뒤의 이야기 */
  epilogue: string[];
  /** 기록에 있는 것과 이 게임이 지어낸 것을 가르는 주석 */
  note: string;
  /** 별 셋을 받는 차례 수 */
  par: number;
  /** 별 둘을 받는 아군 손실 한도 */
  maxLoss: number;
  /** 첫 전투의 조작 안내 */
  tips?: string[];
}

export interface ChapterDef {
  id: number;
  title: string;
  years: string;
  hero: string;
  foe: string;
  blurb: string;
  battles: string[];
}
