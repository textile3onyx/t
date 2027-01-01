import type { Equip, PartId } from '../data/equipment';
import type { FeatureId } from '../data/features';
import type { GrowthId } from '../data/growth';
import type { CrestId, GuildSkillLevels } from '../data/guild';
import type { Counts, GuideQuest } from '../data/quests';
import type { Reward } from '../data/rewards';
import type { BuffId } from '../data/shop';
import type { Worn } from '../data/skins';
import type { BannerId } from '../data/summon';
import type { UnitMode } from '../lib/format';

/** stage는 스테이지·보스·던전·토벌전·승급전에 모두 나간다. 결투장만 따로 짠다. */
export type PresetId = 'stage' | 'arena';
export const PRESET_IDS: readonly PresetId[] = ['stage', 'arena'];
export const PRESET_NAME: Record<PresetId, string> = {
  stage: '스테이지·보스덱',
  arena: '결투장덱',
};

export const SLOT_COUNT = 5;

export interface Preset {
  /** 출격 슬롯 1~5의 영웅. 1번은 언제나 주인공이다. 장비와 강화는 이 슬롯 번호에 귀속된다. */
  heroes: (string | null)[];
  /** 각 슬롯이 서 있는 칸(0~8). 칸 번호 = 행 * 3 + 열, 열 0 후열 · 1 중열 · 2 전열 */
  cells: number[];
  /** 신물 장착 칸 3개 */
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
  /** 남길 장비가 나왔을 때: 보관함에 넣고 계속하거나, 멈추고 바로 보여 준다 */
  hold: 'store' | 'ask';
  /** 보관함이 가득 차면 쓸 일 없는 장비부터 분해하고 계속한다 */
  tidy: boolean;
}

export type DamageTextMode = 'all' | 'crit' | 'off';

export interface Settings {
  sound: boolean;
  /** 배경음악. 효과음과 따로 켜고 끈다. */
  music: boolean;
  musicVolume: number;
  volume: number;
  unit: UnitMode;
  /** 끄면 파티클·투사체·흔들림 없이 타격만 그린다 */
  effects: boolean;
  damageText: DamageTextMode;
  /** 소환 연출을 건너뛰고 바로 결과를 연다 */
  skipSummon: boolean;
  /** 처음 얻은 고등급 영웅의 등장 컷신. 자동 스킵과 따로 끈다 */
  cutscene: boolean;
  /** 신명 폭주가 가득 차면 스스로 터진다. 끄면 눌러서 터뜨린다 */
  autoFever: boolean;
}

/** 일일·주간 숙제 장부. key가 바뀌면(날짜·주) 통째로 비운다. */
export interface Tally {
  key: string;
  counts: Counts;
  claimed: string[];
  /** 받은 활약도 보따리 수. 낮은 점수부터 차례로 받는다. */
  chests: number;
}

export type PickRarity = 'SR' | 'SSR' | 'UR';

/** 내 캐릭터. name이 비어 있으면 각성 창이 뜬다. */
export interface Profile {
  name: string;
  /** 이름을 바꾼 횟수. 첫 변경은 무료다. */
  renames: number;
  title: string;
  frame: string;
  /** 얻은 칭호 id와 'f:테두리 id' */
  earned: string[];
}

export interface ShopState {
  /** 오늘의 암시장 목록을 정하는 시드 */
  seed: number;
  /** 오늘 새로고침한 횟수. 첫 번째는 무료다. */
  refreshed: number;
  /** 오늘의 무료 보급을 받았는지 */
  free: boolean;
  /** 이번 목록에서 산 특가 */
  deals: string[];
  /** 오늘 산 묶음 횟수 */
  daily: Record<string, number>;
  /** 이번 주 교환 횟수 */
  weekly: Record<string, number>;
}

export interface ActiveOffer {
  /** `종류:단계` */
  id: string;
  until: number;
  /** 창을 한 번 열어 봤는지. 보기 전까지 아이콘이 타오른다 */
  seen: boolean;
}

/** 구버전 세이브를 옮긴 결과. 접속하면 한 번 보여 준다. */
export interface Notice {
  /** 조정 전후의 스테이지 */
  from: number;
  to: number;
  /** 잠긴 자리에서 내린 동료 */
  benched: string[];
  /** 사라진 콘텐츠의 재화를 바꿔 준 것 */
  paid: Reward | null;
  /** 지난 기록으로 소급해 받은 트로피 신물 */
  trophies: string[];
}

export interface GuildState {
  /** 가입한 문파. 직접 세웠으면 'own', 없으면 null */
  id: string | null;
  name: string;
  crest: CrestId;
  color: string;
  joined: number;
  /** 입단할 때 잰 내 토벌 피해. 문파원들의 전력을 여기에 맞춘다 */
  basis: number;
  coin: number;
  /** 오늘의 활동. key가 오늘이 아니면 비운다 */
  today: { key: string; attended: boolean; gold: number; dia: number; chests: number; tries: number; best: number };
  /** 역대 최고 피해, 지금까지 넣은 활동 점수 */
  best: number;
  points: number;
  skills: GuildSkillLevels;
  /** 이번 주 상점 구매 횟수 */
  shop: Record<string, number>;
  /** 화로 승급 지원 부탁: 부탁한 때의 화로 레벨과 시각, 지금까지 도운 문파원 수 */
  help: { anvil: number; at: number; done: number } | null;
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
  /** 화로 승급 풀무질 부적 */
  haste: number;
  /** 픽업 소환권 */
  pickup: number;
  /** 결투 주화와 영웅의 정수. 교환소에서 쓴다. */
  coin: number;
  essence: number;
  /** 등급 확정 소환권 */
  picks: Record<PickRarity, number>;

  stage: number;
  waves: number;
  autoBoss: boolean;
  /** 3배속은 버프가 있는 동안만 유지된다 */
  speed: 1 | 2 | 3;

  heroes: Record<string, HeroState>;
  presets: Record<PresetId, Preset>;
  gear: SlotGear[];
  selectedSlot: number;

  anvilLevel: number;
  anvilExp: number;
  /** 화로 승급이 끝나는 시각(ms). 0이면 승급 중이 아니다. */
  anvilEnd: number;
  boxesOpened: number;
  pending: Equip | null;
  autoForge: AutoForge;
  /** 한 번에 여는 보따리 수. 화로 레벨이 정한 것 가운데 하나다 */
  forgeCount: number;
  /** 장비 보관함. 최대 STASH_MAX개 */
  stash: Equip[];
  /** 보관함을 마지막으로 연 뒤 새로 들어온 장비 수 */
  stashNew: number;

  growth: Record<GrowthId, number>;
  tactics: Record<string, number>;
  summonCount: number;
  /** 배너별 픽업 천장 게이지 */
  pity: Record<BannerId, number>;
  mileage: number;
  /** 받은 소환 레벨 보상 수 */
  summonClaimed: number;
  /** 주인공 계급 번호 */
  rank: number;
  relics: Record<string, number>;

  dungeons: Record<DungeonId, DungeonState>;
  arena: ArenaState;
  /** 요괴 탑: 가장 높이 깬 층과, 다음 층에서 졌을 때의 전투력(0이면 아직 도전하지 않았다) */
  tower: { best: number; cp: number };

  /** 열린 콘텐츠와, 아직 축하 화면을 보지 않은 콘텐츠 */
  unlocked: FeatureId[];
  celebrate: FeatureId[];
  /** 끝낸 튜토리얼 묶음 */
  tutorials: string[];
  guide: GuideQuest;
  counters: Counts;
  daily: Tally;
  weekly: Tally;
  /** 업적별로 받은 단계 수 */
  achievements: Record<string, number>;
  /** 받은 스테이지 패스 칸 수 */
  pass: number;
  attendance: { count: number; last: string; supply: string };
  notice: Notice | null;

  profile: Profile;
  /** 얻은 장비 외형과 형상변환으로 고른 외형(없으면 실제 장비) */
  skins: string[];
  worn: Worn;
  /** 확인한 전투력 휘장 단계. -1이면 아직 재지 않았다 */
  cpTier: number;
  /** 최초 보상을 받은 가장 높은 챕터와 계급 */
  firsts: { chapter: number; rank: number };
  /** 지금 스테이지의 보스에게 연속으로 진 횟수 */
  bossLosses: number;
  offers: ActiveOffer[];
  /** 이미 열린 특가 */
  offerLog: string[];
  /** 오늘 쓴 광고 티켓 수 */
  adsUsed: number;
  /** 채팅 자랑 보상을 마지막으로 받은 날 */
  bragDay: string;
  guild: GuildState;
  /** 시작한 시각. 서버 유저들의 성장을 여기서부터 센다 */
  born: number;
  shop: ShopState;
  /** 버프가 끝나는 시각(ms) */
  buffs: Record<BuffId, number>;
  /** 월간 보급 패스: 끝나는 시각과 마지막으로 받은 날 */
  monthly: { until: number; last: string };
  /** 도깨비 장터: 장이 선 날짜, 가진 나무 궤, 이번 장터에서 바꾼 횟수 */
  market: { key: string; crates: number; bought: Record<string, number> };
  /** 백업 코드를 마지막으로 만든 시각(ms). 0이면 만든 적이 없다 */
  backupAt: number;

  day: string;
  lastSeen: number;
  settings: Settings;
}
