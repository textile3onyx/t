import type { BattleDef } from '../data/types';
import { nextBattle } from '../data/campaign';

/** 이긴 뒤의 이야기. 기록과 지어낸 것을 갈라 적는다. */
export function Epilogue({ def, onNext, onList }: { def: BattleDef; onNext: (id: string) => void; onList: () => void }) {
  const next = nextBattle(def.id);
  const sameWar = next && next.chapter === def.chapter;
  return (
    <main className="flex h-full flex-col">
      <div className="scroll-y min-h-0 flex-1 px-3 pt-safe">
        <article className="paper my-4 animate-rise rounded-lg px-4 pt-4 pb-4">
          <p className="text-[12px] font-bold tracking-wider text-seal">{def.title} · 그 뒤</p>
          <div className="mt-2 space-y-2.5 font-serif text-[15px] leading-[1.8] text-[#2e261b]">
            {def.epilogue.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <aside className="mt-4 rounded-md border border-[#b9a882] bg-[#f6eedb] px-3 py-2.5">
            <h2 className="flex items-center gap-2 text-[12px] font-black text-[#231d15]">
              <span className="h-3 w-1 bg-seal" aria-hidden />
              기록과 이야기
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#3a3023]">{def.note}</p>
          </aside>
        </article>
      </div>
      <div className="flex shrink-0 gap-2 border-t border-ink-700 bg-ink-900 px-3 pt-3 pb-safe">
        <button type="button" onClick={onList} className={`btn-ink mb-3 h-13 rounded-lg px-4 text-[15px] ${next ? '' : 'flex-1'}`}>
          전장 고르기
        </button>
        {next && (
          <button type="button" onClick={() => onNext(next.id)} className="btn-seal mb-3 h-13 min-w-0 flex-1 rounded-lg text-[16px]">
            {sameWar ? '다음 전장' : `제${next.chapter}장으로`}
          </button>
        )}
      </div>
    </main>
  );
}
