import { Backpack, BookMarked, ChevronRight, Coins, DoorOpen, Footprints, Heart, Skull, Swords } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ADV_RARITY, ADV_SKILL_MAP } from '@/data/advSkills';
import { ENCOUNTER_MAP } from '@/data/encounters';
import { RELIC_MAP } from '@/data/relics';
import { useBusy } from '@/hooks/useBusy';
import { adventurePower, BOSS_DAYS, expNeed, LAST_DAY, runRewards, type AdventureRun, type AdvLog, type AdvRewards, type AdvTone } from '@/engine/adventure';
import { launchAdventure } from '@/engine/launch';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { stageLabel } from '@/data/stages';
import { BuildSheet } from '../adventure/BuildSheet';
import { SkillPicker } from '../adventure/SkillPicker';
import { RelicBadge, RelicVault } from '../relic/RelicSheet';
import { Button } from '../ui/Button';
import { GameIcon, type CurrencyIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Bar, Num } from '../ui/bits';
import { ADV_SKILL_ICON, EVENT_ICON } from '../ui/iconMaps';

interface Claimed {
  rewards: AdvRewards;
  relics: string[];
  unlocked: boolean;
}

export function AdventureTab() {
  const run = useGame((s) => s.adventure.run);
  const [claimed, setClaimed] = useState<Claimed | null>(null);
  const claim = () => {
    const result = useGame.getState().claimAdventure();
    if (!result || !hasReward(result.rewards)) return;
    play('win');
    setClaimed(result);
  };
  return (
    <>
      {run ? <RunView run={run} onClaim={claim} /> : <Intro />}
      {claimed && <ClaimSheet claimed={claimed} onClose={() => setClaimed(null)} />}
    </>
  );
}

// ── 출발 전 ─────────────────────────────────────────────────

function Intro() {
  const { chapter, bestDay } = useGame((s) => s.adventure);
  const memory = useGame((s) => s.memory);
  const start = useGame((s) => s.startAdventure);
  const [picked, setPicked] = useState(chapter);
  const [vault, setVault] = useState(false);
  const shown = Math.min(picked, chapter);
  const best = shown < chapter ? LAST_DAY : bestDay;
  return (
    <div className="flex h-full flex-col">
      <div className="scroll-y min-h-0 flex-1 px-3 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold">예순 날의 원정</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-bone-dim">하루씩 나아가며 사건을 겪고 기술을 쌓습니다. 기술은 이번 원정에만 남고, 유물과 기억은 계속 남습니다.</p>
          </div>
          <Button size="sm" className="shrink-0" onClick={() => setVault(true)}>
            <GameIcon name="memory" size={15} />
            유물 {memory > 0 && <span className="text-patina"><Num value={memory} /></span>}
          </Button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl bg-soot-850 p-1">
          <Button size="sm" variant="quiet" disabled={shown <= 1} onClick={() => setPicked(shown - 1)}>이전 장</Button>
          <p className="text-center">
            <span className="font-display text-base font-bold">제{shown}장</span>
            <span className="block text-xs text-bone-mute">
              난이도 스테이지 {stageLabel(Math.max(1, Math.round(adventurePower(shown, 1))))}~{stageLabel(Math.round(adventurePower(shown, LAST_DAY)))}
            </span>
          </p>
          <Button size="sm" variant="quiet" disabled={shown >= chapter} onClick={() => setPicked(shown + 1)}>다음 장</Button>
        </div>

        <div className="mt-4 px-2">
          <p className="mb-2 text-[13px] text-bone-dim">{best > 0 ? `최고 기록 ${best}일` : '아직 기록이 없습니다'}</p>
          <DayTrack day={best} />
        </div>
        <dl className="mt-4 divide-y divide-soot-700 text-[13px]">
          <div className="flex items-center gap-3 py-2.5">
            <dt className="w-[92px] shrink-0 font-bold text-ember">문지기 처치<span className="block text-xs font-semibold text-bone-mute">{BOSS_DAYS.join(' · ')}일</span></dt>
            <dd className="text-bone-dim">어처구니 또는 고대의 유물 1개, 단조 상자 12개, 소환권 2장, 레드 다이아 120개</dd>
          </div>
          <div className="flex items-center gap-3 py-2.5">
            <dt className="w-[92px] shrink-0 font-bold text-patina">하루마다</dt>
            <dd className="text-bone-dim">고대의 기억 {(0.6 + 0.2 * shown).toFixed(1)}개. 유물을 강화하는 데 씁니다.</dd>
          </div>
        </dl>
      </div>
      <div className="shrink-0 px-3 pt-2 pb-3">
        <Button variant="primary" size="lg" className="min-h-14 w-full !text-lg" onClick={() => start(shown)}>
          <Footprints size={20} aria-hidden="true" />
          원정 출발
        </Button>
      </div>
      {vault && <RelicVault onClose={() => setVault(false)} />}
    </div>
  );
}

function DayTrack({ day }: { day: number }) {
  return (
    <div className="relative h-5" role="progressbar" aria-label="원정 일차" aria-valuenow={day} aria-valuemin={0} aria-valuemax={LAST_DAY}>
      <div className="absolute inset-x-0 top-[7px] h-1.5 overflow-hidden rounded-full bg-soot-950">
        <div className="h-full rounded-full bg-ember transition-[width] duration-300" style={{ width: `${(day / LAST_DAY) * 100}%` }} />
      </div>
      {BOSS_DAYS.map((d) => (
        <span
          key={d}
          className={`absolute top-0 grid size-5 -translate-x-1/2 place-items-center rounded-full ${day >= d ? 'bg-ember-deep text-white' : 'bg-soot-700 text-bone-dim'}`}
          style={{ left: `${(d / LAST_DAY) * 100}%` }}
        >
          <Skull size={12} aria-hidden="true" />
        </span>
      ))}
    </div>
  );
}

// ── 진행 중 ─────────────────────────────────────────────────

const TONE: Record<AdvTone, string> = {
  plain: 'text-bone-dim', good: 'text-patina', bad: 'text-blood', battle: 'text-[#ffb08a]', gold: 'text-gold', boss: 'text-ember',
};

function LogRow({ entry, fresh, newDay }: { entry: AdvLog; fresh: boolean; newDay: boolean }) {
  const Icon = EVENT_ICON[entry.icon];
  return (
    <li className={fresh ? 'animate-log' : undefined}>
      {newDay && (
        <p className="mt-3 mb-1 flex items-center gap-2 text-xs font-bold text-bone-mute">
          Day {entry.day}
          <span className="h-px flex-1 bg-soot-700" />
        </p>
      )}
      <div className="flex gap-2.5 py-1">
        <span className={`mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-soot-800 ${TONE[entry.tone]}`}>
          <Icon size={16} aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-sm leading-relaxed">
          <b className={`mr-1.5 ${TONE[entry.tone]}`}>{entry.title}</b>
          <span className="text-bone-dim">{entry.text}</span>
        </p>
      </div>
    </li>
  );
}

function RunView({ run, onClaim }: { run: AdventureRun; onClaim: () => void }) {
  const busy = useBusy();
  const log = useRef<HTMLDivElement>(null);
  const [seen] = useState(run.seq);
  const [build, setBuild] = useState(false);
  const [leave, setLeave] = useState(false);
  const pending = run.pending;
  const fighting = pending?.type === 'battle';

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight, behavior: 'smooth' });
  }, [run.seq, pending]);

  // 사건 문구를 읽을 시간을 두고 전투를 연다. 저장본을 불러온 직후에도 같은 경로로 이어진다.
  useEffect(() => {
    if (!fighting || busy) return;
    const timer = setTimeout(() => {
      const now = useGame.getState().adventure.run;
      if (now) launchAdventure(now);
    }, 900);
    return () => clearTimeout(timer);
  }, [fighting, busy]);

  const skills = Object.entries(run.skills);
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-2.5">
        <div className="flex items-center gap-3">
          <p className="font-display text-xl leading-none font-extrabold">Day {run.day}<span className="ml-1 text-sm font-semibold text-bone-mute">/ {LAST_DAY}</span></p>
          <div className="flex-1 pr-2"><DayTrack day={run.day} /></div>
          <button type="button" aria-label="원정 마치기" onClick={() => { play('tap'); setLeave(true); }} disabled={busy || run.status !== 'active'} className="grid size-9 place-items-center rounded-full text-bone-dim hover:bg-soot-800 disabled:opacity-40">
            <DoorOpen size={18} />
          </button>
        </div>
        <div className="mt-1.5 grid grid-cols-[1fr_1fr_auto] items-center gap-3 text-xs font-bold">
          <span className="flex items-center gap-1.5">
            <Heart size={14} className="fill-[#e0564b] text-[#e0564b]" aria-label="체력" />
            <Bar value={run.hp} color={run.hp < 0.3 ? '#ff7d74' : '#6fcf8a'} className="h-2.5 flex-1" label="파티 체력" />
            <span className="w-9 text-right">{Math.round(run.hp * 100)}%</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="text-[#8fd0f2]">Lv.{run.level}</span>
            <Bar value={run.exp / expNeed(run.level)} color="#6fc0ec" className="h-2.5 flex-1" label="모험 경험치" />
          </span>
          <span className="flex items-center gap-1 text-gold"><Coins size={14} aria-label="주화" />{run.coins}</span>
        </div>
        <button type="button" onClick={() => { play('tap'); setBuild(true); }} className="no-bar mt-1.5 flex h-9 w-full items-center gap-1 overflow-x-auto rounded-lg bg-soot-850 px-2 hover:bg-soot-800">
          <Backpack size={15} className="mr-1 shrink-0 text-bone-mute" aria-label="기술 목록" />
          {skills.length === 0 && <span className="text-xs text-bone-mute">배운 기술이 여기에 쌓입니다</span>}
          {skills.map(([id, stacks]) => {
            const def = ADV_SKILL_MAP.get(id);
            if (!def) return null;
            const Icon = ADV_SKILL_ICON[def.icon];
            return (
              <span key={id} className="relative grid size-7 shrink-0 place-items-center rounded-md" style={{ background: ADV_RARITY[def.rarity].deep, color: ADV_RARITY[def.rarity].color }}>
                <Icon size={16} aria-label={def.name} />
                {stacks > 1 && <span className="absolute -right-0.5 -bottom-0.5 rounded bg-soot-950 px-0.5 text-[11px] leading-none font-extrabold text-bone">{stacks}</span>}
              </span>
            );
          })}
          <ChevronRight size={15} className="ml-auto shrink-0 text-bone-mute" aria-hidden="true" />
        </button>
      </div>

      <div ref={log} className="scroll-y min-h-0 flex-1 px-3 pb-2" role="log" aria-label="원정 기록" tabIndex={0}>
        <ol>
          {run.log.map((entry, i) => <LogRow key={entry.id} entry={entry} fresh={entry.id > seen} newDay={i === 0 || run.log[i - 1]?.day !== entry.day} />)}
        </ol>
      </div>

      <div className="shrink-0 bg-soot-850 px-3 pt-2.5 pb-3">
        {run.status !== 'active' ? (
          <EndPanel run={run} onClaim={onClaim} />
        ) : pending?.type === 'choice' ? (
          <Choices run={run} encounter={pending.encounter} />
        ) : (
          <Button
            variant="primary"
            size="lg"
            className="min-h-14 w-full !text-lg"
            disabled={pending !== null || busy}
            onClick={() => useGame.getState().adventureNext()}
          >
            {fighting || busy ? <><Swords size={20} aria-hidden="true" />전투 중</> : <><Footprints size={20} aria-hidden="true" />다음 날 진행</>}
          </Button>
        )}
      </div>

      {pending?.type === 'skill' && <SkillPicker key={run.seq} run={run} reason={pending.reason} options={pending.options} />}
      {build && <BuildSheet run={run} onClose={() => setBuild(false)} />}
      {leave && (
        <Sheet
          title="여기서 돌아갈까요?"
          onClose={() => setLeave(false)}
          footer={
            <div className="flex gap-2">
              <Button size="lg" className="flex-1" onClick={() => setLeave(false)}>계속 나아가기</Button>
              <Button size="lg" variant="danger" className="flex-1" disabled={busy} onClick={() => { setLeave(false); onClaim(); }}>보상 받고 귀환</Button>
            </div>
          }
        >
          <p className="text-sm text-bone-dim">{run.day}일까지의 보상을 받습니다. 배운 기술은 사라집니다.</p>
          <RewardGrid rewards={runRewards(run)} />
        </Sheet>
      )}
    </div>
  );
}

function Choices({ run, encounter }: { run: AdventureRun; encounter: string }) {
  const enc = ENCOUNTER_MAP.get(encounter);
  const choose = useGame((s) => s.adventureChoose);
  return (
    <div className="space-y-1.5" role="group" aria-label={`${enc?.name ?? '사건'} 선택지`}>
      {enc?.choices?.map((c, i) => {
        const lack = (c.cost ?? 0) > run.coins;
        return (
          <button
            key={c.label}
            type="button"
            disabled={lack}
            onClick={() => { play(c.tone === 'risk' ? 'hit' : 'tap'); choose(i); }}
            className={`flex min-h-12 w-full items-center gap-3 rounded-[10px] px-3.5 py-1.5 text-left transition-colors duration-150 disabled:bg-soot-900 disabled:text-bone-mute ${c.tone === 'risk' ? 'bg-[#5c1a1e] hover:bg-[#722329]' : 'bg-soot-700 hover:bg-soot-600'}`}
          >
            <span className="shrink-0 text-sm font-bold">{c.label}</span>
            <span className={`min-w-0 flex-1 text-right text-[13px] leading-snug ${c.tone === 'risk' && !lack ? 'text-[#ffc9c2]' : 'text-bone-dim'}`}>{lack ? '주화 부족' : c.detail}</span>
            {c.cost ? <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold text-gold"><Coins size={14} aria-label="주화" />{c.cost}</span> : null}
          </button>
        );
      })}
    </div>
  );
}

function RewardGrid({ rewards }: { rewards: AdvRewards }) {
  const items: { icon: CurrencyIcon; label: string; value: number }[] = [
    { icon: 'gold', label: '골드', value: rewards.gold },
    { icon: 'box', label: '단조 상자', value: rewards.box },
    { icon: 'ticket', label: '소환권', value: rewards.ticket },
    { icon: 'dia', label: '레드 다이아', value: rewards.dia },
    { icon: 'memory', label: '고대의 기억', value: rewards.memory },
  ];
  const got = items.filter((i) => i.value > 0);
  if (got.length === 0 && rewards.relics === 0) return <p className="mt-3 text-sm text-bone-mute">아직 받을 보상이 없습니다.</p>;
  return (
    <ul className="mt-3 grid grid-cols-3 gap-1.5">
      {got.map((i) => (
        <li key={i.icon} className="flex flex-col items-center gap-0.5 rounded-xl bg-soot-800 px-1 py-2">
          <GameIcon name={i.icon} size={26} />
          <span className="text-sm font-bold"><Num value={i.value} /></span>
          <span className="text-xs text-bone-mute">{i.label}</span>
        </li>
      ))}
      {rewards.relics > 0 && (
        <li className="flex flex-col items-center gap-0.5 rounded-xl bg-soot-800 px-1 py-2">
          <BookMarked size={26} className="text-ember" aria-hidden="true" />
          <span className="text-sm font-bold">{rewards.relics}개</span>
          <span className="text-xs text-bone-mute">유물</span>
        </li>
      )}
    </ul>
  );
}

function hasReward(r: AdvRewards): boolean {
  return r.gold + r.box + r.ticket + r.dia + r.memory + r.relics > 0;
}

function EndPanel({ run, onClaim }: { run: AdventureRun; onClaim: () => void }) {
  const rewards = runRewards(run);
  return (
    <div>
      <p className="font-display text-lg font-bold" style={{ color: run.status === 'win' ? '#f3c55f' : '#ff7d74' }}>
        {run.status === 'win' ? '예순 날을 모두 넘었습니다' : `${run.day}일째에서 원정이 멈췄습니다`}
      </p>
      <RewardGrid rewards={rewards} />
      <Button variant="primary" size="lg" className="mt-3 w-full" sfx={null} onClick={onClaim}>{hasReward(rewards) ? '보상 받기' : '돌아가기'}</Button>
    </div>
  );
}

function ClaimSheet({ claimed, onClose }: { claimed: Claimed; onClose: () => void }) {
  const counts = new Map<string, number>();
  for (const id of claimed.relics) counts.set(id, (counts.get(id) ?? 0) + 1);
  const levels = useGame((s) => s.relics);
  return (
    <Sheet title="원정 보상" onClose={onClose} footer={<Button variant="primary" size="lg" className="w-full" onClick={onClose}>확인</Button>}>
      {claimed.unlocked && <p className="rounded-lg bg-[#1f4a3b] px-3 py-2 text-sm font-semibold text-[#d3f7e4]">다음 장이 열렸습니다.</p>}
      <RewardGrid rewards={{ ...claimed.rewards, relics: 0 }} />
      {counts.size > 0 && (
        <ul className="mt-3 space-y-1.5">
          {[...counts].map(([id, n]) => {
            const relic = RELIC_MAP.get(id);
            if (!relic) return null;
            return (
              <li key={id} className="flex animate-pop items-center gap-3 rounded-xl bg-soot-800 px-3 py-2">
                <RelicBadge relic={relic} />
                <div>
                  <p className="text-sm font-bold" style={{ color: relic.color }}>{relic.name}{n > 1 ? ` ×${n}` : ''}</p>
                  <p className="text-[13px] text-bone-dim">{relic.desc} · 현재 Lv.{levels[id] ?? 0}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {counts.size > 0 && <p className="mt-3 text-[13px] text-bone-mute">편성 탭의 유물에서 덱마다 장착할 수 있습니다.</p>}
    </Sheet>
  );
}
