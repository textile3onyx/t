import { Check, Lock } from 'lucide-react';
import { FEATURES, unlockMark } from '@/data/features';
import { stageLabel } from '@/data/stages';
import { useGame } from '@/store/gameStore';

/** 아직 열린 탭이 없을 때 본문 자리를 채우는 해금 여정 */
export function RoadMap() {
  const unlocked = useGame((s) => s.unlocked);
  const cleared = useGame((s) => s.stage - 1);
  const next = FEATURES.find((f) => !unlocked.includes(f.id));
  return (
    <div className="scroll-y h-full px-4 pt-4 pb-4">
      <h2 className="font-display text-lg font-bold">{next ? `${next.summon ? `소환 레벨 ${next.summon}에` : `${stageLabel(next.stage)}을 넘으면`} ${next.name}` : '모든 콘텐츠가 열렸습니다'}</h2>
      <p className="mt-1 text-[13px] text-bone-dim">스테이지를 돌파할 때마다 새로운 콘텐츠가 열립니다.</p>
      <ol className="mt-3">
        {FEATURES.map((f, i) => {
          const open = unlocked.includes(f.id);
          const on = f.id === next?.id;
          return (
            <li key={f.id} className="relative flex items-center gap-3 py-1.5">
              {i < FEATURES.length - 1 && <span className={`absolute top-1/2 left-[17px] h-full w-0.5 ${open ? 'bg-ember-deep' : 'bg-soot-700'}`} aria-hidden="true" />}
              <span className={`relative z-[1] grid size-9 shrink-0 place-items-center rounded-full ${open ? 'bg-ember-deep text-white' : on ? 'bg-soot-700 text-gold shadow-[0_0_0_2px_#ffc940]' : 'bg-soot-800 text-bone-mute'}`}>
                {open ? <Check size={17} aria-label="해금됨" /> : <Lock size={15} aria-label="잠김" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-bold ${open || on ? '' : 'text-bone-dim'}`}>{f.name}</span>
                <span className="block truncate text-[13px] text-bone-mute">{f.guide && !open ? `또는 길잡이 임무 #${f.guide} 달성` : f.desc}</span>
              </span>
              <span className={`text-[13px] font-extrabold ${on ? 'text-gold' : 'text-bone-mute'}`}>{unlockMark(f)}</span>
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-center text-[13px] text-bone-mute">지금까지 클리어 {cleared > 0 ? stageLabel(cleared) : '없음'}</p>
    </div>
  );
}
