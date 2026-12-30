import { useEffect, useState } from 'react';
import { DUNGEON_IDS } from '@/data/dungeons';
import { formatNumber } from '@/lib/format';
import { play } from '@/lib/sound';
import { offlineReward, useGame } from '@/store/gameStore';
import { wipeSave } from '@/store/storage';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon, type CurrencyIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Segmented, Toggle } from '../ui/bits';

export function SettingsSheet() {
  const open = useUi((s) => s.settingsOpen);
  return open ? <SettingsBody /> : null;
}

type Cheat = 'dia' | 'box' | 'gold' | 'keys' | 'misc';
const CHEATS: { kind: Cheat; icon: CurrencyIcon; label: string; done: string }[] = [
  { kind: 'dia', icon: 'dia', label: '레드 다이아 +100,000', done: '레드 다이아 100,000개를 받았습니다.' },
  { kind: 'box', icon: 'box', label: '단조 상자 +500', done: '단조 상자 500개를 받았습니다.' },
  { kind: 'gold', icon: 'gold', label: '골드 대량 획득', done: '골드를 대량으로 받았습니다.' },
  { kind: 'keys', icon: 'key', label: '일일 열쇠 충전', done: '던전 열쇠와 결투장 횟수를 채웠습니다.' },
  { kind: 'misc', icon: 'scroll', label: '연구·강화 재화', done: '병법서, 강화석, 고대의 기억, 소환권을 받았습니다.' },
];

function SettingsBody() {
  const settings = useGame((s) => s.settings);
  const set = useGame((s) => s.setSettings);
  const cheat = useGame((s) => s.cheat);
  const keys = useGame((s) => DUNGEON_IDS.map((id) => s.dungeons[id].keys).join(' · '));
  const toast = useUi((s) => s.toast);
  const [arming, setArming] = useState(false);
  const close = () => useUi.setState({ settingsOpen: false });

  useEffect(() => {
    if (!arming) return;
    const timer = setTimeout(() => setArming(false), 4000);
    return () => clearTimeout(timer);
  }, [arming]);

  return (
    <Sheet title="설정" onClose={close}>
      <div className="rounded-xl bg-soot-800 px-3.5 py-1.5">
        <div className="flex items-center justify-between">
          <span className="font-bold">사운드</span>
          <Toggle on={settings.sound} onChange={(sound) => set({ sound })} label="사운드" />
        </div>
        <label className={`flex h-11 items-center gap-3 text-sm ${settings.sound ? '' : 'text-bone-mute'}`}>
          <span className="w-12">음량</span>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(settings.volume * 100)}
            disabled={!settings.sound}
            onChange={(e) => set({ volume: Number(e.target.value) / 100 })}
            onPointerUp={() => play('crit')}
            className="h-11 flex-1"
          />
          <span className="w-9 text-right font-semibold">{Math.round(settings.volume * 100)}</span>
        </label>
      </div>

      <div className="mt-2 rounded-xl bg-soot-800 px-3.5 py-3">
        <p className="font-bold">큰 숫자 표기</p>
        <Segmented
          className="mt-2"
          label="큰 숫자 표기"
          value={settings.unit}
          onChange={(unit) => set({ unit })}
          options={[
            { value: 'alpha', label: `알파벳 (${formatNumber(1.234e9, 'alpha')})` },
            { value: 'korean', label: `한글 (${formatNumber(1.234e9, 'korean')})` },
          ]}
        />
      </div>

      <section className="mt-5">
        <h3 className="font-display text-base font-bold">개발자 테스트 치트</h3>
        <p className="mt-0.5 text-[13px] text-bone-mute">누를 때마다 바로 지급됩니다. 던전 열쇠 현재 {keys}</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {CHEATS.map((c) => (
            <Button key={c.kind} className="!justify-start !px-3 text-left !text-[13px]" sfx="coin" onClick={() => { cheat(c.kind); toast(c.done, 'good'); }}>
              <GameIcon name={c.icon} size={20} />
              {c.label}
            </Button>
          ))}
          <Button
            className="!justify-start !px-3 text-left !text-[13px]"
            onClick={() => {
              const now = Date.now();
              const reward = offlineReward({ ...useGame.getState(), lastSeen: now - 2 * 3600 * 1000 }, now);
              close();
              useUi.setState({ offline: reward });
            }}
          >
            <GameIcon name="exp" size={20} />
            방치 2시간 보상
          </Button>
        </div>
        <Button
          variant="danger"
          className="mt-2 w-full"
          onClick={() => (arming ? wipeSave() : setArming(true))}
        >
          {arming ? '한 번 더 누르면 모든 진행이 지워집니다' : '세이브 초기화'}
        </Button>
      </section>
      <p className="mt-4 text-[13px] text-bone-mute">진행 상황은 이 브라우저에만 자동으로 저장됩니다.</p>
    </Sheet>
  );
}
