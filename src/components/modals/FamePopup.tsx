import { rankOf } from '@/data/ranks';
import { fameRate, fameReward } from '@/data/fame';
import { stageLabel, themeOf } from '@/data/stages';
import { showGain } from '@/hooks/navigate';
import { useHeroName } from '@/hooks/useHeroName';
import { useQuiet } from '@/hooks/useQuiet';
import { LEADER_ID } from '@/data/heroes';
import { useGame } from '@/store/gameStore';
import type { FameRecord } from '@/store/types';
import { BragButton } from '../ui/BragButton';
import { Button } from '../ui/Button';
import { Confetti } from '../ui/Confetti';
import { HeroArt } from '../ui/HeroPortrait';
import { RewardTiles } from '../ui/rewardView';
import { Popup } from '../ui/Sheet';

/** 챕터 보스 최초 토벌과 승급을 새기는 서버 돌파 기념비 */
export function FamePopup() {
  const record = useGame((s) => s.fame.pending[0]);
  const quiet = useQuiet();
  return record && quiet ? <Monument key={`${record.kind}${record.level}`} record={record} /> : null;
}

function Monument({ record }: { record: FameRecord }) {
  const claim = useGame((s) => s.claimFame);
  const nameOf = useHeroName();
  const { kind, level } = record;
  const boss = kind === 'chapter';
  const rate = fameRate(kind, level).toFixed(1);
  const title = boss ? `${themeOf(level * 10).name} 평정` : `${rankOf(level).name} 서임`;
  const deed = boss ? `챕터 보스 ${stageLabel(level * 10)} 최초 토벌` : '승급 시험 통과';
  const close = () => showGain(claim(), '돌파 기념 보상');
  return (
    <>
      <Popup label="명예의 전당" onClose={close} glow="#ffcf5a">
        <p className="text-[13px] font-bold tracking-wide text-gold">명예의 전당 기록</p>
        <p className="mt-1 font-display text-[25px] leading-tight font-extrabold [text-wrap:balance]">서버 상위 <span className="text-gold">{rate}%</span> 돌파!</p>
        {/* 석비: 내 모습과 이름을 새긴다 */}
        <div className="relative mx-auto mt-4 flex w-[204px] flex-col items-center rounded-t-[102px] rounded-b-lg bg-linear-to-b from-[#6b5a52] via-[#4c3f3c] to-[#2c2426] px-4 pt-5 pb-3.5 shadow-[inset_0_2px_0_rgba(255,236,200,0.4),inset_0_0_0_5px_#2c2426,inset_0_0_0_6px_#c89a45,0_8px_24px_rgba(0,0,0,0.5)]">
          <span className="grid size-[92px] place-items-center overflow-hidden rounded-full bg-[radial-gradient(circle_at_50%_35%,#ffb35c66,#1a1118_72%)] shadow-[0_0_0_3px_#c89a45]">
            <HeroArt id={LEADER_ID} className="size-[92px]" />
          </span>
          <span className="mt-2.5 font-display text-xl leading-tight font-extrabold text-[#ffe6b8]">{nameOf(LEADER_ID)}</span>
          <span className="mt-0.5 text-sm font-bold text-[#f0d3a0]">{title}</span>
          <span className="mt-0.5 text-xs text-[#cbb9a8]">{deed}</span>
        </div>
        <RewardTiles reward={fameReward(kind, level)} className="mt-4" />
        <div className="mt-4 flex flex-col gap-2">
          <BragButton line={boss ? `챕터 보스 ${stageLabel(level * 10)} 뚫었습니다! 상위 ${rate}%래요` : `${rankOf(level).name} 승급했습니다! 상위 ${rate}%래요`} className="w-full" />
          <Button size="lg" variant="primary" className="w-full" onClick={close}>기념 보상 받기</Button>
        </div>
      </Popup>
      <Confetti />
    </>
  );
}
