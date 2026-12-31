import { useEffect } from 'react';
import { create } from 'zustand';
import { dismantleValue, type Equip } from '@/data/equipment';
import { guildSkill } from '@/data/guild';
import { play } from '@/core/sound';
import { buffOn, useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

const INTERVAL = 420;
/** 쌍방망이 버프가 있을 때 */
const FAST_INTERVAL = INTERVAL / 2;
/** 쌍방망이 버프와 문파 기술을 함께 반영한 간격 */
const pace = (s: ReturnType<typeof useGame.getState>) => (buffOn(s, 'forge2') ? FAST_INTERVAL : INTERVAL) / (1 + guildSkill(s.guild.skills, 'forge'));
const HISTORY = 7;

interface ForgeFx {
  /** 방망이질 횟수. 값이 바뀔 때마다 타격 애니메이션을 다시 재생한다. */
  strikes: number;
  recent: { id: string; item: Equip; gold: number }[];
  strike: () => void;
  remember: (item: Equip) => void;
}

export const useForgeFx = create<ForgeFx>()((set) => ({
  strikes: 0,
  recent: [],
  strike: () => {
    play('hammer');
    set((s) => ({ strikes: s.strikes + 1 }));
  },
  remember: (item) =>
    set((s) => ({ recent: [{ id: item.id, item, gold: dismantleValue(item).gold }, ...s.recent].slice(0, HISTORY) })),
}));

/** 자동 벼리기. 다른 탭에 있어도 계속 두드리고, 정지 조건에 걸리면 선택을 기다린다. */
export function useAutoForge(): void {
  const on = useGame((s) => s.autoForge.on);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    // 버프는 벼리는 중에도 켜지고 꺼지므로 매번 간격을 다시 정한다.
    const next = () => {
      timer = setTimeout(() => {
        step();
        next();
      }, pace(useGame.getState()));
    };
    const step = () => {
      if (document.hidden) return;
      const s = useGame.getState();
      if (s.pending) return;
      if (s.box < 1) {
        s.setAutoForge({ on: false });
        useUi.getState().toast('도깨비 보따리를 모두 열었습니다.');
        return;
      }
      const forging = useUi.getState().tab === 'forge';
      if (forging) useForgeFx.getState().strike();
      let seen: Equip | null = null;
      // 분해로 끝난 장비도 기록에 남기기 위해 상태 변화를 지켜본다.
      const stop = useGame.subscribe((next) => {
        if (next.pending) seen = next.pending;
      });
      const result = s.autoForgeStep();
      stop();
      if (seen) useForgeFx.getState().remember(seen);
      if (result === 'stopped') {
        play('rare');
        if (!forging) useUi.getState().toast('자동 벼리기가 멈췄습니다. 벼리기 탭에서 확인하세요.', 'good');
      }
    };
    next();
    return () => clearTimeout(timer);
  }, [on]);
}
