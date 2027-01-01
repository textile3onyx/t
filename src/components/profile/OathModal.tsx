import { useEffect, useState } from 'react';
import { LEADER_ID } from '@/data/heroes';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { BackupLoad } from '../modals/BackupPanel';
import { HeroArt } from '../ui/HeroPortrait';
import { useDialog } from '../ui/useDialog';
import { NameField } from './NameField';

const CEREMONY_MS = 2100;

/** 이름이 없는 플레이어가 처음 만나는 화면. 이름을 새겨야 이야기가 시작된다. */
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

/** 달밤의 마당에 갓 깨어난 도깨비. 이름을 새기면 도깨비불이 밝아진다. */
function Altar({ lit }: { lit: boolean }) {
  return (
    <div className="relative h-[clamp(170px,34dvh,280px)] w-full shrink-0" aria-hidden="true">
      <span
        className="absolute inset-x-0 -top-10 bottom-0 transition-opacity duration-700"
        style={{ background: 'radial-gradient(ellipse 46% 60% at 50% 70%, #2ce6d866, #2ce6d81f 55%, transparent 78%)', opacity: lit ? 1 : 0.45 }}
      />
      <span className="absolute bottom-3 left-1/2 h-9 w-64 -translate-x-1/2 rounded-[50%] transition-shadow duration-700" style={{ background: 'radial-gradient(#5a2a14, #0c111e 70%)', boxShadow: lit ? '0 0 0 2px #ffb35c, 0 0 46px #ff5722' : '0 0 0 1px #6b4a34, 0 0 22px #ff572244' }} />
      <HeroArt id={LEADER_ID} full className="absolute bottom-1 left-1/2 aspect-square h-[88%] -translate-x-1/2" />
      {[14, 26, 74, 86].map((x, i) => (
        <span key={x} className="absolute w-1.5 rounded-t-sm bg-linear-to-b from-[#e8d9bf] to-[#4a5988]" style={{ left: `${x}%`, bottom: i % 3 === 0 ? 14 : 4, height: 26 + (i % 2) * 12 }}>
          <span className="absolute -top-4 left-1/2 h-4 w-2.5 -translate-x-1/2 rounded-[50%_50%_50%_50%/65%_65%_35%_35%] bg-linear-to-t from-[#ff5722] to-[#ffe9ad]" style={{ boxShadow: '0 0 16px 3px #ff9a4a88', animation: `heat ${1.3 + i * 0.27}s ease-in-out infinite` }} />
        </span>
      ))}
    </div>
  );
}

function Ceremony({ sworn, onSworn }: { sworn: string | null; onSworn: (name: string) => void }) {
  const veteran = useGame((s) => s.stage > 1 || s.guide.index > 0);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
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
      style={{ background: 'radial-gradient(circle at 50% 24%, #18305a, transparent 58%), #060914' }}
    >
      <div className="m-auto flex w-full max-w-[390px] flex-col items-center px-5 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
        <Altar lit={sworn !== null} />
        {sworn ? (
          <div className="mt-3 flex min-h-[248px] w-full animate-pop flex-col items-center justify-center text-center" role="status">
            <p className="font-display text-lg font-semibold text-bone-dim">눈을 뜨시오</p>
            <p className="mt-1 w-full animate-banner bg-linear-to-r from-transparent via-[#0a4650] to-transparent py-3 font-display text-[34px] leading-tight font-extrabold text-[#ffdca8]">{sworn}</p>
            <p className="mt-2 text-sm text-bone-dim">꺼져 가던 대장간의 화로가 다시 타오릅니다.</p>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-3 min-h-[248px] w-full">
            <p className="text-center font-display text-base font-semibold text-ember">도깨비불 각성</p>
            <h2 id={`${id}-title`} className="mt-1 text-center font-display text-[25px] leading-snug font-extrabold text-[#ffe6c4]">명패에 그대의 이름을 새기시오</h2>
            <p className="mt-1.5 mb-4 text-center text-sm leading-relaxed text-bone-dim">
              {veteran ? '함께 싸워 온 주인공은 이제 당신 자신입니다. 진행 상황은 그대로입니다.' : '새긴 이름은 패거리의 맨 앞에서 싸우는 그대의 이름이 됩니다.'}
            </p>
            <NameField value={name} error={error} onChange={(v) => { setName(v); setError(null); }} />
            <Button type="submit" size="lg" variant="primary" sfx={null} className="mt-2 w-full" disabled={name.length === 0}>이름 새기기</Button>
            {loading
              ? <div className="mt-4 oriental-card p-3.5"><BackupLoad fresh={!veteran} /></div>
              : <button type="button" onClick={() => { play('tap'); setLoading(true); }} className="mt-2 h-11 w-full rounded-lg text-sm font-semibold text-bone-dim hover:bg-soot-800 hover:text-bone">백업 코드로 이어 하기</button>}
          </form>
        )}
      </div>
    </div>
  );
}
