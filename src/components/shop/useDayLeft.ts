import { useNow } from '@/hooks/useNow';
import { formatDuration } from '@/lib/format';

/** 오늘(현지 자정)이 끝날 때까지 남은 시간 */
export function useDayLeft(): string {
  const now = useNow(true, 30_000);
  const end = new Date(now);
  end.setHours(24, 0, 0, 0);
  const minutes = Math.max(1, Math.ceil((end.getTime() - now) / 60_000));
  return formatDuration(minutes * 60);
}
