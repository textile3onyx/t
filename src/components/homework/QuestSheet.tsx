import { Check, Gift, Lock } from 'lucide-react';
import { useState } from 'react';
import { FEATURE_MAP } from '@/data/features';
import { CHEST_POINTS, type QuestDef } from '@/data/quests';
import { mergeRewards } from '@/data/rewards';
import { stageLabel } from '@/data/stages';
import { activity, CHESTS, chestsReady, questReady, QUESTS, type Board } from '@/engine/progress';
import { goTo, showGain } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { Tally } from '@/store/types';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { RewardLine } from '../ui/rewardView';
import { Sheet } from '../ui/Sheet';
import { Bar, Segmented } from '../ui/bits';

const close = () => useUi.setState({ sheet: null });

/** 활약도 막대와 그 위에 놓인 보물상자 다섯 개 */
function Activity({ board, tally }: { board: Board; tally: Tally }) {
  const points = Math.min(100, activity(board, tally));
  const claim = useGame((s) => s.claimChests);
  return (
    <div className="rounded-xl bg-soot-800 px-3 pt-2.5 pb-2">
      <p className="flex items-baseline justify-between text-[13px] font-bold">
        활약도 <span className="font-display text-lg leading-none text-gold">{points}<span className="text-[13px] text-bone-mute"> / 100</span></span>
      </p>
      <div className="mt-2 grid grid-cols-5 gap-1">
        {CHEST_POINTS.map((need, i) => {
          const taken = i < tally.chests;
          const ready = !taken && points >= need;
          return (
            <button
              key={need}
              type="button"
              disabled={!ready}
              onClick={() => showGain(claim(board), '활약도 보상')}
              aria-label={`활약도 ${need} 상자, ${taken ? '받음' : ready ? '받기' : '아직 부족'}`}
              className={`flex flex-col items-center gap-1 rounded-lg py-1.5 ${ready ? 'animate-retry bg-[#5a3208] text-gold' : taken ? 'text-bone-mute' : 'text-bone-dim'}`}
            >
              {taken ? <Check size={20} aria-hidden="true" /> : <Gift size={20} aria-hidden="true" />}
              <span className="text-xs leading-none font-bold">{need}</span>
            </button>
          );
        })}
      </div>
      <Bar value={points / 100} color="#f0b849" className="mt-1.5 h-2" label="활약도" />
      {tally.chests < CHEST_POINTS.length && (
        <p className="mt-2 flex items-center gap-2 text-[13px] text-bone-dim">
          다음 상자 <RewardLine reward={CHESTS[board][tally.chests] ?? {}} className="text-bone" />
        </p>
      )}
    </div>
  );
}

function QuestRow({ board, quest, tally }: { board: Board; quest: QuestDef; tally: Tally }) {
  const open = useGame((s) => !quest.need || s.unlocked.includes(quest.need));
  const claim = useGame((s) => s.claimQuests);
  const value = Math.min(quest.target, Math.floor(tally.counts[quest.counter] ?? 0));
  const claimed = tally.claimed.includes(quest.id);
  const ready = questReady(tally, quest);
  const need = quest.need ? FEATURE_MAP.get(quest.need)?.stage : undefined;
  return (
    <li className={`flex items-center gap-3 rounded-xl bg-soot-800 py-2.5 pr-2.5 pl-3 ${claimed ? 'opacity-50' : ''}`}>
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline justify-between gap-2 text-sm font-bold">
          <span className="truncate">{quest.name}</span>
          <span className="shrink-0 text-xs text-gold">+{quest.points}</span>
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <Bar value={value / quest.target} color={ready || claimed ? '#7fdcae' : '#ff7a35'} className="h-1.5 flex-1" label={quest.name} />
          <span className="text-xs text-bone-dim">{value.toLocaleString('en-US')}/{quest.target.toLocaleString('en-US')}</span>
        </div>
        <RewardLine reward={quest.reward} size={14} className="mt-1.5 text-[13px]" />
      </div>
      {claimed ? (
        <span className="flex w-[68px] shrink-0 items-center justify-center gap-1 text-[13px] font-bold text-patina"><Check size={15} aria-hidden="true" />완료</span>
      ) : !open ? (
        <span className="flex w-[68px] shrink-0 flex-col items-center gap-0.5 text-xs text-bone-mute"><Lock size={14} aria-hidden="true" />{stageLabel(need ?? 1)} 해금</span>
      ) : ready ? (
        <Button size="md" variant="primary" className="w-[68px] shrink-0 !px-0" sfx={null} onClick={() => showGain(claim(board, quest.id), quest.name)}>받기</Button>
      ) : (
        <Button size="md" className="w-[68px] shrink-0 !px-0" sfx={null} onClick={() => { close(); goTo(quest.go); }}>이동</Button>
      )}
    </li>
  );
}

const hoursToMidnight = () => {
  const now = new Date();
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1, Math.ceil((end.getTime() - now.getTime()) / 3600000));
};

export function QuestSheet() {
  const [board, setBoard] = useState<Board>('daily');
  const daily = useGame((s) => s.daily);
  const weekly = useGame((s) => s.weekly);
  const claim = useGame((s) => s.claimQuests);
  const tally = board === 'daily' ? daily : weekly;
  const waiting = (b: Board, t: Tally) => QUESTS[b].some((q) => questReady(t, q)) || chestsReady(b, t) > 0;
  const order = (q: QuestDef) => (questReady(tally, q) ? 0 : tally.claimed.includes(q.id) ? 2 : 1);
  const all = () => {
    const got = [claim('daily'), claim('weekly')].filter((r) => r !== null);
    showGain(got.length > 0 ? mergeRewards(got) : null, '퀘스트 일괄 수령');
  };
  return (
    <Sheet
      title="퀘스트"
      onClose={close}
      footer={<Button size="lg" variant="primary" className="w-full" sfx={null} disabled={!waiting('daily', daily) && !waiting('weekly', weekly)} onClick={all}>일괄 수령</Button>}
    >
      <Segmented
        label="퀘스트 종류"
        value={board}
        onChange={(v) => { play('tap'); setBoard(v); }}
        options={[
          { value: 'daily', label: '일일', badge: waiting('daily', daily) },
          { value: 'weekly', label: '주간', badge: waiting('weekly', weekly) },
        ]}
      />
      <p className="my-2 text-right text-xs text-bone-mute">{board === 'daily' ? `자정에 초기화 · ${hoursToMidnight()}시간 남음` : '월요일 자정에 초기화'}</p>
      <Activity board={board} tally={tally} />
      <ul className="mt-2 space-y-1.5">
        {[...QUESTS[board]].sort((a, b) => order(a) - order(b)).map((q) => <QuestRow key={q.id} board={board} quest={q} tally={tally} />)}
      </ul>
    </Sheet>
  );
}
