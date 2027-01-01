import { create } from 'zustand';
import type { ElementId } from '../data/elements';
import type { TabId } from '../data/features';
import type { Reward } from '../data/rewards';
import type { MeterRow } from '../engine/meter';
import type { DungeonId } from './types';

export type { TabId };

export type BattleMode = 'stage' | 'boss' | 'dungeon' | 'arena' | 'trial' | 'raid' | 'tower';

/** 화면 전체에서 여는 팝업. 한 번에 하나만 뜬다. */
export type SheetId = 'quest' | 'achievement' | 'benefit' | 'rank' | 'settings' | 'profile' | 'guild';

/** 전투 화면의 진행 상황. 저장하지 않는다. */
export interface Hud {
  mode: BattleMode;
  title: string;
  timeLeft: number;
  timeLimit: number;
  foeHp: number;
  foeName: string;
  turn: number;
  /** 폭주 게이지 0~1. 폭주 중에는 남은 시간의 비율, 폭주가 없는 전투는 -1 */
  fever: number;
  raging: boolean;
  /** 토벌전 누적 피해 */
  score: number;
}

export interface Toast {
  id: number;
  text: string;
  tone: 'info' | 'good' | 'bad';
}

export interface OfflineReward {
  seconds: number;
  gold: number;
  exp: number;
  box: number;
  ticket: number;
  scroll: number;
  stone: number;
}

export interface BattleResult {
  mode: Exclude<BattleMode, 'stage' | 'boss'>;
  won: boolean;
  title: string;
  lines: { label: string; value: string }[];
  dungeon?: DungeonId;
  /** 토벌전: 내 순위와 이전 순위 */
  raid?: { place: number; before: number };
  /** 요괴 탑: 그 층의 약점 */
  weak?: ElementId;
}

/** 띄워 둔 유저 염탐 창 */
export interface PeekUser {
  id: string;
}

export interface UiState {
  tab: TabId;
  hud: Hud;
  toasts: Toast[];
  offline: OfflineReward | null;
  result: BattleResult | null;
  sheet: SheetId | null;
  /** 방금 받은 보상 묶음 */
  gained: { id: number; title: string; reward: Reward } | null;
  /** 영웅 탭에서 보고 있는 화면 */
  heroView: 'heroes' | 'party' | 'relics' | 'bonds';
  fieldView: 'daily' | 'arena' | 'tower';
  summonView: 'pickup' | 'normal';
  shopView: 'deals' | 'exchange' | 'buffs' | 'packs';
  growthView: 'gold' | 'tactic';
  guildView: 'attend' | 'raid' | 'skill' | 'shop';
  benefitView: 'attend' | 'pass';
  anvilOpen: boolean;
  /** 홈의 슬롯 강화 창 */
  enhanceOpen: boolean;
  powerSave: boolean;
  /** 전투 화면의 접이식 옵션이 펼쳐져 있는지 */
  optionsOpen: boolean;
  meterOn: boolean;
  meter: MeterRow[];
  /** 채팅 서랍이 열려 있는지와 보고 있는 갈래 */
  chat: 'all' | 'guild' | 'system' | null;
  peek: PeekUser | null;
  /** 띄워 둔 특가와, 광고를 보고 받는 중인 특가 */
  offer: string | null;
  /** 이벤트 창에서 보고 있는 화면. null이면 닫혀 있다 */
  event: 'market' | 'online' | null;
  ad: string | null;
  /** 방금 승격한 전투력 휘장 번호 */
  tierUp: number | null;
  /** 지금 화면을 짚고 있는 튜토리얼이 있는지 */
  touring: boolean;
  /** 소환 결과를 보여 주는 중이면 튜토리얼과 축하 화면을 미룬다 */
  revealing: boolean;
  setTab: (tab: TabId) => void;
  setHud: (hud: Partial<Hud>) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  dropToast: (id: number) => void;
}

let toastId = 0;

export const useUi = create<UiState>()((set) => ({
  tab: 'forge',
  hud: { mode: 'stage', title: '', timeLeft: 0, timeLimit: 0, foeHp: 1, foeName: '', turn: 0, fever: 0, raging: false, score: 0 },
  toasts: [],
  offline: null,
  result: null,
  sheet: null,
  gained: null,
  heroView: 'heroes',
  fieldView: 'daily',
  summonView: 'normal',
  shopView: 'deals',
  growthView: 'gold',
  guildView: 'attend',
  benefitView: 'attend',
  anvilOpen: false,
  enhanceOpen: false,
  powerSave: false,
  optionsOpen: false,
  meterOn: false,
  meter: [],
  chat: null,
  peek: null,
  offer: null,
  event: null,
  ad: null,
  tierUp: null,
  touring: false,
  revealing: false,
  setTab: (tab) => set({ tab }),
  setHud: (hud) => set((s) => ({ hud: { ...s.hud, ...hud } })),
  toast: (text, tone = 'info') =>
    set((s) => {
      toastId += 1;
      return { toasts: [...s.toasts.filter((t) => t.text !== text), { id: toastId, text, tone }].slice(-3) };
    }),
  dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
