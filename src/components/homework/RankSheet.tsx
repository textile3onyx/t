import { Check, Lock, Swords, X } from 'lucide-react';
import { RANKS, rankOf, TRIAL } from '@/data/ranks';
import { LEADER_ID } from '@/data/heroes';
import { stageLabel } from '@/data/stages';
import { trialReady } from '@/engine/progress';
import { launchTrial } from '@/engine/launch';
import { useBusy } from '@/hooks/useBusy';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { HeroArt } from '../ui/HeroPortrait';
import { Sheet } from '../ui/Sheet';

const close = () => useUi.setState({ sheet: null });

function Need({ ok, label, value }: { ok: boolean; label: string; value: string }) {
  return (
    <li className="flex items-center justify-between py-1.5 text-sm">
      <span className="flex items-center gap-2">
        {ok ? <Check size={16} className="text-patina" aria-label="충족" /> : <X size={16} className="text-blood" aria-label="부족" />}
        {label}
      </span>
      <span className={`font-bold ${ok ? 'text-patina' : 'text-bone-dim'}`}>{value}</span>
    </li>
  );
}

/** 주인공 계급과 1:1 승급 시험 */
export function RankSheet() {
  const rank = useGame((s) => s.rank);
  const name = useGame((s) => s.profile.name);
  const level = useGame((s) => s.userLevel);
  const cleared = useGame((s) => s.stage - 1);
  const ready = useGame(trialReady);
  const busy = useBusy();
  const now = rankOf(rank);
  const next = RANKS[rank + 1];
  const aura = now.aura ?? '#6b5a66';
  return (
    <Sheet
      title="주인공 승급전"
      onClose={close}
      footer={
        <Button size="lg" variant="primary" className="w-full" disabled={!ready || busy} onClick={() => { if (launchTrial()) close(); }}>
          <Swords size={18} aria-hidden="true" />
          {!next ? '최고 계급입니다' : ready ? `${next.name} 승급 시험 도전` : '조건을 먼저 채우세요'}
        </Button>
      }
    >
      <div className="flex items-center gap-3 rounded-xl p-3" style={{ background: `radial-gradient(circle at 20% 60%, ${aura}55, transparent 60%), #1a141b` }}>
        <span className="relative size-28 shrink-0">
          <span className="absolute inset-x-1 bottom-1 h-6 rounded-[50%]" style={{ boxShadow: `0 0 0 2px ${aura}, 0 0 22px ${aura}` }} aria-hidden="true" />
          <HeroArt id={LEADER_ID} full className="absolute inset-0 size-full" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] text-bone-dim">현재 계급</p>
          <p className="font-display text-2xl font-extrabold" style={{ color: now.aura ?? undefined }}>{now.name}</p>
          <p className="mt-1 text-sm">공격·생명·방어 <b>×{now.mult}</b></p>
          {next && <p className="text-sm text-patina">승급하면 <b>×{next.mult}</b></p>}
        </div>
      </div>

      {next?.trial && (
        <section className="mt-2 rounded-xl bg-soot-800 px-3 py-2.5">
          <h3 className="flex items-baseline justify-between text-sm font-bold">시험 상대 <span style={{ color: next.trial.accent }}>{next.trial.name}</span></h3>
          <p className="mt-0.5 text-[13px] text-bone-dim">{name} 혼자서 {TRIAL.time}초 안에 이겨야 합니다. 1번 슬롯의 장비를 그대로 씁니다.</p>
          <ul className="mt-1 divide-y divide-soot-700">
            <Need ok={level >= next.level} label={`유저 레벨 ${next.level}`} value={`Lv.${level}`} />
            <Need ok={cleared >= next.stage} label={`스테이지 ${stageLabel(next.stage)} 클리어`} value={cleared < 1 ? '-' : stageLabel(cleared)} />
          </ul>
        </section>
      )}

      <ol className="mt-3 space-y-1">
        {RANKS.map((r, i) => (
          <li key={r.name} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${i === rank ? 'bg-soot-700' : ''}`}>
            <span className="size-3 shrink-0 rounded-full" style={{ background: r.aura ?? '#6b5a66', boxShadow: i <= rank && r.aura ? `0 0 10px ${r.aura}` : undefined, opacity: i <= rank ? 1 : 0.4 }} aria-hidden="true" />
            <span className={`flex-1 font-bold ${i > rank ? 'text-bone-mute' : ''}`}>{r.name}</span>
            <span className="text-xs text-bone-mute">{i === 0 ? '' : `Lv.${r.level} · ${stageLabel(r.stage)}`}</span>
            <span className="w-10 text-right font-bold text-bone-dim">×{r.mult}</span>
            {i > rank ? <Lock size={13} className="text-bone-mute" aria-label="잠김" /> : <Check size={14} className="text-patina" aria-label="달성" />}
          </li>
        ))}
      </ol>
    </Sheet>
  );
}
