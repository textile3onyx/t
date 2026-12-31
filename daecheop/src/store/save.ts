import { create } from 'zustand';
import { BATTLES, CHAPTERS } from '../data/campaign';

/*
 * 진행 기록. 《도깨비 대장간 키우기》의 세이브와는 열쇠가 달라 서로 건드리지 않는다.
 */
const KEY = 'daecheop-save';
const VERSION = 1;

export interface Clear {
  stars: 1 | 2 | 3;
  turns: number;
  losses: number;
}

export interface Settings {
  sound: boolean;
  /** 움직임과 적의 차례를 빠르게 본다 */
  fast: boolean;
  /** 모든 부대가 움직이면 차례를 스스로 넘긴다 */
  autoEnd: boolean;
  /** 적이 닿는 칸을 늘 보여 준다 */
  danger: boolean;
}

interface SaveData {
  cleared: Record<string, Clear>;
  settings: Settings;
  /** 조작 안내를 한 번 보았다 */
  helped: boolean;
}

interface SaveStore extends SaveData {
  record: (id: string, clear: Clear) => void;
  set: (patch: Partial<Settings>) => void;
  markHelped: () => void;
  reset: () => void;
}

const fresh = (): SaveData => ({
  cleared: {},
  settings: { sound: true, fast: false, autoEnd: true, danger: false },
  helped: false,
});

function load(): SaveData {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const data = JSON.parse(raw) as { v?: number; cleared?: unknown; settings?: unknown; helped?: unknown };
    if (!data || typeof data !== 'object' || data.v !== VERSION) return base;
    if (data.cleared && typeof data.cleared === 'object') {
      for (const def of BATTLES) {
        const c = (data.cleared as Record<string, Partial<Clear> | undefined>)[def.id];
        if (!c || typeof c !== 'object') continue;
        const stars = c.stars === 3 ? 3 : c.stars === 2 ? 2 : 1;
        const turns = Number.isFinite(c.turns) ? Math.max(1, Math.round(c.turns as number)) : def.par || 1;
        const losses = Number.isFinite(c.losses) ? Math.max(0, Math.round(c.losses as number)) : 0;
        base.cleared[def.id] = { stars, turns, losses };
      }
    }
    if (data.settings && typeof data.settings === 'object') {
      const s = data.settings as Record<string, unknown>;
      for (const key of Object.keys(base.settings) as (keyof Settings)[]) {
        if (typeof s[key] === 'boolean') base.settings[key] = s[key];
      }
    }
    base.helped = data.helped === true;
  } catch {
    // 깨진 세이브는 버리고 처음부터 시작한다.
  }
  return base;
}

function persist(s: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: VERSION, cleared: s.cleared, settings: s.settings, helped: s.helped }));
  } catch {
    // 저장 공간이 없거나 막혀 있으면 이번 판만 기억한다.
  }
}

export const useSave = create<SaveStore>((set, get) => ({
  ...load(),
  record: (id, clear) => {
    const prev = get().cleared[id];
    // 더 나은 기록만 남긴다.
    const better = !prev || clear.stars > prev.stars || (clear.stars === prev.stars && clear.turns < prev.turns);
    if (!better) return;
    set({ cleared: { ...get().cleared, [id]: clear } });
    persist(get());
  },
  set: (patch) => {
    set({ settings: { ...get().settings, ...patch } });
    persist(get());
  },
  markHelped: () => {
    set({ helped: true });
    persist(get());
  },
  reset: () => {
    set(fresh());
    persist(get());
  },
}));

/** 장마다 첫 전장은 처음부터 열려 있고, 다음 전장은 앞 전장을 이기면 열린다. */
export function isOpen(cleared: Record<string, Clear>, id: string): boolean {
  for (const ch of CHAPTERS) {
    const i = ch.battles.indexOf(id);
    if (i < 0) continue;
    if (i === 0) return true;
    return !!cleared[ch.battles[i - 1]!];
  }
  return false;
}

export function totalStars(cleared: Record<string, Clear>): number {
  return Object.values(cleared).reduce((sum, c) => sum + c.stars, 0);
}
