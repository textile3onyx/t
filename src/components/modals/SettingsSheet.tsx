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
import { BackupPanel } from './BackupPanel';

type Cheat = 'dia' | 'box' | 'gold' | 'haste' | 'keys' | 'misc' | 'online';
const CHEATS: { kind: Cheat; icon: CurrencyIcon; label: string; done: string }[] = [
  { kind: 'dia', icon: 'dia', label: '여의주 +100,000', done: '여의주 100,000개를 받았습니다.' },
  { kind: 'box', icon: 'box', label: '도깨비 보따리 +500', done: '도깨비 보따리 500개를 받았습니다.' },
  { kind: 'gold', icon: 'gold', label: '엽전 대량 획득', done: '엽전을 대량으로 받았습니다.' },
  { kind: 'haste', icon: 'haste', label: '풀무질 부적 +100개', done: '풀무질 부적 100개를 받았습니다.' },
  { kind: 'keys', icon: 'key', label: '일일 열쇠 충전', done: '던전 열쇠와 결투장 횟수를 채웠습니다.' },
  { kind: 'misc', icon: 'scroll', label: '연구·강화 재화', done: '병법서, 강화석, 소환권, 교환소·문파·장터 재화를 모두 받았습니다.' },
  { kind: 'online', icon: 'exp', label: '접속 1시간·처치 3천', done: '오늘 접속 시간이 1시간, 처치가 3,000마리 늘었습니다.' },
];

function Option({ label, note, on, onChange }: { label: string; note: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <div className="flex min-h-14 items-center justify-between gap-3">
      <span><span className="block leading-tight font-bold">{label}</span><span className="mt-0.5 block text-[13px] leading-snug text-bone-mute">{note}</span></span>
      <Toggle on={on} onChange={onChange} label={label} />
    </div>
  );
}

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
          <span className="font-bold">효과음</span>
          <Toggle on={settings.sound} onChange={(sound) => set({ sound })} label="효과음" />
        </div>
        <Loudness on={settings.sound} value={settings.volume} label="효과음 음량" onChange={(volume) => set({ volume })} onDone={() => play('crit')} />
        <div className="mt-1 flex items-center justify-between border-t border-soot-700 pt-1">
          <span className="font-bold">배경음악</span>
          <Toggle on={settings.music} onChange={(music) => set({ music })} label="배경음악" />
        </div>
        <Loudness on={settings.music} value={settings.musicVolume} label="배경음악 음량" onChange={(musicVolume) => set({ musicVolume })} />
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
        <Option label="전투 이펙트" note="끄면 파티클·투사체·화면 흔들림을 숨깁니다" on={settings.effects} onChange={(effects) => set({ effects })} />
        <Option label="신명 폭주 자동 발동" note="끄면 게이지를 눌러 원하는 때에 터뜨립니다" on={settings.autoFever} onChange={(autoFever) => set({ autoFever })} />
        <Option label="소환 연출 자동 스킵" note="결과 화면으로 바로 넘어갑니다" on={settings.skipSummon} onChange={(skipSummon) => set({ skipSummon })} />
        <Option label="최초 획득 등장 장면" note="처음 얻은 UR·SSR 영웅의 전용 장면을 봅니다" on={settings.cutscene} onChange={(cutscene) => set({ cutscene })} />
        <p className="mt-2 font-bold">데미지 텍스트</p>
        <Segmented
          className="mt-2 mb-2.5"
          label="데미지 텍스트"
          value={settings.damageText}
          onChange={(damageText) => set({ damageText })}
          options={[{ value: 'all', label: '전체' }, { value: 'crit', label: '치명타만' }, { value: 'off', label: 'OFF' }]}
        />
        <Button className="mb-1.5 w-full" onClick={() => useUi.setState({ sheet: null, powerSave: true })}><Moon size={16} aria-hidden="true" />절전 모드 켜기</Button>
      </div>

      <BackupPanel />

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
    </Sheet>
  );
}

function Loudness({ on, value, label, onChange, onDone }: { on: boolean; value: number; label: string; onChange: (v: number) => void; onDone?: () => void }) {
  const percent = Math.round(value * 100);
  return (
    <label className={`flex h-11 items-center gap-3 text-sm ${on ? '' : 'text-bone-mute'}`}>
      <span className="w-12">음량</span>
      <input type="range" min={0} max={100} value={percent} disabled={!on} aria-label={label} onChange={(e) => onChange(Number(e.target.value) / 100)} onPointerUp={onDone} className="h-11 flex-1" />
      <span className="w-9 text-right font-semibold">{percent}</span>
    </label>
  );
}
