import { play } from '@/core/sound';
import { adviceText, recommend, type Foe } from '@/engine/recommend';
import { floorFoe } from '@/engine/tower';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 모의전으로 가장 잘 싸우는 조합을 찾아 스테이지·보스덱에 세우고 결과를 알린다. */
function advise(foe?: Foe): void {
  const s = useGame.getState();
  const a = recommend(s, foe);
  if (a.changed) s.setPreset('stage', a.preset);
  play(a.changed ? 'equip' : 'tap');
  useUi.getState().toast(adviceText(a), a.changed ? 'good' : 'info');
}

/** 지금 막고 있는 스테이지 보스에 맞춘다. */
export const adviseBoss = (): void => advise();
/** 요괴 탑의 다음 층에 맞춘다. */
export const adviseTower = (): void => advise(floorFoe(useGame.getState().tower.best + 1));
