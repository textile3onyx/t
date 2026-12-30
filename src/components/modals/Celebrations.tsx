import { Lock, LockOpen } from 'lucide-react';
import { useEffect } from 'react';
import { FEATURE_MAP, isSlotFeature, openSlots, SLOT_FEATURES, type FeatureDef } from '@/data/features';
import { SLOT_COUNT } from '@/store/types';
import { stageLabel } from '@/data/stages';
import { play } from '@/core/sound';
import { openTab } from '@/hooks/navigate';
import { useHeroName } from '@/hooks/useHeroName';
import { useQuiet } from '@/hooks/useQuiet';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { HeroPortrait } from '../ui/HeroPortrait';
import { RewardTiles } from '../ui/rewardView';
import { Popup, Sheet } from '../ui/Sheet';

/** 새 콘텐츠가 열릴 때마다 하나씩 뜨는 축하 창 */
export function UnlockPopup() {
  const id = useGame((s) => s.celebrate[0]);
  const close = useGame((s) => s.closeCelebrate);
  const named = useGame((s) => s.profile.name !== '');
  const wait = useUi((s) => s.revealing || s.powerSave || s.result !== null || s.offline !== null);
  // 기념비를 띄울 수 있는 순간이면 그쪽이 먼저다.
  const fame = useGame((s) => s.fame.pending.length > 0);
  const quiet = useQuiet();
  const def = id ? FEATURE_MAP.get(id) : undefined;
  const show = def !== undefined && !wait && named && !(fame && quiet);
  useEffect(() => {
    if (show) play('unlock');
  }, [show, id]);
  if (!def || !show) return null;
  if (isSlotFeature(def.id)) return <SlotPopup key={def.id} def={def} onClose={close} />;
  return (
    <Popup key={def.id} label={`${def.name} 해금`} onClose={close}>
      <span className="mx-auto grid size-20 animate-unlock place-items-center rounded-full bg-linear-to-b from-[#ffcf7a] to-ember-deep text-[#2a1408] shadow-[0_0_34px_rgba(255,140,60,0.65)]">
        <LockOpen size={38} strokeWidth={2.4} aria-hidden="true" />
      </span>
      <p className="mt-4 text-[13px] font-bold text-ember">스테이지 {stageLabel(def.stage)} 클리어</p>
      <p className="mt-1 font-display text-2xl leading-tight font-extrabold">{def.name} 해금</p>
      <p className="mt-2 text-sm text-bone-dim">{def.desc}</p>
      {def.grant && <RewardTiles reward={def.grant} className="mt-4" />}
      <Button size="lg" variant="primary" className="mt-5 w-full" onClick={close}>확인</Button>
    </Popup>
  );
}

/** 출격 자리가 하나 늘어나는 순간. 다섯 자리 중 새로 열린 칸의 자물쇠가 풀린다. */
function SlotPopup({ def, onClose }: { def: FeatureDef; onClose: () => void }) {
  const slot = SLOT_FEATURES.indexOf(def.id) + 1;
  const heroes = useGame((s) => s.presets.stage.heroes);
  const open = useGame((s) => openSlots(s.unlocked));
  const byStage = useGame((s) => s.stage - 1 >= def.stage);
  const bench = useGame((s) => Object.keys(s.heroes).length > s.presets.stage.heroes.filter(Boolean).length);
  return (
    <Popup label={def.name + ' 개방'} onClose={onClose} glow="#ffcf7a">
      <p className="text-[13px] font-bold text-ember">{byStage ? `스테이지 ${stageLabel(def.stage)} 클리어` : `길잡이 임무 #${def.guide} 달성`}</p>
      <p className="mt-1 font-display text-[26px] leading-tight font-extrabold">{slot + 1}번 출격 슬롯 개방</p>
      <div className="mt-5 flex justify-center gap-1.5" aria-hidden="true">
        {Array.from({ length: SLOT_COUNT }, (_, i) => {
          const id = heroes[i];
          if (i === slot)
            return (
              <span key={i} className="relative grid size-[58px] shrink-0 animate-slot place-items-center rounded-xl bg-linear-to-b from-[#ffdf9a] to-ember-deep text-[#2a1408] shadow-[0_0_30px_rgba(255,170,80,0.8)]">
                <LockOpen size={26} strokeWidth={2.4} />
                <span className="absolute -inset-3 rounded-2xl" style={{ background: 'radial-gradient(circle, #ffdf9a, transparent 65%)', animation: 'flare 0.9s 0.35s ease-out both' }} />
              </span>
            );
          if (i < open && id) return <HeroPortrait key={i} id={id} className="mt-1.5 size-[46px]" />;
          return (
            <span key={i} className="mt-1.5 grid size-[46px] shrink-0 place-items-center rounded-[10px] bg-soot-950 text-bone-mute">
              {i < open ? <span className="font-display text-base font-extrabold">{i + 1}</span> : <Lock size={16} />}
            </span>
          );
        })}
      </div>
      <p className="mt-5 text-sm text-bone-dim">{def.desc}</p>
      <div className="mt-5 flex gap-2">
        <Button size="lg" variant={bench ? 'secondary' : 'primary'} className="flex-1" onClick={onClose}>확인</Button>
        {bench && <Button size="lg" variant="primary" className="flex-1" onClick={() => { onClose(); openTab('party'); }}>편성하기</Button>}
      </div>
    </Popup>
  );
}

/** 보상을 받을 때마다 잠깐 떠올랐다 사라지는 표시. 조작을 막지 않는다. */
export function GainPopup() {
  const gained = useUi((s) => s.gained);
  useEffect(() => {
    if (!gained) return;
    const timer = setTimeout(() => useUi.setState({ gained: null }), 1700);
    return () => clearTimeout(timer);
  }, [gained]);
  if (!gained) return null;
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[36%] z-50 flex justify-center px-6" role="status">
      <div key={gained.id} className="w-full max-w-[340px] animate-gain rounded-2xl bg-soot-800 px-3 pt-3 pb-3.5 text-center shadow-[inset_0_0_0_1px_#8a5a24,0_16px_40px_rgba(0,0,0,0.6)]">
        <p className="mb-2.5 font-display text-base font-bold text-gold">{gained.title}</p>
        <RewardTiles reward={gained.reward} />
      </div>
    </div>
  );
}

/** 예전 버전의 저장을 새 밸런스로 옮긴 뒤 한 번 보여 주는 안내 */
export function NoticeSheet() {
  const notice = useGame((s) => s.notice);
  const close = useGame((s) => s.closeNotice);
  const offline = useUi((s) => s.offline !== null);
  const named = useGame((s) => s.profile.name !== '');
  const nameOf = useHeroName();
  if (!notice || offline || !named) return null;
  return (
    <Sheet title="원정이 새로워졌습니다" onClose={close} footer={<Button size="lg" variant="primary" className="w-full" onClick={close}>계속하기</Button>}>
      <p className="text-sm leading-relaxed text-bone-dim">
        이전에 모은 영웅, 장비, 유물, 재화와 성장 레벨은 그대로 옮겼습니다.
      </p>
      {notice.from !== notice.to && (
        <p className="mt-3 rounded-xl bg-soot-800 px-4 py-3 text-center text-base font-bold">
          스테이지 {stageLabel(notice.from)} <span className="text-bone-mute">→</span> <span className="text-ember">{stageLabel(notice.to)}</span>
          <span className="mt-1 block text-[13px] font-medium text-bone-dim">새 기준에서 지금 전투력으로 싸울 수 있는 곳입니다.</span>
        </p>
      )}
      {notice.benched.length > 0 && (
        <div className="mt-3 rounded-xl bg-soot-800 px-4 py-3">
          <p className="text-sm font-bold">출격 슬롯이 하나씩 열리는 방식으로 바뀌었습니다</p>
          <p className="mt-1 text-[13px] leading-relaxed text-bone-dim">아직 열리지 않은 자리에 있던 동료를 대기 명단으로 옮겼습니다. 스테이지를 깨거나 길잡이 임무를 이어 가면 다시 세울 수 있습니다.</p>
          <ul className="mt-2.5 flex gap-3">
            {notice.benched.map((id) => (
              <li key={id} className="flex w-14 flex-col items-center gap-1 text-xs font-semibold"><HeroPortrait id={id} className="size-12" />{nameOf(id)}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="mt-3 text-sm leading-relaxed text-bone-dim">동료 41명과 인연, 픽업·유물 소환, 상점이 새로 생겼습니다.</p>
    </Sheet>
  );
}
