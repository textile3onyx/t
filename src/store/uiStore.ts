import { create } from 'zustand';
import type { DungeonId } from './types';

export type TabId = 'forge' | 'party' | 'growth' | 'summon' | 'adventure' | 'dungeon';

export type BattleMode = 'stage' | 'boss' | 'dungeon' | 'arena' | 'adventure';

/** 전투 화면의 진행 상황. 저장하지 않는다. */
export interface Hud {
  mode: BattleMode;
  title: string;
  timeLeft: number;
  timeLimit: number;
  foeHp: number;
  foeName: string;
  turn: number;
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
}

interface UiState {
  tab: TabId;
  hud: Hud;
  toasts: Toast[];
  offline: OfflineReward | null;
  result: BattleResult | null;
  settingsOpen: boolean;
  dungeonView: 'daily' | 'arena';
  setTab: (tab: TabId) => void;
  setHud: (hud: Partial<Hud>) => void;
  toast: (text: string, tone?: Toast['tone']) => void;
  dropToast: (id: number) => void;
}

let toastId = 0;

export const useUi = create<UiState>()((set) => ({
  tab: 'forge',
  hud: { mode: 'stage', title: '', timeLeft: 0, timeLimit: 0, foeHp: 1, foeName: '', turn: 0 },
  toasts: [],
  offline: null,
  result: null,
  settingsOpen: false,
  dungeonView: 'daily',
  setTab: (tab) => set({ tab }),
  setHud: (hud) => set((s) => ({ hud: { ...s.hud, ...hud } })),
  toast: (text, tone = 'info') =>
    set((s) => {
      toastId += 1;
      return { toasts: [...s.toasts.filter((t) => t.text !== text), { id: toastId, text, tone }].slice(-3) };
    }),
  dropToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));
