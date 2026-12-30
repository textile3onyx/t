import { useEffect } from 'react';
import { configureSound, play } from '@/core/sound';
import { bondLevels, BONDS } from '@/data/bonds';
import { FRAME_MAP, TITLE_MAP } from '@/data/profile';
import { buffOn, offlineReward, useGame } from '@/store/gameStore';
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
      play('unlock');
      useUi.getState().toast(`모루가 Lv.${level}이 되었습니다. 더 높은 등급이 나옵니다.`, 'good');
    };
    check();
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, []);

  // 새로 이어진 인연, 새로 얻은 칭호, 끝난 버프를 알린다. 소환 연출 중에는 결과를 흘리지 않게 미룬다.
  useEffect(() => {
    let heroes = useGame.getState().heroes;
    let levels = bondLevels(heroes);
    const check = () => {
      const s = useGame.getState();
      const ui = useUi.getState();
      if (s.speed === 3 && !buffOn(s, 'speed3')) {
        useGame.setState({ speed: 2 });
        ui.toast('3배속 버프가 끝나 2배속으로 돌아왔습니다.');
      }
      if (ui.revealing || !s.profile.name) return;
      if (s.heroes !== heroes) {
        heroes = s.heroes;
        const now = bondLevels(heroes);
        BONDS.forEach((b, i) => {
          const lv = now[i] ?? 0;
          if (lv <= (levels[i] ?? 0)) return;
          play('levelup');
          ui.toast(`인연 '${b.name}' Lv.${lv} 달성`, 'good');
        });
        levels = now;
      }
      for (const id of s.checkHonors()) {
        const frame = id.startsWith('f:');
        const name = frame ? FRAME_MAP.get(id.slice(2))?.name : TITLE_MAP.get(id)?.name;
        play('levelup');
        ui.toast(`${frame ? '초상화 테두리' : '칭호'} '${name ?? ''}' 획득`, 'good');
      }
    };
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
