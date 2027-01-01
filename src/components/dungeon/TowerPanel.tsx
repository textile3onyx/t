import { Hourglass, Swords } from 'lucide-react';
import { useCallback, useSyncExternalStore } from 'react';
import { ELEMENT_EDGE, ELEMENTS, weaknessOf } from '@/data/elements';
import { floorPlan, floorReward, TOWER, type FloorPlan } from '@/data/tower';
import { TOWER_EDGE } from '@/engine/battle';
import { launchTower } from '@/engine/launch';
import { partyOf } from '@/engine/stats';
import { floorFoe, weakCount } from '@/engine/tower';
import { adviseTower } from '@/hooks/advise';
import { useBusy } from '@/hooks/useBusy';
import { paintYokai } from '@/render/props';
import { unitFrame } from '@/render/sprites';
import { loadedSheets, onSheet } from '@/render/spriteAssets';
import { useGame } from '@/store/gameStore';
import { ElementName } from '../hero/heroBits';
import { Button } from '../ui/Button';
import { PixelArt } from '../ui/PixelArt';
import { RewardLine } from '../ui/rewardView';
import { Num } from '../ui/bits';

const AHEAD = 4;
const times = (n: number) => `${Math.round(n * 100) / 100}배`;

/** 층지기의 그림. 요괴 시트가 늦게 도착하면 그때 다시 그린다. */
function Keeper({ floor }: { floor: number }) {
  const sheets = useSyncExternalStore(onSheet, loadedSheets);
  const foe = floorFoe(floor);
  const unit = foe.units[0];
  const paint = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    const now = floorFoe(floor).units[0];
    if (now) paintYokai(ctx, w, h, unitFrame(now, 'idle0'));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor, sheets]);
  const { color, deep } = ELEMENTS[foe.element];
  return (
    <span className="block h-[104px] w-[104px] shrink-0 overflow-hidden rounded-lg" style={{ background: `radial-gradient(circle at 50% 80%, ${color}55, transparent 68%), linear-gradient(180deg, #080c1a, ${deep})`, boxShadow: `inset 0 0 0 1px ${color}88` }}>
      {unit && <PixelArt paint={paint} className="size-full" />}
    </span>
  );
}

function AheadRow({ plan }: { plan: FloorPlan }) {
  return (
    <li className={`flex items-center gap-2.5 border-t border-soot-700 py-2.5 text-[13px] first:border-0 ${plan.lord ? 'text-[#ffdca8]' : ''}`}>
      <b className="w-11 shrink-0 font-display text-base">{plan.floor}층</b>
      <span className="min-w-0 flex-1 leading-snug">
        <span className="block font-semibold">{plan.lord && '탑주 · '}약점 <ElementName id={weaknessOf(plan.element)} /> · {plan.trait.name}</span>
        <RewardLine reward={floorReward(plan.floor)} size={14} className="mt-1 text-xs text-bone-dim" />
      </span>
    </li>
  );
}

/** 요괴 탑: 층마다 약점과 버릇이 다른 층지기를 하나씩 넘는다. */
export function TowerPanel() {
  const best = useGame((s) => s.tower.best);
  const cp = useGame((s) => partyOf(s, 'stage').cp);
  const allies = useGame((s) => Object.keys(s.heroes).length > 1);
  const busy = useBusy();
  const floor = best + 1;
  const foe = floorFoe(floor);
  const { plan } = foe;
  const ready = useGame((s) => weakCount(s, plan.element));
  const lord = Math.ceil((floor + AHEAD) / TOWER.lordEvery) * TOWER.lordEvery;
  const ahead = Array.from({ length: AHEAD }, (_, i) => floorPlan(floor + 1 + i));
  if (!ahead.some((p) => p.lord)) ahead.push(floorPlan(lord));

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[13px] text-bone-dim">
        <p>최고 <b className="text-bone">{best > 0 ? `${best}층` : '기록 없음'}</b> · 스테이지·보스덱 CP <b className="text-bone"><Num value={cp} /></b></p>
        <p className="shrink-0">도전 무제한</p>
      </div>
      <section aria-label={`${floor}층`} className="mt-2 oriental-card p-3">
        <div className="flex gap-3">
          <Keeper floor={floor} />
          <div className="min-w-0 flex-1">
            <p className="font-display text-2xl leading-none font-extrabold text-[#ffdca8]">{floor}층</p>
            <h3 className="mt-1.5 font-display text-[17px] leading-tight font-bold">{foe.name}</h3>
            <p className="mt-2 text-sm font-semibold">약점 <ElementName id={foe.weak} /> <span className="text-bone-dim">· 피해 {times(ELEMENT_EDGE.strong * TOWER_EDGE.weak)}</span></p>
            <p className="mt-1 text-[13px] text-bone-dim">다른 속성은 {times(TOWER_EDGE.other)} 이하</p>
            <p className={`mt-1 text-[13px] font-semibold ${ready > 0 ? 'text-patina' : 'text-blood'}`}>{ready > 0 ? `내 덱에 ${ELEMENTS[foe.weak].name} ${ready}명` : `내 덱에 ${ELEMENTS[foe.weak].name} 없음`}</p>
          </div>
        </div>
        <p className="mt-2 text-[13px] leading-snug text-bone-dim"><b className="text-[#e8c99a]">{plan.trait.name}</b> · {plan.trait.desc} {plan.trait.tip} 제한 시간 {plan.time}초.</p>
        <div className="mt-2 flex items-center gap-2 rounded-lg bg-soot-950/70 px-3 py-1.5 text-[13px]">
          <span className="shrink-0 text-bone-dim">첫 돌파</span>
          <RewardLine reward={floorReward(floor)} size={17} />
        </div>
        {/* 낮은 화면에서도 도전 버튼이 늘 보이게 카드 아래쪽에 붙어 다닌다. */}
        <div className="sticky -bottom-4 -mx-3 -mb-3 flex gap-2 rounded-b-[10px] bg-linear-to-t from-[#0e1428] from-70% to-transparent px-3 pt-3.5 pb-3">
          <Button className="flex-1" sfx={null} disabled={!allies || busy} onClick={adviseTower}>추천 편성</Button>
          <Button variant="primary" className="flex-[1.3]" disabled={busy} onClick={() => launchTower()}>
            {busy ? <Hourglass size={16} aria-hidden="true" /> : <Swords size={16} aria-hidden="true" />}{busy ? '전투 중' : `${floor}층 도전`}
          </Button>
        </div>
      </section>
      <h3 className="mt-4 font-display text-base font-bold">앞으로 만날 층</h3>
      <ul className="mt-1.5 oriental-card px-3.5">
        {ahead.map((p) => <AheadRow key={p.floor} plan={p} />)}
      </ul>
    </div>
  );
}
