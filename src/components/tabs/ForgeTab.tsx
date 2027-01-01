import { Archive, ChevronsUp, CircleHelp, Settings2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ANVIL_MAX, anvilRow, batchOf, gradeOf, GRADES, hasteDia, PART_IDS, PARTS, STASH_MAX, type PartId } from '@/data/equipment';
import { openSlots } from '@/data/features';
import type { ForgeRun } from '@/engine/forge';
import { anvilState } from '@/engine/progress';
import { useForgeFx } from '@/hooks/useAutoForge';
import { lockedToast } from '@/hooks/navigate';
import { useHeroName } from '@/hooks/useHeroName';
import { useNow } from '@/hooks/useNow';
import { play } from '@/core/sound';
import { countdown } from '@/lib/time';
import { anvilSeconds, useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { AnvilSheet } from '../forge/AnvilSheet';
import { AutoForgeSheet } from '../forge/AutoForgeSheet';
import { BatchPicker } from '../forge/BatchPicker';
import { CompareSheet } from '../forge/CompareSheet';
import { EnhanceSheet } from '../forge/EnhanceSheet';
import { EquipSheet } from '../forge/EquipSheet';
import { EquipFace } from '../forge/equipView';
import { ForgeHero, SkinButton } from '../forge/ForgeHero';
import { HelpButton } from '../forge/HelpButton';
import { ResultSheet } from '../forge/ResultSheet';
import { StashSheet } from '../forge/StashSheet';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { HeroPortrait } from '../ui/HeroPortrait';
import { LockedSlot } from '../ui/LockedSlot';
import { Bar, Num, RedDot } from '../ui/bits';

const STRIKE_MS = 230;
/** 세로가 짧은 화면에서는 슬롯 바를 낮춰 여섯 부위가 모두 보이게 한다 */
const FACE = 'size-11 [@media(max-height:700px)]:size-9';

function SlotStrip() {
  const heroes = useGame((s) => s.presets.stage.heroes);
  const selected = useGame((s) => s.selectedSlot);
  const select = useGame((s) => s.selectSlot);
  const open = useGame((s) => openSlots(s.unlocked));
  return (
    <div className="grid min-w-0 flex-[5] grid-cols-5 gap-1.5" role="group" aria-label="장비를 볼 출격 슬롯">
      {heroes.map((id, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === selected}
          aria-label={`${i + 1}번 슬롯${i >= open ? ' 잠김' : ''}`}
          onClick={() => {
            if (i >= open) {
              play('error');
              lockedToast(i);
              return;
            }
            play('tap');
            select(i);
          }}
          className={`relative flex items-center justify-center rounded-xl py-1.5 transition-colors duration-150 [@media(max-height:700px)]:py-1 ${i === selected ? 'bg-soot-600' : 'bg-soot-850 hover:bg-soot-800'}`}
        >
          {i >= open ? (
            <LockedSlot slot={i} className={FACE} />
          ) : id ? (
            <HeroPortrait id={id} className={FACE} />
          ) : (
            <span className={`grid place-items-center rounded-[10px] bg-soot-950 text-xs text-bone-mute ${FACE}`}>빈칸</span>
          )}
          <span className={`absolute top-1 left-1 grid size-5 place-items-center rounded-full text-xs font-extrabold ${i === selected ? 'bg-ember-deep text-white' : 'bg-soot-950 text-bone-dim'}`}>{i + 1}</span>
        </button>
      ))}
    </div>
  );
}

/** 장비 보관함을 연다. 새로 들어온 장비가 있으면 빨간 점이 붙는다. */
function StashButton({ onOpen }: { onOpen: () => void }) {
  const count = useGame((s) => s.stash.length);
  const fresh = useGame((s) => s.stashNew);
  return (
    <button
      type="button"
      onClick={() => {
        play('tap');
        onOpen();
      }}
      aria-label={`장비 보관함, ${STASH_MAX}칸 가운데 ${count}칸 사용${fresh > 0 ? `, 새 장비 ${fresh}개` : ''}`}
      className="relative flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl bg-soot-850 leading-none font-bold shadow-[inset_0_0_0_1px_var(--border-wood)] hover:bg-soot-800"
    >
      <Archive size={18} className="text-gold" aria-hidden="true" />
      <span className="text-[11px] whitespace-nowrap">보관함</span>
      <span className="text-[11px] text-bone-mute">{count}</span>
      {fresh > 0 && <RedDot />}
    </button>
  );
}

function GearTile({ slot, part, onOpen }: { slot: number; part: PartId; onOpen: () => void }) {
  const item = useGame((s) => s.gear[slot]?.items[part]);
  const enhance = useGame((s) => s.gear[slot]?.enhance[part] ?? 0);
  return (
    <button
      type="button"
      onClick={() => {
        play('tap');
        onOpen();
      }}
      aria-label={`${PARTS[part].name} ${item ? item.name : '비어 있음'}, 강화 ${enhance}. 눌러서 강화`}
      className="relative flex min-h-0 flex-1 items-center gap-1.5 oriental-card px-1.5 text-left hover:brightness-125"
    >
      <span className="relative aspect-square h-[min(78%,46px)] shrink-0">
        <EquipFace item={item} part={part} className="size-full" iconSize="66%" />
        {enhance > 0 && <b className="absolute -right-1 -bottom-1 rounded-md bg-soot-950 px-1 text-xs leading-4 text-ember">+{enhance}</b>}
      </span>
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate text-[13px] font-bold" style={{ color: item ? gradeOf(item.grade).color : undefined }}>
          {item ? gradeOf(item.grade).name : PARTS[part].name}
        </span>
        <span className="block truncate text-xs text-bone-mute">
          {item ? `Lv.${item.level}` : '없음'}
        </span>
      </span>
    </button>
  );
}

function RecentStrip() {
  const recent = useForgeFx((s) => s.recent);
  if (recent.length === 0) return null;
  return (
    <ul className="no-bar mt-2 flex shrink-0 gap-1.5 overflow-x-auto [@media(max-height:760px)]:hidden" aria-label="최근에 연 장비">
      {recent.map((r) => (
        <li key={r.item.id} className="flex shrink-0 animate-pop items-center gap-1 oriental-card py-1 pr-2 pl-1 text-xs">
          <EquipFace item={r.item} part={r.item.part} className="size-6 !rounded-md" iconSize={15} />
          {r.gold === null ? <b style={{ color: gradeOf(r.item.grade).color }}>{gradeOf(r.item.grade).name}</b> : <><GameIcon name="gold" size={12} /><Num value={r.gold} /></>}
        </li>
      ))}
    </ul>
  );
}

/** 화로 레벨과 승급 상태. 승급할 수 있으면 색이 바뀌고, 승급 중이면 남은 시간을 보여 준다. */
function AnvilBar({ onOpen }: { onOpen: () => void }) {
  const level = useGame((s) => s.anvilLevel);
  const exp = useGame((s) => s.anvilExp);
  const end = useGame((s) => s.anvilEnd);
  const gold = useGame((s) => s.gold);
  const a = anvilState({ anvilLevel: level, anvilExp: exp, anvilEnd: end, gold });
  const text = level >= ANVIL_MAX ? '최대' : a.full ? '승급 가능' : `${exp.toLocaleString('en-US')}/${a.need.toLocaleString('en-US')}`;
  if (a.working) return <AnvilTimer end={end} level={level} onOpen={onOpen} />;
  return (
    <button
      type="button"
      data-tour="anvil-info"
      onClick={() => {
        play('tap');
        onOpen();
      }}
      className={`w-full shrink-0 rounded-lg px-2 py-1.5 text-xs font-bold ${a.full ? 'bg-[#0e4a52] text-[#d6fffb]' : 'bg-soot-850 hover:bg-soot-800'}`}
    >
      <span className="flex items-center justify-between gap-1 leading-none">
        <span className="text-[13px] whitespace-nowrap">화로 Lv.{level}</span>
        <CircleHelp size={14} className="shrink-0 text-bone-mute" aria-label="승급과 확률 보기" />
      </span>
      <Bar value={level >= ANVIL_MAX ? 1 : a.need > 0 ? exp / a.need : 1} color={a.full ? '#2ce6d8' : '#ff5722'} className="mt-1 h-1.5" label="화로 경험치" />
      <span className={`mt-1 block truncate leading-none ${a.full ? '' : 'text-bone-mute'}`}>{text}</span>
    </button>
  );
}

/** 한 번 눌러 이만큼 넘게 쓰게 되면 바로 결제하지 않고 화로 창에서 확인한다. */
const QUICK_DIA = 300;

/** 승급 대기 중: 남은 시간과 함께 풀무질 부적·즉시 완료를 바로 누를 수 있다. */
function AnvilTimer({ end, level, onOpen }: { end: number; level: number; onOpen: () => void }) {
  const now = useNow();
  const haste = useGame((s) => s.haste);
  const dia = useGame((s) => s.dia);
  const total = useGame(anvilSeconds);
  const left = Math.max(0, (end - now) / 1000);
  const cost = hasteDia(left);
  const pay = (kind: 'haste' | 'dia') => play(useGame.getState().hasteAnvil(kind, 1) ? 'enhance' : 'error');
  return (
    <div className="w-full shrink-0 oriental-card p-1.5 [@media(max-height:700px)]:p-1" data-tour="anvil-info">
      <button type="button" onClick={() => { play('tap'); onOpen(); }} aria-label={`화로 Lv.${level + 1} 승급 중, ${countdown(left)} 남음. 자세히 보기`} className="block w-full">
        <span className="flex items-baseline justify-between gap-1 leading-none">
          <span className="text-[11px] font-bold whitespace-nowrap">Lv.{level + 1}</span>
          <span className="font-display text-sm font-extrabold text-ember">{countdown(left)}</span>
        </span>
        <Bar value={1 - left / total} color="#ff5722" className="mt-1 h-1.5" label="화로 승급 진행" />
      </button>
      <div className="mt-1.5 grid grid-cols-2 gap-1 text-[11px] [@media(max-height:700px)]:mt-1 leading-none font-bold">
        <button type="button" disabled={haste < 1} onClick={() => pay('haste')} aria-label={`풀무질 부적 1장 사용, 보유 ${haste}장`} className="flex h-8 flex-col items-center justify-center gap-0.5 rounded-md [@media(max-height:700px)]:h-7 [@media(max-height:700px)]:gap-0 bg-soot-600 disabled:bg-soot-800 disabled:text-bone-mute">
          부적 사용<span className="flex items-center gap-0.5 text-[10px]"><GameIcon name="haste" size={11} />{haste.toLocaleString('en-US')}</span>
        </button>
        <button type="button" disabled={dia < cost && cost <= QUICK_DIA} onClick={() => (cost > QUICK_DIA ? onOpen() : pay('dia'))} aria-label={`여의주 ${cost}개로 즉시 완료`} className="flex h-8 flex-col items-center justify-center gap-0.5 rounded-md [@media(max-height:700px)]:h-7 [@media(max-height:700px)]:gap-0 bg-ember-deep text-white disabled:bg-soot-800 disabled:text-bone-mute">
          즉시 완료<span className="flex items-center gap-0.5 text-[10px]"><GameIcon name="dia" size={11} />{cost.toLocaleString('en-US')}</span>
        </button>
      </div>
      <div className="flex gap-1">
        <HelpButton compact />
        <SkinButton className="mt-1 hidden h-6 w-8 shrink-0 rounded-md bg-soot-600 [@media(max-height:700px)]:flex" />
      </div>
    </div>
  );
}

export function ForgeTab() {
  const box = useGame((s) => s.box);
  const slot = useGame((s) => s.selectedSlot);
  const level = useGame((s) => s.anvilLevel);
  const pending = useGame((s) => s.pending);
  const auto = useGame((s) => s.autoForge);
  const setAuto = useGame((s) => s.setAutoForge);
  const count = useGame((s) => batchOf(s.anvilLevel, s.forgeCount));
  const [part, setPart] = useState<PartId | null>(null);
  const [autoSheet, setAutoSheet] = useState(false);
  const [stash, setStash] = useState(false);
  /** 묶음 단조의 결과. 닫을 때까지 보여 준다 */
  const [result, setResult] = useState<ForgeRun | null>(null);
  const anvilOpen = useUi((s) => s.anvilOpen);
  const showAnvil = (open: boolean) => useUi.setState({ anvilOpen: open });
  const enhanceOpen = useUi((s) => s.enhanceOpen);
  const showEnhance = (open: boolean) => useUi.setState({ enhanceOpen: open });
  const stone = useGame((s) => s.stone);
  const hero = useGame((s) => s.presets.stage.heroes[s.selectedSlot]);
  const working = useGame((s) => s.anvilEnd > 0);
  const nameOf = useHeroName();
  const [striking, setStriking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const forge = () => {
    if (striking || pending || box < 1) return;
    setStriking(true);
    useForgeFx.getState().strike();
    timer.current = setTimeout(() => {
      setStriking(false);
      // 한 개는 바로 비교해서 고르고, 여러 개는 남길 것만 보관함에 넣은 뒤 결과를 한 번에 보여 준다.
      const run = useGame.getState().forge(count, count > 1 ? 'store' : 'hand');
      if (!run) return;
      if (run.opened.length === 0) {
        play('error');
        useUi.getState().toast('장비 보관함이 가득 찼습니다. 쓰지 않는 장비를 분해해 주세요.');
        setResult(null);
        setStash(true);
        return;
      }
      useForgeFx.getState().remember(run);
      play(run.opened.some((x) => x.item.grade >= 3) ? 'rare' : 'drop');
      if (count > 1) setResult(run);
    }, STRIKE_MS);
  };

  const row = anvilRow(level);
  const bestGrade = row.reduce((best, p, i) => (p > 0 ? i : best), 0);
  const gradeName = GRADES[auto.grade]?.name ?? '';
  const stopText = auto.cpOn && auto.gradeOn ? `전투력·${gradeName}` : auto.cpOn ? '전투력 상승' : auto.gradeOn ? `${gradeName} 이상` : '';

  return (
    <div className="scroll-y flex h-full flex-col px-3 pt-2 pb-2.5">
      <div className="flex gap-1.5">
        <SlotStrip />
        <StashButton onOpen={() => setStash(true)} />
      </div>
      {/* 여섯 부위는 남는 높이를 나눠 가져 스크롤 없이 한 화면에 모두 보인다. */}
      <div className="mt-2 grid max-h-[264px] min-h-[104px] flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1fr)] gap-2">
        <div className="flex min-h-0 flex-col gap-1.5">
          {PART_IDS.slice(0, 3).map((p) => <GearTile key={p} slot={slot} part={p} onOpen={() => setPart(p)} />)}
        </div>
        <div className="flex min-h-0 flex-col justify-center">
          <p className="shrink-0 truncate text-center text-[13px] leading-tight font-bold [@media(max-height:760px)]:hidden">{hero ? nameOf(hero) : `${slot + 1}번 슬롯`}</p>
          <ForgeHero hero={hero ?? null} heat={bestGrade} onForge={forge} tight={working} />
          <AnvilBar onOpen={() => showAnvil(true)} />
        </div>
        <div className="flex min-h-0 flex-col gap-1.5">
          {PART_IDS.slice(3).map((p) => <GearTile key={p} slot={slot} part={p} onOpen={() => setPart(p)} />)}
        </div>
      </div>
      <RecentStrip />

      <div className="relative mt-auto flex shrink-0 gap-1.5 pt-2">
        <Button className={`min-h-13 w-[78px] shrink-0 flex-col !gap-0.5 !px-1 !text-[13px] ${auto.on ? '!bg-[#0e4a52] !text-[#d6fffb]' : ''}`} onClick={() => (auto.on ? setAuto({ on: false }) : setAutoSheet(true))}>
          <span className="flex items-center gap-1"><Settings2 size={15} aria-hidden="true" />{auto.on ? '멈추기' : '자동'}</span>
          <span className="line-clamp-1 text-xs font-medium opacity-80">{stopText || '전부 분해'}</span>
        </Button>
        <div className="flex min-w-0 flex-1">
          <Button variant="primary" sfx={null} data-tour="forge-open" className="min-h-13 min-w-0 flex-1 flex-col !gap-0.5 !rounded-r-none !px-1" disabled={box < 1 || auto.on} onClick={forge}>
            <span className={`whitespace-nowrap ${auto.on || box < 1 ? 'text-[15px]' : 'text-[17px]'}`}>{auto.on ? '자동 단조 중' : box < 1 ? '보따리 없음' : '단조'}</span>
            <span className="flex items-center gap-1 text-[13px]"><GameIcon name="box" size={16} />{box.toLocaleString('en-US')}</span>
          </Button>
          <BatchPicker />
        </div>
        <Button data-tour="forge-enhance" className="relative min-h-13 w-[78px] shrink-0 flex-col !gap-0.5 !px-1 !text-[13px]" onClick={() => showEnhance(true)}>
          <span className="flex items-center gap-1"><ChevronsUp size={16} className="text-ember" aria-hidden="true" />슬롯 강화</span>
          <span className="flex items-center gap-1 text-xs font-medium"><GameIcon name="stone" size={13} /><Num value={stone} /></span>
        </Button>
      </div>

      {pending && <CompareSheet item={pending} />}
      {part && !pending && <EquipSheet slot={slot} part={part} onClose={() => setPart(null)} />}
      {enhanceOpen && !pending && <EnhanceSheet slot={slot} onClose={() => showEnhance(false)} />}
      {anvilOpen && !pending && <AnvilSheet onClose={() => showAnvil(false)} />}
      {autoSheet && !pending && <AutoForgeSheet onClose={() => setAutoSheet(false)} />}
      {result && !pending && !stash && (
        <ResultSheet run={result} count={count} onAgain={forge} onStash={() => { setResult(null); setStash(true); }} onClose={() => setResult(null)} />
      )}
      {stash && !pending && <StashSheet onClose={() => setStash(false)} />}
    </div>
  );
}
