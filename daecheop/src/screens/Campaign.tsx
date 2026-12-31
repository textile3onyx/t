import { ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { BATTLES, CHAPTERS, battleDef } from '../data/campaign';
import type { FactionId } from '../data/types';
import { isOpen, totalStars, useSave } from '../store/save';
import { Sprite } from '../components/Sprite';
import { Stars } from '../components/Stars';

const FACE: Record<number, [string, FactionId]> = { 1: ['eulji', 'goguryeo'], 2: ['yeon', 'goguryeo'], 3: ['gang', 'goryeo'] };

export function Campaign({ onBack, onPick }: { onBack: () => void; onPick: (id: string) => void }) {
  const cleared = useSave((s) => s.cleared);
  return (
    <main className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-1 border-b border-ink-700 bg-ink-900 px-1 pt-safe">
        <button type="button" onClick={onBack} aria-label="처음으로" className="grid size-11 place-items-center text-hanji-dim">
          <ChevronLeft size={22} />
        </button>
        <h1 className="flex-1 font-serif text-[18px] font-black text-hanji">전장 고르기</h1>
        <p className="flex items-center gap-1.5 pr-3 text-[13px] font-bold text-gilt-bright">
          <Stars count={1} max={1} size={14} />
          {totalStars(cleared)} / {BATTLES.length * 3}
        </p>
      </header>
      <div className="scroll-y min-h-0 flex-1 space-y-4 px-3 py-4 pb-safe">
        {CHAPTERS.map((ch) => {
          const [sprite, faction] = FACE[ch.id] ?? ['eulji', 'goguryeo'];
          return (
            <section key={ch.id} className="paper animate-rise overflow-hidden rounded-lg" style={{ animationDelay: `${(ch.id - 1) * 70}ms` }}>
              <div className="flex items-start gap-3 px-3.5 pt-3.5 pb-3">
                <div className="grid size-[60px] shrink-0 place-items-center rounded-md bg-[#cdbd98] ring-1 ring-[#a8956b]">
                  <Sprite id={sprite} faction={faction} scale={3} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11.5px] font-bold tracking-wider text-seal">
                    제{ch.id}장 · {ch.years}
                  </p>
                  <h2 className="font-serif text-[21px] leading-tight font-black text-[#231d15]">{ch.title}</h2>
                  <p className="mt-0.5 text-[12.5px] font-semibold text-[#5a4c38]">
                    {ch.hero} 대 {ch.foe}
                  </p>
                </div>
              </div>
              <p className="px-3.5 pb-3 font-serif text-[13.5px] leading-relaxed text-[#3a3023]">{ch.blurb}</p>
              <ol className="border-t border-[#b9a882]">
                {ch.battles.map((id, i) => {
                  const def = battleDef(id);
                  const open = isOpen(cleared, id);
                  const clear = cleared[id];
                  return (
                    <li key={id} className="border-b border-[#cdbd98] last:border-b-0">
                      <button
                        type="button"
                        disabled={!open}
                        onClick={() => onPick(id)}
                        className="flex min-h-14 w-full items-center gap-3 px-3.5 py-2 text-left active:bg-[#dccfae] disabled:opacity-55"
                      >
                        <span
                          className={`grid size-7 shrink-0 place-items-center rounded-full font-pixel text-[12px] leading-none ${
                            clear ? 'bg-seal text-[#ffe9d6]' : open ? 'bg-[#231d15] text-paper' : 'bg-[#b9a882] text-[#5a4c38]'
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-serif text-[15.5px] font-black text-[#231d15]">{def.title}</span>
                          <span className="block truncate text-[12px] text-[#6b5b43]">
                            {open ? `${def.date} · ${def.place}` : '앞 전장을 이기면 열립니다'}
                          </span>
                        </span>
                        {clear ? <Stars count={clear.stars} size={15} /> : open ? (
                          <ChevronRight size={18} className="shrink-0 text-[#6b5b43]" />
                        ) : (
                          <Lock size={15} className="shrink-0 text-[#6b5b43]" aria-label="잠김" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}
        <p className="px-2 pb-2 text-center text-[12px] leading-relaxed text-hanji-mute">
          기록에 전하는 것과 이 게임이 지어낸 것은 전장마다 따로 적어 두었습니다.
        </p>
      </div>
    </main>
  );
}
