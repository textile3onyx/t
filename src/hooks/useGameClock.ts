import { useEffect } from 'react';
import { configureSound, play } from '@/lib/sound';
import { offlineReward, useGame } from '@/store/gameStore';
import { flushSave } from '@/store/storage';
import { useUi } from '@/store/uiStore';

const HEARTBEAT = 10_000;

/** 접속 시각 기록, 날짜 변경, 방치 보상 판정, 종료 직전 저장을 맡는다. */
export function useGameClock(): void {
  const sound = useGame((s) => s.settings.sound);
  const volume = useGame((s) => s.settings.volume);

  useEffect(() => configureSound(sound, volume), [sound, volume]);

  // 모루 승급은 어느 탭에 있든 시간이 되면 끝난다.
  useEffect(() => {
    const check = () => {
      const level = useGame.getState().finishAnvil();
      if (level === null) return;
      play('legend');
      useUi.getState().toast(`모루가 Lv.${level}이 되었습니다. 더 높은 등급이 나옵니다.`, 'good');
    };
    check();
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const resume = () => {
      const s = useGame.getState();
      s.rollDay();
      const reward = offlineReward(s, Date.now());
      // 이미 떠 있는 보상은 덮어쓰지 않는다. 받기 전까지 마지막 접속 시각도 그대로 둔다.
      if (reward && !useUi.getState().offline) useUi.setState({ offline: reward });
      if (!useUi.getState().offline) s.touch();
    };
    const beat = () => {
      if (document.hidden || useUi.getState().offline) return;
      const s = useGame.getState();
      s.rollDay();
      s.touch();
    };
    const leave = () => {
      if (!useUi.getState().offline) useGame.getState().touch();
      flushSave();
    };
    const onVisibility = () => (document.hidden ? leave() : resume());

    resume();
    const timer = setInterval(beat, HEARTBEAT);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', leave);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', leave);
    };
  }, []);
}
