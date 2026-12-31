import { Check, Lock } from 'lucide-react';
import { useState } from 'react';
import { FEATURE_MAP } from '@/data/features';
import { GROWTH, GROWTH_IDS, growthBonus, growthValue, nextStep, type GrowthId } from '@/data/growth';
import { MOD_LABEL } from '@/data/mods';
import { stageLabel } from '@/data/stages';
import { isTacticUnlocked, TACTIC_MAP, TACTICS, type TacticDef, type TacticTree } from '@/data/tactics';
import { isOpen, tacticAlert } from '@/engine/progress';
import { ensureOpen } from '@/hooks/navigate';
import { formatPercent } from '@/lib/format';
import { play } from '@/core/sound';
import { useUi } from '@/store/uiStore';
import { growthPlan, tacticPlan, useGame, type Multiplier } from '@/store/gameStore';
import { RepeatButton } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Bar, Num, Segmented, useFormat } from '../ui/bits';

const MULTI: { value: Multiplier; label: string }[] = [
  { value: 1, label: 'x1' },
  { value: 10, label: 'x10' },
  { value: 100, label: 'x100' },
  { value: 'max', label: 'MAX' },
];

export function GrowthTab() {
  const open = useGame((s) => s.unlocked.includes('tactic'));
  const alert = useGame((s) => isOpen(s, 'tactic') && tacticAlert(s));
  const wanted = useUi((s) => s.growthView);
  const view = open ? wanted : 'gold';
  const [multi, setMulti] = useState<Multiplier>(1);
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 space-y-2 px-3 pt-2.5">
        <Segmented
          label="성장 종류"
          value={view}
          onChange={(v) => {
            if (v === 'tactic' && !ensureOpen('tactic')) return;
            play('tap');
            useUi.setState({ growthView: v });
          }}
          options={[
            { value: 'gold', label: '골드 단련' },
            { value: 'tactic', label: open ? '병법 연구' : <span className="inline-flex items-center gap-1"><Lock size={12} aria-hidden="true" />병법 연구 {stageLabel(FEATURE_MAP.get('tactic')?.stage ?? 1)}</span>, badge: alert && view !== 'tactic' },
          ]}
        />
        <Segmented label="한 번에 올릴 레벨" value={multi} onChange={(v) => { play('tap'); setMulti(v); }} options={MULTI} />
      </div>
      <div className="scroll-y min-h-0 flex-1 px-3 pt-2 pb-4">{view === 'gold' ? <GoldList multi={multi} /> : <Tactics multi={multi} />}</div>
    </div>
  );
}

function GoldList({ multi }: { multi: Multiplier }) {
  return (
    <ul className="space-y-1.5">
      {GROWTH_IDS.map((id) => <GoldRow key={id} id={id} multi={multi} />)}
    </ul>
  );
}

function GoldRow({ id, multi }: { id: GrowthId; multi: Multiplier }) {
  const def = GROWTH[id];
  const level = useGame((s) => s.growth[id]);
  const gold = useGame((s) => s.gold);
  const buy = useGame((s) => s.buyGrowth);
  const f = useFormat();
  const plan = growthPlan(gold, id, level, multi);
  const stepped = id === 'atk' || id === 'hp' || id === 'def';
  const step = stepped ? nextStep(level) : undefined;
  const bonus = stepped ? growthBonus(level) : 0;
  const maxed = level >= def.cap;
  const now = growthValue(id, level);
  const gain = growthValue(id, level + plan.count) - now;
  // 작은 수치도 변화가 보이도록 1,000 미만은 소수 첫째 자리까지 쓴다.
  const show = (n: number) => (def.percent ? formatPercent(n) : n < 1000 ? n.toFixed(1) : f(n));
  return (
    <li className="flex items-center gap-3 rounded-xl bg-soot-850 py-2.5 pr-2.5 pl-3.5">
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="text-[15px] font-bold">{def.name}</span>
          <span className="text-xs text-bone-mute">Lv.{level.toLocaleString('en-US')}{def.cap < 9999 ? ` / ${def.cap}` : ''}</span>
        </p>
        <p className="mt-0.5 truncate text-[13px]">
          <span className="text-bone-dim">+{show(now)}</span>
          {!maxed && <span className="ml-2 font-bold text-patina">▲ {show(gain)}</span>}
        </p>
        {stepped && (
          <p className="mt-1 flex flex-wrap gap-x-2 text-xs">
            {bonus > 0 && <span className="font-bold text-gold">구간 보너스 +{Math.round(bonus * 100)}%</span>}
            {step && <span className="text-bone-mute">Lv.{step.level}에 <b className="text-gold">+{Math.round(step.bonus * 100)}%</b></span>}
          </p>
        )}
      </div>
      <RepeatButton
        variant="primary"
        size="md"
        data-tour={`growth-${id}`}
        className="min-h-12 w-[122px] shrink-0 flex-col !gap-0.5"
        disabled={maxed || plan.cost > gold}
        onPress={() => {
          const ok = buy(id, multi);
          play(ok ? 'level' : 'error');
          return ok;
        }}
      >
        {maxed ? (
          '최대 레벨'
        ) : (
          <>
            <span>+{plan.count.toLocaleString('en-US')} 레벨</span>
            <span className="flex items-center gap-1 text-xs font-semibold"><GameIcon name="gold" size={13} /><Num value={plan.cost} /></span>
          </>
        )}
      </RepeatButton>
    </li>
  );
}

const TREE_STYLE: Record<TacticTree, { name: string; color: string; deep: string }> = {
  attack: { name: '공격 병법', color: '#ff8f5a', deep: '#4a1f10' },
  defense: { name: '방어 병법', color: '#7ac3d6', deep: '#12353f' },
};

/** 트리 좌표(%): 단마다 1개 또는 2개 */
const NODE_X: Record<string, number> = { a1: 50, a2: 25, a3: 75, a4: 25, a5: 75, a6: 25, d1: 50, d2: 25, d3: 75, d4: 25, d5: 75, d6: 25 };
const TIER_H = 74;

function Tactics({ multi }: { multi: Multiplier }) {
  const [tree, setTree] = useState<TacticTree>('attack');
  const [picked, setPicked] = useState<Record<TacticTree, string>>({ attack: 'a1', defense: 'd1' });
  const levels = useGame((s) => s.tactics);
  const scroll = useGame((s) => s.scroll);
  const style = TREE_STYLE[tree];
  const list = TACTICS.filter((t) => t.tree === tree);
  const current = TACTIC_MAP.get(picked[tree]) ?? list[0];

  return (
    <div>
      <div className="flex items-center gap-2">
        <Segmented
          className="flex-1"
          label="병법 갈래"
          value={tree}
          onChange={(v) => { play('tap'); setTree(v); }}
          options={(['attack', 'defense'] as const).map((id) => ({ value: id, label: <span style={{ color: tree === id ? TREE_STYLE[id].color : undefined }}>{TREE_STYLE[id].name}</span> }))}
        />
        <p className="flex items-center gap-1.5 text-sm font-bold"><GameIcon name="scroll" size={18} /><span className="sr-only">병법서</span><Num value={scroll} /></p>
      </div>
      {current && <TacticPanel def={current} multi={multi} color={style.color} />}
      <div className="relative mt-2" style={{ height: TIER_H * 4 }}>
        <svg className="absolute inset-0 size-full" aria-hidden="true" preserveAspectRatio="none" viewBox={`0 0 100 ${TIER_H * 4}`}>
          {list.map((t) => {
            if (!t.need) return null;
            const from = TACTIC_MAP.get(t.need.id);
            if (!from) return null;
            const y1 = from.tier * TIER_H + TIER_H / 2;
            const y2 = t.tier * TIER_H + TIER_H / 2;
            const x1 = NODE_X[from.id] ?? 50;
            const x2 = NODE_X[t.id] ?? 50;
            return (
              <path
                key={t.id}
                d={`M${x1} ${y1}V${(y1 + y2) / 2}H${x2}V${y2}`}
                fill="none"
                stroke={isTacticUnlocked(t, levels) ? style.color : '#4d3f4e'}
                strokeWidth="2"
                vectorEffect="non-scaling-stroke"
              />
            );
          })}
        </svg>
        {list.map((t) => {
          const level = levels[t.id] ?? 0;
          const open = isTacticUnlocked(t, levels);
          const on = current?.id === t.id;
          return (
            <button
              key={t.id}
              type="button"
              aria-pressed={on}
              onClick={() => { play('tap'); setPicked({ ...picked, [tree]: t.id }); }}
              className="absolute flex h-[58px] w-[44%] -translate-x-1/2 flex-col justify-center rounded-xl px-3 text-left"
              style={{
                top: t.tier * TIER_H + (TIER_H - 58) / 2,
                left: `${NODE_X[t.id] ?? 50}%`,
                background: open ? `linear-gradient(120deg, ${style.deep}, #211a22 80%)` : '#1b151d',
                boxShadow: `inset 0 0 0 ${on ? 2 : 1}px ${on ? '#ffd9b0' : open ? `${style.color}88` : '#3b303c'}`,
              }}
            >
              <span className={`flex items-center gap-1 text-[13px] font-bold ${open ? '' : 'text-bone-mute'}`}>
                {!open && <Lock size={12} aria-label="잠김" />}
                {level >= t.max && <Check size={13} aria-label="완료" />}
                <span className="truncate">{t.name}</span>
              </span>
              <span className="truncate text-xs text-bone-dim">
                {open ? `Lv.${level} · ${MOD_LABEL[t.key]}` : `${TACTIC_MAP.get(t.need?.id ?? '')?.name ?? ''} ${t.need?.level ?? 0} 필요`}
              </span>
            </button>
          );
        })}
      </div>
      <p className="mt-1 text-[13px] text-bone-mute">병법 효과는 스테이지, 던전, 결투장, 토벌전 전투에 모두 더해집니다.</p>
    </div>
  );
}

function TacticPanel({ def, multi, color }: { def: TacticDef; multi: Multiplier; color: string }) {
  const level = useGame((s) => s.tactics[def.id] ?? 0);
  const open = useGame((s) => isTacticUnlocked(def, s.tactics));
  const scroll = useGame((s) => s.scroll);
  const buy = useGame((s) => s.buyTactic);
  const plan = tacticPlan(scroll, def.id, level, multi);
  const maxed = level >= def.max;
  return (
    <div className="mt-2 flex items-center gap-3 rounded-xl bg-soot-850 py-2.5 pr-2.5 pl-3.5">
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="font-display text-base font-bold" style={{ color }}>{def.name}</span>
          <span className="text-xs text-bone-mute">Lv.{level} / {def.max}</span>
        </p>
        <p className="mt-0.5 text-[13px]">
          <span className="text-bone-dim">{MOD_LABEL[def.key]} +{formatPercent(level * def.per)}</span>
          {!maxed && <span className="ml-2 font-bold whitespace-nowrap text-patina">▲ {formatPercent(plan.count * def.per)}</span>}
        </p>
        <Bar value={level / def.max} color={color} className="mt-1.5 h-1.5" label="연구 진행" />
      </div>
      <RepeatButton
        variant="primary"
        className="min-h-12 w-[112px] shrink-0 flex-col !gap-0.5"
        disabled={!open || maxed || plan.cost > scroll}
        onPress={() => {
          const ok = buy(def.id, multi);
          play(ok ? 'level' : 'error');
          return ok;
        }}
      >
        {maxed ? '연구 완료' : !open ? '잠김' : (
          <>
            <span>연구 +{plan.count}</span>
            <span className="flex items-center gap-1 text-xs font-semibold"><GameIcon name="scroll" size={13} /><Num value={plan.cost} /></span>
          </>
        )}
      </RepeatButton>
    </div>
  );
}
