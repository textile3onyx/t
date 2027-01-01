import { ChevronUp, Lock } from 'lucide-react';
import { useState } from 'react';
import { batchOf, FORGE_BATCHES, GRADES } from '@/data/equipment';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 한 번에 여는 개수. 화로 레벨이 모자란 칸은 자물쇠와 필요한 레벨을 보여 준다. */
export function BatchRow({ onPick }: { onPick?: () => void }) {
  const level = useGame((s) => s.anvilLevel);
  const now = useGame((s) => batchOf(s.anvilLevel, s.forgeCount));
  return (
    <div role="group" aria-label="한 번에 단조할 개수" className="grid grid-cols-5 gap-1">
      {FORGE_BATCHES.map((b) => {
        const locked = level < b.level;
        return (
          <button
            key={b.count}
            type="button"
            aria-pressed={b.count === now}
            aria-label={`${b.count}개씩${locked ? `, 화로 Lv.${b.level}에 열림` : ''}`}
            onClick={() => {
              if (locked) {
                play('error');
                useUi.getState().toast(`화로 Lv.${b.level}이 되면 ${b.count}개씩 단조할 수 있습니다.`);
                return;
              }
              play('tap');
              useGame.getState().setForgeCount(b.count);
              onPick?.();
            }}
            className={`flex min-h-11 flex-col items-center justify-center rounded-lg leading-tight font-bold [@media(max-height:700px)]:min-h-9 ${b.count === now ? 'bg-soot-600 text-bone shadow-[inset_0_0_0_1px_var(--border-gold)]' : locked ? 'bg-soot-950 text-bone-mute' : 'bg-soot-950 text-bone-dim hover:text-bone'}`}
          >
            <span className="text-[13px]">{b.count}개</span>
            {locked && <span className="flex items-center gap-0.5 text-[11px] whitespace-nowrap"><Lock size={10} aria-hidden="true" />Lv.{b.level}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** 연속으로 단조할 때 보관함에 남길 등급. 능력치는 보지 않는다. */
export function KeepRow() {
  const grade = useGame((s) => s.autoForge.grade);
  const set = useGame((s) => s.setAutoForge);
  return (
    <>
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="남길 등급">
        {GRADES.map((g, i) => (
          <button
            key={g.name}
            type="button"
            aria-pressed={grade === i}
            aria-label={i === 0 ? '모두 남기기' : `${g.name} 이상 남기기`}
            onClick={() => {
              play('tap');
              set({ grade: i });
            }}
            className="min-h-10 rounded-lg text-[13px] font-bold [@media(max-height:700px)]:min-h-9"
            style={grade === i ? { background: i === 0 ? '#f4f1ea' : g.color, color: '#0c111e' } : { background: '#0b0f1c', color: i === 0 ? '#f4f1ea' : g.color }}
          >
            {i === 0 ? '모두' : g.name}
          </button>
        ))}
      </div>
      <p className="mt-1.5 text-[13px] leading-snug text-bone-dim">{grade === 0 ? '나온 장비를 모두 남깁니다.' : `${GRADES[grade]?.name ?? ''} 이상만 남기고, 그 아래는 바로 분해합니다.`}</p>
    </>
  );
}

/** 단조 버튼 옆에 붙는 개수 선택. 누르면 바로 위에 펼쳐진다. */
export function BatchPicker() {
  const [open, setOpen] = useState(false);
  const count = useGame((s) => batchOf(s.anvilLevel, s.forgeCount));
  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-label={`한 번에 ${count}개씩 단조. 눌러서 바꾸기`}
        onClick={() => {
          play('tap');
          setOpen(!open);
        }}
        className="flex min-h-13 w-12 shrink-0 flex-col items-center justify-center rounded-r-xl bg-soot-800 leading-tight font-bold shadow-[inset_0_0_0_1px_var(--border-wood)] hover:bg-soot-700"
      >
        <ChevronUp size={14} className={`text-gold transition-transform duration-150 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        <span className="text-[13px]">{count}개</span>
      </button>
      {open && (
        <>
          <button type="button" tabIndex={-1} aria-hidden="true" className="fixed inset-0 z-10 cursor-default" onClick={() => setOpen(false)} />
          <div className="absolute inset-x-0 bottom-full z-20 mb-1 animate-pop oriental-card p-2 [@media(max-height:700px)]:py-1.5" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
            <p className="mb-1 text-xs font-bold text-bone-dim">한 번에 단조할 개수</p>
            <BatchRow onPick={() => setOpen(false)} />
            <p className="mt-2 mb-1 text-xs font-bold text-bone-dim">여러 개를 단조할 때 남길 등급</p>
            <KeepRow />
          </div>
        </>
      )}
    </>
  );
}
