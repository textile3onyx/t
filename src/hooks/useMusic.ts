import { useEffect, useState } from 'react';
import { configureMusic, setMusic } from '@/core/music';
import { sleepAudio } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 짧은 전투에서 곡이 깜빡이지 않도록, 들어갈 때는 잠깐 나올 때는 조금 더 기다렸다 바꾼다. */
const ENTER = 250;
const LEAVE = 1600;

/** 화면에 맞는 배경음악을 고른다. 사냥 중에는 사냥 곡, 보스전과 전장의 싸움에는 전투 곡이 흐른다. */
export function useMusic(): void {
  const on = useGame((s) => s.settings.music);
  const volume = useGame((s) => s.settings.musicVolume);
  const fighting = useUi((s) => s.hud.mode !== 'stage');
  const saving = useUi((s) => s.powerSave);
  const revealing = useUi((s) => s.revealing);
  const [battle, setBattle] = useState(false);

  useEffect(() => {
    if (fighting === battle) return;
    const timer = setTimeout(() => setBattle(fighting), fighting ? ENTER : LEAVE);
    return () => clearTimeout(timer);
  }, [fighting, battle]);

  useEffect(() => configureMusic(on, volume), [on, volume]);
  // 절전 모드에서는 음악도 쉰다. 소환 연출 중에는 연출의 소리가 앞서도록 낮춘다.
  useEffect(() => setMusic(saving ? null : battle ? 'battle' : 'hunt', revealing), [saving, battle, revealing]);

  useEffect(() => {
    const onVisibility = () => sleepAudio(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
}
