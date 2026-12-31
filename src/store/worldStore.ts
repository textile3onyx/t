import { create } from 'zustand';
import type { NewsKind } from '../data/social';

export type ChatChannel = 'all' | 'guild' | 'system';

export interface ChatMessage {
  id: number;
  channel: ChatChannel;
  /** 가상 유저 번호. 문파원·나·시스템은 null */
  user: number | null;
  name: string;
  text: string;
  me: boolean;
  at: number;
}

export interface BroadcastItem {
  id: number;
  text: string;
}

interface WorldState {
  messages: ChatMessage[];
  broadcasts: BroadcastItem[];
  /** 방금 알린 내 소식. 자랑하기가 무엇을 자랑하는지 정한다 */
  recent: { kind: NewsKind; what: string } | null;
  say: (m: Omit<ChatMessage, 'id' | 'at'>) => void;
  broadcast: (text: string) => void;
  shiftBroadcast: () => void;
}

const KEEP = 90;
let id = 0;

/** 월드 채팅과 전광판. 새로 고치면 비워지고 저장하지 않는다. */
export const useWorld = create<WorldState>()((set) => ({
  messages: [],
  broadcasts: [],
  recent: null,
  say: (m) => set((s) => ({ messages: [...s.messages, { ...m, id: ++id, at: Date.now() }].slice(-KEEP) })),
  broadcast: (text) => set((s) => ({ broadcasts: [...s.broadcasts, { id: ++id, text }].slice(0, 3) })),
  shiftBroadcast: () => set((s) => ({ broadcasts: s.broadcasts.slice(1) })),
}));
