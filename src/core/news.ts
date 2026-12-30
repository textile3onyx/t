import type { NewsKind } from '../data/social';

/** 서버에 알릴 내 소식. 액션이 넣어 두면 월드 채팅이 연출이 끝난 뒤 꺼내 전광판과 채팅에 올린다. */
export interface News {
  kind: NewsKind;
  /** 영웅·장비·스테이지 이름 */
  what: string;
}

const queue: News[] = [];

export function announce(news: News): void {
  queue.push(news);
  if (queue.length > 8) queue.shift();
}

export function takeNews(): News | undefined {
  return queue.shift();
}

export function clearNews(): void {
  queue.length = 0;
}
