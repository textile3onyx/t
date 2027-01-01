import { useEffect } from 'react';
import { FORGE_BATCHES } from '@/data/equipment';
import { configureSound, play } from '@/core/sound';
import { bondLevels, BONDS } from '@/data/bonds';
import { CRATE_DIA } from '@/data/market';
import { FRAME_MAP, TITLE_MAP } from '@/data/profile';
import { RELIC_MAP } from '@/data/relics';
import { cpTierIndex } from '@/data/tiers';
import { partyOf } from '@/engine/stats';
import { buffOn, offlineReward, useGame } from '@/store/gameStore';
import { flushSave, watchReplace } from '@/store/storage';
import { useUi } from '@/store/uiStore';
import { helpNews } from './useWorldChat';

const HEARTBEAT = 10_000;

/** 접속 시각 기록, 날짜 변경, 방치 보상 판정, 종료 직전 저장을 맡는다. */
export function useGameClock(): void {
  const sound = useGame((s) => s.settings.sound);
  const volume = useGame((s) => s.settings.volume);

  useEffect(() => configureSound(sound, volume), [sound, volume]);
  useEffect(watchReplace, []);

  // 화로 승급은 어느 탭에 있든 시간이 되면 끝난다.
  useEffect(() => {
    const check = () => {
      const help = useGame.getState().takeHelp();
      if (help) {
        helpNews(help.helpers, help.seconds);
        play('pop');
      }
      const level = useGame.getState().finishAnvil();
      if (level === null) return;
      play('unlock');
      const batch = FORGE_BATCHES.find((b) => b.level === level);
      useUi.getState().toast(`화로가 Lv.${level}이 되었습니다. ${batch ? `이제 ${batch.count}개씩 단조할 수 있습니다.` : '더 높은 등급이 나옵니다.'}`, 'good');
    };
    check();
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, []);

  // 새로 이어진 인연, 새로 얻은 칭호와 트로피 신물, 끝난 버프를 알린다. 소환 연출 중에는 결과를 흘리지 않게 미룬다.
  useEffect(() => {
    let heroes = useGame.getState().heroes;
    let levels = bondLevels(heroes);
    let relics = useGame.getState().relics;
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
      if (s.relics !== relics && !ui.result) {
        for (const id of Object.keys(s.relics)) {
          if (relics[id]) continue;
          play('levelup');
          ui.toast(`트로피 신물 '${RELIC_MAP.get(id)?.name ?? ''}' 획득`, 'good');
        }
        relics = s.relics;
      }
      // 휘장은 가장 높이 오른 단계를 지킨다. 옛 세이브의 첫 판정은 조용히 넘어간다.
      const tier = cpTierIndex(partyOf(s, 'stage').cp);
      if (tier > s.cpTier) {
        s.setCpTier(tier);
        if (s.cpTier >= 0) {
          play('tier');
          useUi.setState({ tierUp: tier });
        }
      } else if (s.cpTier < 0) s.setCpTier(tier);
      if (s.offers.some((o) => o.until <= Date.now())) s.dropOffers();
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
    // 화면이 보이는 동안만 접속 시간을 센다. 0이면 세지 않는 중이다.
    let mark = 0;
    const count = () => {
      if (mark === 0) return;
      const now = performance.now();
      const sec = Math.floor((now - mark) / 1000);
      mark += sec * 1000;
      // 기기가 잠들었다 깨면 한꺼번에 흐른 시간은 빼고 센다.
      if (sec > 0) useGame.getState().addOnline(Math.min(sec, (HEARTBEAT / 1000) * 2));
    };
    const roll = () => {
      const { late, crates } = useGame.getState().rollDay();
      const { toast } = useUi.getState();
      if (late) toast('지난번에 못 받은 접속·처치 보상을 넣었습니다.', 'good');
      if (crates > 0) toast(`장터가 자리를 옮겼습니다. 남은 나무 궤 ${crates}개를 여의주 ${crates * CRATE_DIA}개로 바꿨습니다.`, 'good');
    };
    const resume = () => {
      mark = performance.now();
      roll();
      const s = useGame.getState();
      const reward = offlineReward(s, Date.now());
      // 이미 떠 있는 보상은 덮어쓰지 않는다. 받기 전까지 마지막 접속 시각도 그대로 둔다.
      if (reward && !useUi.getState().offline) useUi.setState({ offline: reward });
      if (!useUi.getState().offline) s.touch();
    };
    const beat = () => {
      if (document.hidden || useUi.getState().offline) return;
      roll();
      useGame.getState().touch();
    };
    const leave = () => {
      count();
      mark = 0;
      if (!useUi.getState().offline) useGame.getState().touch();
      flushSave();
    };
    const onVisibility = () => (document.hidden ? leave() : resume());

    resume();
    const timer = setInterval(beat, HEARTBEAT);
    const second = setInterval(() => {
      if (!document.hidden) count();
    }, 1000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', leave);
    return () => {
      clearInterval(timer);
      clearInterval(second);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', leave);
    };
  }, []);
}
