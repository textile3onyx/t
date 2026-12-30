import type { PersistStorage, StorageValue } from 'zustand/middleware';
import type { SaveState } from './types';

export const SAVE_KEY = 'ashen-expedition-save';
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
