import { Moon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { DUNGEON_IDS } from '@/data/dungeons';
import { battleController } from '@/engine/battleController';
import { formatNumber } from '@/lib/format';
import { play } from '@/core/sound';
import { offlineReward, useGame } from '@/store/gameStore';
import { wipeSave } from '@/store/storage';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon, type CurrencyIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Segmented, Toggle } from '../ui/bits';

type Cheat = 'dia' | 'box' | 'gold' | 'haste' | 'keys' | 'misc' | 'online';
const CHEATS: { kind: Cheat; icon: CurrencyIcon; label: string; done: string }[] = [
  { kind: 'dia', icon: 'dia', label: '여의주 +100,000', done: '여의주 100,000개를 받았습니다.' },
  { kind: 'box', icon: 'box', label: '도깨비 보따리 +500', done: '도깨비 보따리 500개를 받았습니다.' },
  { kind: 'gold', icon: 'gold', label: '엽전 대량 획득', done: '엽전을 대량으로 받았습니다.' },
  { kind: 'haste', icon: 'haste', label: '풀무질 부적 +100개', done: '풀무질 부적 100개를 받았습니다.' },
  { kind: 'keys', icon: 'key', label: '일일 열쇠 충전', done: '던전 열쇠와 결투장 횟수를 채웠습니다.' },
  { kind: 'misc', icon: 'scroll', label: '연구·강화 재화', done: '병법서, 강화석, 소환권, 교환소와 문파 재화를 모두 받았습니다.' },
  { kind: 'online', icon: 'exp', label: '접속 1시간·처치 3천', done: '오늘 접속 시간이 1시간, 처치가 3,000마리 늘었습니다.' },
];

export function SettingsSheet() {
  const settings = useGame((s) => s.settings);
  const set = useGame((s) => s.setSettings);
  const cheat = useGame((s) => s.cheat);
  const keys = useGame((s) => DUNGEON_IDS.map((id) => s.dungeons[id].keys).join(' · '));
  const toast = useUi((s) => s.toast);
  const [arming, setArming] = useState<'wipe' | 'restart' | null>(null);
  const close = () => useUi.setState({ sheet: null });

  useEffect(() => {
    if (!arming) return;
    const timer = setTimeout(() => setArming(null), 4000);
    return () => clearTimeout(timer);
  }, [arming]);

  return (
    <Sheet title="설정" onClose={close}>
      <div className="oriental-card px-3.5 py-1.5">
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

      <div className="mt-2 oriental-card px-3.5 py-3">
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

      <div className="mt-2 oriental-card px-3.5 py-1.5">
        <div className="flex items-center justify-between gap-3">
          <span><span className="font-bold">전투 이펙트</span><span className="block text-[13px] text-bone-mute">끄면 파티클·투사체·화면 흔들림을 숨깁니다</span></span>
          <Toggle on={settings.effects} onChange={(effects) => set({ effects })} label="전투 이펙트" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span><span className="font-bold">신명 폭주 자동 발동</span><span className="block text-[13px] text-bone-mute">끄면 게이지를 눌러 원하는 때에 터뜨립니다</span></span>
          <Toggle on={settings.autoFever} onChange={(autoFever) => set({ autoFever })} label="신명 폭주 자동 발동" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span><span className="font-bold">소환 연출 자동 스킵</span><span className="block text-[13px] text-bone-mute">결과 화면으로 바로 넘어갑니다</span></span>
          <Toggle on={settings.skipSummon} onChange={(skipSummon) => set({ skipSummon })} label="소환 연출 자동 스킵" />
        </div>
        <div className="flex items-center justify-between gap-3">
          <span><span className="font-bold">최초 획득 등장 장면</span><span className="block text-[13px] text-bone-mute">처음 얻은 UR·SSR 영웅의 전용 장면을 봅니다</span></span>
          <Toggle on={settings.cutscene} onChange={(cutscene) => set({ cutscene })} label="최초 획득 등장 장면" />
        </div>
        <p className="mt-1.5 font-bold">데미지 텍스트</p>
        <Segmented
          className="mt-1.5 mb-1.5"
          label="데미지 텍스트"
          value={settings.damageText}
          onChange={(damageText) => set({ damageText })}
          options={[{ value: 'all', label: '전체' }, { value: 'crit', label: '치명타만' }, { value: 'off', label: 'OFF' }]}
        />
        <Button className="mb-1.5 w-full" onClick={() => useUi.setState({ sheet: null, powerSave: true })}><Moon size={16} aria-hidden="true" />절전 모드 켜기</Button>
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
        <Button className="mt-2 w-full" sfx="win" onClick={() => { cheat('unlock'); toast('모든 콘텐츠를 해금했습니다.', 'good'); }}>모든 콘텐츠 즉시 해금</Button>
        <Button
          variant="danger"
          className="mt-2 w-full"
          onClick={() => {
            if (arming !== 'restart') return setArming('restart');
            cheat('restart');
            battleController.restart();
            useUi.setState({ sheet: null, tab: 'forge', growthView: 'gold', fieldView: 'daily', summonView: 'normal', shopView: 'deals', anvilOpen: false, enhanceOpen: false, result: null, gained: null });
          }}
        >
          {arming === 'restart' ? '한 번 더 누르면 무일푼으로 돌아갑니다' : '튜토리얼 처음부터 리셋'}
        </Button>
        <Button
          variant="danger"
          className="mt-2 w-full"
          onClick={() => (arming === 'wipe' ? wipeSave() : setArming('wipe'))}
        >
          {arming === 'wipe' ? '한 번 더 누르면 모든 진행이 지워집니다' : '세이브 초기화'}
        </Button>
      </section>
      <p className="mt-4 text-[13px] text-bone-mute">진행 상황은 이 브라우저에만 자동으로 저장됩니다.</p>
    </Sheet>
  );
}
