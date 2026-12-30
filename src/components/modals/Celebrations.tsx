import { LockOpen } from 'lucide-react';
import { useEffect } from 'react';
import { FEATURE_MAP } from '@/data/features';
import { stageLabel } from '@/data/stages';
import { play } from '@/lib/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { RewardTiles } from '../ui/rewardView';
import { Popup, Sheet } from '../ui/Sheet';

/** 새 콘텐츠가 열릴 때마다 하나씩 뜨는 축하 창 */
export function UnlockPopup() {
  const id = useGame((s) => s.celebrate[0]);
  const close = useGame((s) => s.closeCelebrate);
  const wait = useUi((s) => s.revealing || s.powerSave || s.result !== null || s.offline !== null);
  const def = id ? FEATURE_MAP.get(id) : undefined;
  const show = def !== undefined && !wait;
  useEffect(() => {
    if (show) play('win');
  }, [show, id]);
  if (!def || !show) return null;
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
  if (!notice || offline) return null;
  return (
    <Sheet title="원정이 새로워졌습니다" onClose={close} footer={<Button size="lg" variant="primary" className="w-full" onClick={close}>계속하기</Button>}>
      <p className="text-sm leading-relaxed text-bone-dim">
        몬스터와 성장 수치를 전부 다시 맞췄습니다. 이전에 모은 영웅, 장비, 유물, 재화와 성장 레벨은 그대로 옮겼습니다.
      </p>
      {notice.from !== notice.to && (
        <p className="mt-3 rounded-xl bg-soot-800 px-4 py-3 text-center text-base font-bold">
          스테이지 {stageLabel(notice.from)} <span className="text-bone-mute">→</span> <span className="text-ember">{stageLabel(notice.to)}</span>
          <span className="mt-1 block text-[13px] font-medium text-bone-dim">새 기준에서 지금 전투력으로 싸울 수 있는 곳입니다.</span>
        </p>
      )}
      <p className="mt-3 text-sm leading-relaxed text-bone-dim">퀘스트, 업적, 패스, 출석, 승급전이 새로 생겼습니다. 전투 화면 왼쪽 아이콘에서 시작하세요.</p>
    </Sheet>
  );
}
