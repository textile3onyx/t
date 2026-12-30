import { Dices } from 'lucide-react';
import { NAME_MAX, randomName } from '@/data/profile';
import { play } from '@/core/sound';

/** 닉네임 입력칸과 추천 주사위. 한글 조합 중에 글자가 잘리지 않도록 길이는 막지 않고 알려만 준다. */
export function NameField({ value, onChange, error, autoFocus = false }: { value: string; onChange: (name: string) => void; error: string | null; autoFocus?: boolean }) {
  const n = [...value].length;
  return (
    <div>
      <div className="flex gap-2">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">닉네임</span>
          <input
            type="text"
            value={value}
            autoFocus={autoFocus}
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="done"
            placeholder="2~8자"
            aria-invalid={error !== null}
            onChange={(e) => onChange(e.target.value.replace(/\s/g, ''))}
            className={`h-13 w-full rounded-xl bg-soot-950 pr-12 pl-4 text-lg font-bold outline-none placeholder:font-medium placeholder:text-bone-mute ${error ? 'shadow-[inset_0_0_0_2px_#ff7d74]' : 'shadow-[inset_0_0_0_2px_#6b4a34] focus:shadow-[inset_0_0_0_2px_#ff7a35]'}`}
            style={{ userSelect: 'text' }}
          />
          <span className={`pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs font-bold ${n > NAME_MAX ? 'text-blood' : 'text-bone-mute'}`}>{n}/{NAME_MAX}</span>
        </label>
        <button
          type="button"
          aria-label="이름 추천받기"
          onClick={() => {
            play('flip');
            onChange(randomName());
          }}
          className="grid size-13 shrink-0 place-items-center rounded-xl bg-soot-700 text-gold shadow-[inset_0_1px_0_rgba(255,240,220,0.16)] transition-transform duration-150 hover:bg-soot-600 active:rotate-45"
        >
          <Dices size={24} aria-hidden="true" />
        </button>
      </div>
      <p className={`mt-1.5 min-h-5 text-[13px] ${error ? 'font-semibold text-blood' : 'text-bone-mute'}`} role={error ? 'alert' : undefined}>{error ?? '한글·영문·숫자를 씁니다. 주사위는 이름을 추천합니다.'}</p>
    </div>
  );
}
