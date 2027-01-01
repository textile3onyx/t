import { Check } from 'lucide-react';
import { useState } from 'react';
import { TRACKS } from '@/data/quests';
import { trackDue, trackKey } from '@/engine/progress';
import { showGain } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { formatMinutes } from '@/lib/format';
import { clock } from '@/lib/time';
import { backgroundImage } from '@/render/spriteAssets';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Bar } from '../ui/bits';
import { RewardTiles } from '../ui/rewardView';
import { Popup } from '../ui/Sheet';

const { steps } = TRACKS.online;
const close = () => useUi.setState({ online: false });

/** 접속 보상 이벤트 창. 아이콘을 눌렀을 때만 연다. */
export function OnlineEvent() {
  return useUi((s) => s.online) ? <Card /> : null;
}

function Card() {
  const daily = useGame((s) => s.daily);
  const claim = useGame((s) => s.claimTrack);
  const [picked, setPicked] = useState<number | null>(null);
  const online = daily.counts.online ?? 0;
  const due = trackDue(daily, 'online');
  const index = steps.findIndex((step) => step.at > online);
  const next = steps[index];
  const from = steps[index - 1]?.at ?? 0;
  const shown = picked ?? due[0] ?? (next ? index : steps.length - 1);
  const night = backgroundImage()?.src;
  return (
    <Popup label="접속 보상 이벤트" onClose={close} glow="#2ce6d8">
      <div className="relative grid h-[104px] place-items-center overflow-hidden rounded-xl bg-soot-950 bg-cover bg-[center_35%]" style={night ? { backgroundImage: `linear-gradient(180deg, rgba(8,12,26,0.15), rgba(8,12,26,0.85)), url("${night}")` } : undefined}>
        <span className={due.length > 0 ? 'animate-bounce' : ''}><GameIcon name="box" size={72} /></span>
      </div>
      <p className="mt-3 text-[13px] font-extrabold text-patina">매일 열리는 이벤트</p>
      <p className="mt-0.5 font-display text-[23px] leading-tight font-extrabold text-gold">접속 보상</p>
      <p className="mt-2 text-sm text-bone-dim">
        {next ? <><b className="font-display text-lg leading-none text-bone">{clock(next.at - online)}</b> 뒤 다음 선물이 도착합니다</> : '오늘 선물이 모두 도착했습니다'}
      </p>
      <Bar className="mt-2 h-2" color="#2ce6d8" value={next ? (online - from) / (next.at - from) : 1} label="다음 접속 보상까지" />
      <ol className="mt-3 grid grid-cols-5 gap-1">
        {steps.map((step, i) => {
          const taken = daily.claimed.includes(trackKey('online', i));
          const ready = due.includes(i);
          return (
            <li key={step.at}>
              <button
                type="button"
                aria-pressed={i === shown}
                aria-label={`${formatMinutes(step.at)} 보상, ${taken ? '받음' : ready ? '받을 수 있음' : '아직 잠김'}`}
                onClick={() => { play('tap'); setPicked(i); }}
                className={`relative flex w-full flex-col items-center gap-1 rounded-lg py-1.5 ${i === shown ? 'bg-soot-700 shadow-[inset_0_0_0_1.5px_#2ce6d8]' : 'bg-soot-950/60'}`}
              >
                <span className={taken ? 'opacity-30' : ready ? '' : 'opacity-60 grayscale'}><GameIcon name="box" size={28} /></span>
                <span className={`text-xs leading-none font-bold ${ready ? 'text-gold' : 'text-bone-dim'}`}>{formatMinutes(step.at)}</span>
                {taken && <Check size={22} strokeWidth={3} className="absolute top-2 text-patina" aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ol>
      <RewardTiles key={shown} className="mt-3" reward={steps[shown]?.reward ?? {}} />
      <Button
        size="lg" variant="primary" sfx={null} className="mt-4 w-full" disabled={due.length < 1}
        onClick={() => {
          showGain(claim('online'), '접속 보상');
          setPicked(null);
        }}
      >
        {due.length > 0 ? `선물 ${due.length}개 받기` : next ? '선물을 기다리는 중' : '오늘 보상을 모두 받았습니다'}
      </Button>
      <button type="button" onClick={close} className="mt-1.5 h-10 rounded-lg px-4 text-sm font-semibold text-bone-dim hover:bg-soot-700 hover:text-bone">닫기</button>
      <p className="mt-1 text-xs leading-relaxed text-bone-mute">화면을 켜 둔 시간만 셉니다. 자정에 새로 시작합니다.</p>
    </Popup>
  );
}
