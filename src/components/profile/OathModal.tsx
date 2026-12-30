import { useEffect, useState } from 'react';
import { LEADER_ID } from '@/data/heroes';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { HeroArt } from '../ui/HeroPortrait';
import { useDialog } from '../ui/useDialog';
import { NameField } from './NameField';

const CEREMONY_MS = 2100;

/** 이름이 없는 플레이어가 처음 만나는 화면. 이름을 새겨야 원정이 시작된다. */
export function OathModal() {
  const named = useGame((s) => s.profile.name !== '');
  const [sworn, setSworn] = useState<string | null>(null);
  useEffect(() => {
    if (!sworn) return;
    const timer = setTimeout(() => setSworn(null), CEREMONY_MS);
    return () => clearTimeout(timer);
  }, [sworn]);
  if (named && !sworn) return null;
  return <Ceremony sworn={sworn} onSworn={setSworn} />;
}

/** 어둠 속 제단 위의 검. 빛줄기는 이름을 새기면 밝아진다. */
function Altar({ lit }: { lit: boolean }) {
  return (
    <div className="relative h-[clamp(170px,34dvh,280px)] w-full shrink-0" aria-hidden="true">
      <span
        className="absolute inset-x-0 -top-10 bottom-0 transition-opacity duration-700"
        style={{ background: 'conic-gradient(from 180deg at 50% -8%, transparent 0 164deg, #ffcf8a55 176deg, #ffe6bd77 180deg, #ffcf8a55 184deg, transparent 196deg)', opacity: lit ? 1 : 0.45 }}
      />
      <span className="absolute bottom-3 left-1/2 h-9 w-64 -translate-x-1/2 rounded-[50%] transition-shadow duration-700" style={{ background: 'radial-gradient(#5a2a14, #1a1017 70%)', boxShadow: lit ? '0 0 0 2px #ffb35c, 0 0 46px #ff7a35' : '0 0 0 1px #6b4a34, 0 0 22px #ff7a3544' }} />
      <HeroArt id={LEADER_ID} full className="absolute bottom-1 left-1/2 aspect-square h-[88%] -translate-x-1/2" />
      {[14, 26, 74, 86].map((x, i) => (
        <span key={x} className="absolute w-1.5 rounded-t-sm bg-linear-to-b from-[#e8d9bf] to-[#7a6a58]" style={{ left: `${x}%`, bottom: i % 3 === 0 ? 14 : 4, height: 26 + (i % 2) * 12 }}>
          <span className="absolute -top-4 left-1/2 h-4 w-2.5 -translate-x-1/2 rounded-[50%_50%_50%_50%/65%_65%_35%_35%] bg-linear-to-t from-[#ff7a35] to-[#ffe9ad]" style={{ boxShadow: '0 0 16px 3px #ff9a4a88', animation: `heat ${1.3 + i * 0.27}s ease-in-out infinite` }} />
        </span>
      ))}
    </div>
  );
}

function Ceremony({ sworn, onSworn }: { sworn: string | null; onSworn: (name: string) => void }) {
  const veteran = useGame((s) => s.stage > 1 || s.guide.index > 0);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const { id, panel } = useDialog(() => undefined, false);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const problem = useGame.getState().setName(name);
    setError(problem);
    if (problem) {
      play('error');
      return;
    }
    play('oath');
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    onSworn(name);
  };
  return (
    <div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${id}-title`}
      tabIndex={-1}
      className="scroll-y absolute inset-0 z-[55] flex animate-fade flex-col outline-none"
      style={{ background: 'radial-gradient(circle at 50% 24%, #3a1c18, transparent 58%), #0c080d' }}
    >
      <div className="m-auto flex w-full max-w-[390px] flex-col items-center px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
        <Altar lit={sworn !== null} />
        {sworn ? (
          <div className="mt-3 flex min-h-[248px] w-full animate-pop flex-col items-center justify-center text-center" role="status">
            <p className="font-display text-lg font-semibold text-bone-dim">일어서십시오</p>
            <p className="mt-1 w-full animate-banner bg-linear-to-r from-transparent via-[#6b2a14] to-transparent py-3 font-display text-[34px] leading-tight font-extrabold text-[#ffdca8]">{sworn} 경</p>
            <p className="mt-2 text-sm text-bone-dim">꺼진 왕국의 마지막 불씨가 당신을 따릅니다.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-3 min-h-[248px] w-full">
            <p className="text-center font-display text-base font-semibold text-ember">기사 서임식</p>
            <h2 id={`${id}-title`} className="mt-1 text-center font-display text-[25px] leading-snug font-extrabold text-[#ffe6c4]">당신의 이름을 새기십시오</h2>
            <p className="mt-1.5 mb-4 text-center text-sm leading-relaxed text-bone-dim">
              {veteran ? '함께 싸워 온 주인공은 이제 당신 자신입니다. 진행 상황은 그대로입니다.' : '새긴 이름은 원정대의 맨 앞에서 싸우는 당신의 이름이 됩니다.'}
            </p>
            <NameField value={name} error={error} onChange={(v) => { setName(v); setError(null); }} />
            <Button type="submit" size="lg" variant="primary" sfx={null} className="mt-2 w-full" disabled={name.length === 0}>이름 새기기</Button>
          </form>
        )}
      </div>
    </div>
  );
}
