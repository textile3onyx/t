import { ChevronLeft } from 'lucide-react';
import { CHAPTERS } from '../data/campaign';
import type { BattleDef } from '../data/types';
import { MapPreview } from '../components/MapPreview';
import { Stars } from '../components/Stars';
import { useSave } from '../store/save';

function Row({ label, tone, children }: { label: string; tone: string; children: string }) {
  return (
    <div className="flex items-start gap-2.5 py-1.5">
      <dt className={`mt-px w-10 shrink-0 rounded-sm py-0.5 text-center text-[11.5px] leading-tight font-black ${tone}`}>{label}</dt>
      <dd className="min-w-0 flex-1 text-[13.5px] leading-snug font-semibold text-[#231d15]">{children}</dd>
    </div>
  );
}

/** 싸우기 전에 읽는 이야기와 전장의 모습 */
export function Briefing({ def, onBack, onStart }: { def: BattleDef; onBack: () => void; onStart: () => void }) {
  const clear = useSave((s) => s.cleared[def.id]);
  const chapter = CHAPTERS.find((c) => c.id === def.chapter);
  const third = def.par ? `${def.par}차례 안에 승리` : '한 부대도 잃지 않고 승리';
  return (
    <main className="flex h-full flex-col">
      <header className="flex shrink-0 items-center gap-1 border-b border-ink-700 bg-ink-900 px-1 pt-safe">
        <button type="button" onClick={onBack} aria-label="전장 고르기로" className="grid size-11 place-items-center text-hanji-dim">
          <ChevronLeft size={22} />
        </button>
        <p className="flex-1 truncate text-[13px] font-semibold text-hanji-dim">
          제{def.chapter}장 {chapter?.title}
        </p>
        {clear && (
          <span className="pr-3">
            <Stars count={clear.stars} size={15} />
          </span>
        )}
      </header>
      <div className="scroll-y min-h-0 flex-1 px-3 py-4">
        <article className="paper animate-rise rounded-lg px-4 pt-4 pb-4">
          <p className="text-[12px] font-bold tracking-wider text-seal">
            {def.date} · {def.place}
          </p>
          <h1 className="mt-0.5 font-serif text-[26px] leading-tight font-black text-[#231d15]">{def.title}</h1>
          <div className="mt-3 space-y-2.5 font-serif text-[14.5px] leading-[1.75] text-[#2e261b]">
            {def.briefing.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
          <div className="mt-4 flex justify-center rounded-md bg-[#231d15] p-2">
            <MapPreview def={def} scale={2} />
          </div>
          <dl className="mt-3 divide-y divide-[#cdbd98]">
            <Row label="승리" tone="bg-indigo text-white">{def.goalText}</Row>
            <Row label="패배" tone="bg-seal text-white">
              {`${def.loseText}${def.turnLimit ? `. ${def.turnLimit}차례를 넘겨도 진다` : ''}`}
            </Row>
            {def.stratagem && (
              <Row label="계책" tone="bg-gilt text-[#231d15]">{`${def.stratagem.name}: ${def.stratagem.text}`}</Row>
            )}
            <Row label="별 셋" tone="bg-[#231d15] text-gilt-bright">{`손실 ${def.maxLoss}부대 이하, ${third}`}</Row>
          </dl>
        </article>
      </div>
      <div className="shrink-0 border-t border-ink-700 bg-ink-900 px-3 pt-3 pb-safe">
        <button type="button" onClick={onStart} className="btn-seal mb-3 h-13 w-full rounded-lg text-[17px] tracking-wide">
          출진
        </button>
      </div>
    </main>
  );
}
