import { useEffect } from 'react';
import { create } from 'zustand';
import { batchOf, dismantleValue, type Equip } from '@/data/equipment';
import { guildSkill } from '@/data/guild';
import { play } from '@/core/sound';
import type { ForgeRun } from '@/engine/forge';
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
  /** 최근에 연 장비. gold가 null이면 분해하지 않고 남긴 것이다 */
  recent: { item: Equip; gold: number | null }[];
  strike: () => void;
  remember: (run: ForgeRun) => void;
}

export const useForgeFx = create<ForgeFx>()((set) => ({
  strikes: 0,
  recent: [],
  strike: () => {
    play('hammer');
    set((s) => ({ strikes: s.strikes + 1 }));
  },
  remember: (run) =>
    set((s) => {
      // 여러 개를 한꺼번에 열면 남긴 장비가 먼저 보이게 한다.
      const made = [...run.opened].reverse().sort((a, b) => Number(b.kept) - Number(a.kept));
      return { recent: [...made.map((x) => ({ item: x.item, gold: x.kept ? null : dismantleValue(x.item).gold })), ...s.recent].slice(0, HISTORY) };
    }),
}));

/** 자동 단조. 다른 탭에 있어도 계속 두드린다. 남길 장비는 설정에 따라 보관함에 넣거나, 멈추고 보여 준다. */
export function useAutoForge(): void {
  const on = useGame((s) => s.autoForge.on);
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    // 버프는 두드리는 중에도 켜지고 꺼지므로 매번 간격을 다시 정한다.
    const next = () => {
      timer = setTimeout(() => {
        step();
        next();
      }, pace(useGame.getState()));
    };
    const halt = (text: string, tone?: 'good') => {
      useGame.getState().setAutoForge({ on: false });
      useUi.getState().toast(text, tone);
    };
    const step = () => {
      if (document.hidden) return;
      const s = useGame.getState();
      if (s.pending) return;
      if (s.box < 1) {
        halt(s.stashNew > 0 ? `보따리를 모두 열었습니다. 보관함에 새 장비가 ${s.stashNew}개 있습니다.` : '도깨비 보따리를 모두 열었습니다.');
        return;
      }
      const forging = useUi.getState().tab === 'forge';
      const run = s.forge(batchOf(s.anvilLevel, s.forgeCount), s.autoForge.hold);
      if (!run) return;
      if (run.opened.length > 0) {
        if (forging) useForgeFx.getState().strike();
        useForgeFx.getState().remember(run);
      }
      if (run.held) {
        play('rare');
        if (!forging) useUi.getState().toast('자동 단조가 멈췄습니다. 홈에서 확인하세요.', 'good');
      } else if (forging && run.opened.some((x) => x.kept)) play('drop');
      if (run.full) {
        play('error');
        halt('장비 보관함이 가득 차서 자동 단조를 멈췄습니다.');
      }
    };
    next();
    return () => clearTimeout(timer);
  }, [on]);
}
