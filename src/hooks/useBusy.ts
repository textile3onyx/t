import { useUi } from '@/store/uiStore';

/** 던전·결투장·승급전·토벌전이 화면을 쓰고 있는지. 한 번에 하나만 열 수 있다. */
export function useBusy(): boolean {
  return useUi((s) => s.hud.mode !== 'stage' && s.hud.mode !== 'boss');
}
