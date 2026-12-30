import { Check, ChevronRight, Lock, Pencil, Shirt, Swords } from 'lucide-react';
import { useState } from 'react';
import { FEATURE_MAP } from '@/data/features';
import { FRAMES, RENAME_DIA, TITLE_MAP, TITLES } from '@/data/profile';
import { rankOf, RANKS } from '@/data/ranks';
import { expToNext, stageLabel } from '@/data/stages';
import { ALL_SKINS } from '@/data/skins';
import { hasFrame, hasTitle } from '@/engine/profile';
import { trialReady } from '@/engine/progress';
import { openSheet } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { modsText } from '../hero/heroBits';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Bar, RedDot, Segmented } from '../ui/bits';
import { Avatar } from './Avatar';
import { NameField } from './NameField';

function Rename({ onDone }: { onDone: () => void }) {
  const renames = useGame((s) => s.profile.renames);
  const dia = useGame((s) => s.dia);
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const free = renames === 0;
  return (
    <form
      className="mt-2 rounded-xl bg-soot-800 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        const problem = useGame.getState().setName(name);
        setError(problem);
        play(problem ? 'error' : 'oath');
        if (problem) return;
        useUi.getState().toast(`새 닉네임: ${name}`, 'good');
        onDone();
      }}
    >
      <NameField value={name} error={error} autoFocus onChange={(v) => { setName(v); setError(null); }} />
      <div className="mt-1 flex gap-2">
        <Button className="flex-1" onClick={onDone}>취소</Button>
        <Button type="submit" variant="primary" sfx={null} className="flex-1" disabled={!name || (!free && dia < RENAME_DIA)}>
          {free ? '무료로 변경' : <><GameIcon name="dia" size={16} />{RENAME_DIA} 변경</>}
        </Button>
      </div>
    </form>
  );
}

function TitleList() {
  const state = useGame();
  return (
    <ul className="mt-2 space-y-1.5">
      {TITLES.map((t) => {
        const own = hasTitle(state, t);
        const on = state.profile.title === t.id;
        const effect = modsText(t.mods);
        return (
          <li key={t.id}>
            <button
              type="button"
              disabled={!own || on}
              aria-pressed={on}
              onClick={() => { play('equip'); state.wearTitle(t.id); }}
              className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-2 text-left ${on ? 'bg-soot-600' : own ? 'bg-soot-800 hover:bg-soot-700' : 'bg-soot-900'}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block font-display text-[15px] font-bold" style={{ color: own ? t.color : '#9d8f8c' }}>{t.name}</span>
                <span className="block text-[13px] text-bone-dim">{own ? effect || '효과 없음' : t.how}{!own && effect && <span className="text-bone-mute"> · {effect}</span>}</span>
              </span>
              {on ? <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold text-patina"><Check size={15} aria-hidden="true" />장착 중</span> : own ? <span className="shrink-0 text-[13px] font-bold text-ember">장착</span> : <Lock size={15} className="shrink-0 text-bone-mute" aria-label="미획득" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function FrameList() {
  const state = useGame();
  return (
    <ul className="mt-2 grid grid-cols-2 gap-2">
      {FRAMES.map((f) => {
        const own = hasFrame(state, f);
        const on = state.profile.frame === f.id;
        return (
          <li key={f.id}>
            <button
              type="button"
              disabled={!own || on}
              aria-pressed={on}
              onClick={() => { play('equip'); state.wearFrame(f.id); }}
              className={`relative flex h-full w-full flex-col items-center rounded-xl px-2 pt-5 pb-2.5 text-center ${on ? 'bg-soot-600' : own ? 'bg-soot-800 hover:bg-soot-700' : 'bg-soot-900'}`}
            >
              <span className={own ? '' : 'opacity-40 grayscale'}><Avatar frame={f.id} className="size-16" /></span>
              <span className={`mt-2.5 text-sm font-bold ${own ? '' : 'text-bone-mute'}`}>{f.name}</span>
              <span className={`text-xs leading-snug ${on ? 'font-bold text-patina' : own ? 'font-bold text-ember' : 'text-bone-mute'}`}>{on ? '장착 중' : own ? '장착' : f.how}</span>
              {!own && <Lock size={14} className="absolute top-2 right-2 text-bone-mute" aria-label="미획득" />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** 내 캐릭터: 닉네임, 계급, 칭호와 초상화 테두리 */
export function ProfileSheet() {
  const profile = useGame((s) => s.profile);
  const level = useGame((s) => s.userLevel);
  const exp = useGame((s) => s.userExp);
  const rank = useGame((s) => s.rank);
  const trial = useGame(trialReady);
  const canTrial = useGame((s) => s.unlocked.includes('promotion'));
  const [view, setView] = useState<'title' | 'frame'>('title');
  const [editing, setEditing] = useState(false);
  const title = TITLE_MAP.get(profile.title);
  const next = RANKS[rank + 1];
  const skins = useGame((s) => s.skins.length);
  const need = expToNext(level);
  return (
    <Sheet title="내 캐릭터" onClose={() => useUi.setState({ sheet: null })}>
      <div className="flex items-center gap-4 rounded-xl bg-[radial-gradient(circle_at_18%_40%,#6b2a1466,transparent_60%)] bg-soot-900 px-3 pt-5 pb-3.5">
        <Avatar className="size-20" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-[13px] font-bold" style={{ color: title?.color }}>{title?.name}</p>
          <p className="flex items-center gap-1">
            <span className="truncate font-display text-[22px] leading-tight font-extrabold">{profile.name}</span>
            <button type="button" aria-label="닉네임 변경" onClick={() => { play('tap'); setEditing((v) => !v); }} className="grid size-9 shrink-0 place-items-center rounded-full text-bone-dim hover:bg-soot-700 hover:text-bone"><Pencil size={16} /></button>
          </p>
          <p className="text-[13px] text-bone-dim">Lv.{level} · <b style={{ color: rankOf(rank).aura ?? undefined }}>{rankOf(rank).name}</b></p>
          <Bar className="mt-1.5 h-1.5" value={exp / need} color="#6fc0ec" label="경험치" />
        </div>
      </div>
      {editing && <Rename onDone={() => setEditing(false)} />}

      <button
        type="button"
        onClick={() => { play('tap'); openSheet('rank'); }}
        className={`relative mt-2 flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left ${trial ? 'bg-[#5a3208]' : 'bg-soot-800 hover:bg-soot-700'}`}
      >
        {canTrial ? <Swords size={20} className="text-ember" aria-hidden="true" /> : <Lock size={18} className="text-bone-mute" aria-hidden="true" />}
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">승급전</span>
          <span className="block text-[13px] text-bone-dim">
            {!canTrial ? `스테이지 ${stageLabel(FEATURE_MAP.get('promotion')?.stage ?? 1)} 클리어 시 열립니다` : !next ? '최고 계급입니다' : trial ? `${next.name} 시험에 도전할 수 있습니다` : `다음 계급 ${next.name}: Lv.${next.level}, ${stageLabel(next.stage)} 클리어`}
          </span>
        </span>
        <ChevronRight size={18} className="text-bone-mute" aria-hidden="true" />
        {trial && <RedDot className="top-1 right-1" />}
      </button>

      <button
        type="button"
        onClick={() => { play('tap'); openSheet('skins'); }}
        className="mt-2 flex min-h-14 w-full items-center gap-3 rounded-xl bg-soot-800 px-3 text-left hover:bg-soot-700"
      >
        <Shirt size={20} className="text-gold" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-bold">외형 도감 · 형상변환</span>
          <span className="block text-[13px] text-bone-dim">{skins}/{ALL_SKINS.length}종 수집 · 무기, 투구, 망토의 모습을 고릅니다</span>
        </span>
        <ChevronRight size={18} className="text-bone-mute" aria-hidden="true" />
      </button>

      <Segmented
        className="mt-3"
        label="꾸미기"
        value={view}
        onChange={(v) => { play('tap'); setView(v); }}
        options={[{ value: 'title', label: '칭호' }, { value: 'frame', label: '초상화 테두리' }]}
      />
      {view === 'title' ? <TitleList /> : <FrameList />}
    </Sheet>
  );
}
