import type { PersistStorage, StorageValue } from 'zustand/middleware';
import type { SaveState } from './types';

export const SAVE_KEY = 'ashen-expedition-save';
/** 백업을 불러오기 직전의 세이브. 잘못 불러왔을 때 되돌린다. */
const UNDO_KEY = `${SAVE_KEY}-before`;
const WRITE_DELAY = 1200;

let queued: { name: string; value: StorageValue<SaveState> } | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;
let blocked = false;

function write(name: string, value: StorageValue<SaveState>): void {
  try {
    localStorage.setItem(name, JSON.stringify(value));
  } catch {
    // 사생활 보호 모드나 용량 초과에서도 게임은 계속된다. 이번 저장만 건너뛴다.
  }
}

/** 미뤄 둔 저장을 즉시 기록한다. 탭을 닫거나 숨길 때 부른다. */
export function flushSave(): void {
  if (timer) clearTimeout(timer);
  timer = null;
  if (queued && !blocked) write(queued.name, queued.value);
  queued = null;
}

/** 처치마다 상태가 바뀌므로 쓰기를 모아서 한 번에 저장한다. */
export const gameStorage: PersistStorage<SaveState> = {
  getItem: (name) => {
    try {
      const raw = localStorage.getItem(name);
      return raw ? (JSON.parse(raw) as StorageValue<SaveState>) : null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    if (blocked) return;
    queued = { name, value };
    timer ??= setTimeout(flushSave, WRITE_DELAY);
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      // 저장소를 쓸 수 없으면 지울 것도 없다.
    }
  },
};

/** 세이브를 지우고 새로 시작한다. 뒤늦은 저장이 지운 세이브를 되살리지 않도록 쓰기를 막는다. */
export function wipeSave(): void {
  blocked = true;
  queued = null;
  if (timer) clearTimeout(timer);
  gameStorage.removeItem(SAVE_KEY);
  window.location.reload();
}

/** 미뤄 둔 저장까지 마친 지금의 세이브 */
export function readSave(): string | null {
  flushSave();
  try {
    return localStorage.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

/** 백업을 불러오기 전의 세이브. 불러온 적이 없으면 null */
export function previousSave(): string | null {
  try {
    return localStorage.getItem(UNDO_KEY);
  } catch {
    return null;
  }
}

/** 세이브를 통째로 바꾸고 다시 시작한다. 지금 세이브는 되돌리기용으로 남긴다. 저장소가 거절하면 아무것도 바꾸지 않고 false */
export function replaceSave(raw: string): boolean {
  const now = readSave();
  try {
    if (now) localStorage.setItem(UNDO_KEY, now);
    localStorage.setItem(SAVE_KEY, raw);
  } catch {
    return false;
  }
  blocked = true;
  window.location.reload();
  return true;
}

/** 같은 게임을 켜 둔 다른 탭이 방금 바꾼 세이브를 옛 진행으로 덮지 않게 한다. */
export function watchReplace(): () => void {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== UNDO_KEY) return;
    blocked = true;
    window.location.reload();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}
