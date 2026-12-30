import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 저절로 뜨는 창(기념비·특가)을 띄워도 되는 한가한 순간인지. 다른 창, 안내, 연출, 특수 전투가 없을 때만 참이다. */
export function useQuiet(): boolean {
  const game = useGame((s) => s.profile.name !== '' && !s.notice && s.pending === null);
  const ui = useUi(
    (s) =>
      !s.revealing && !s.powerSave && !s.result && !s.offline && !s.sheet && !s.chat && !s.peek && !s.touring && !s.gained && !s.anvilOpen && !s.enhanceOpen &&
      (s.hud.mode === 'stage' || s.hud.mode === 'boss'),
  );
  return game && ui;
}
