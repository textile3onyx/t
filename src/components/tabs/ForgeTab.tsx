import { ListChecks, Settings2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ANVIL_MAX, anvilRow, gradeOf, GRADES, PART_IDS, PARTS, type PartId } from '@/data/equipment';
import { openSlots, slotFeature } from '@/data/features';
import { stageLabel } from '@/data/stages';
import { anvilState } from '@/engine/progress';
import { useForgeFx } from '@/hooks/useAutoForge';
import { useNow } from '@/hooks/useNow';
import { play } from '@/lib/sound';
import { clock } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { AnvilArt } from '../forge/AnvilArt';
import { AnvilSheet } from '../forge/AnvilSheet';
import { AutoForgeSheet } from '../forge/AutoForgeSheet';
import { CompareSheet } from '../forge/CompareSheet';
import { EquipSheet } from '../forge/EquipSheet';
import { EquipFace } from '../forge/equipView';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { HeroPortrait } from '../ui/HeroPortrait';
import { LockedSlot } from '../ui/LockedSlot';
import { Bar, Num } from '../ui/bits';

const STRIKE_MS = 230;

function SlotStrip() {
  const heroes = useGame((s) => s.presets.stage.heroes);
  const selected = useGame((s) => s.selectedSlot);
  const select = useGame((s) => s.selectSlot);
  const open = useGame((s) => openSlots(s.unlocked));
  return (
    <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="장비를 볼 출격 슬롯">
      {heroes.map((id, i) => (
        <button
          key={i}
          type="button"
          aria-pressed={i === selected}
          aria-label={`${i + 1}번 슬롯${i >= open ? ' 잠김' : ''}`}
          onClick={() => {
            if (i >= open) {
              play('error');
              useUi.getState().toast(`${i + 1}번 슬롯은 스테이지 ${stageLabel(slotFeature(i)?.stage ?? 1)} 클리어 시 열립니다.`, 'bad');
              return;
            }
            play('tap');
            select(i);
          }}
          className={`relative flex items-center justify-center rounded-xl py-1.5 transition-colors duration-150 ${i === selected ? 'bg-soot-600' : 'bg-soot-850 hover:bg-soot-800'}`}
        >
          {i >= open ? (
            <LockedSlot slot={i} />
          ) : id ? (
            <HeroPortrait id={id} className="size-11" />
          ) : (
            <span className="grid size-11 place-items-center rounded-[10px] bg-soot-950 text-xs text-bone-mute">빈칸</span>
          )}
          <span className={`absolute top-1 left-1 grid size-5 place-items-center rounded-full text-xs font-extrabold ${i === selected ? 'bg-ember-deep text-white' : 'bg-soot-950 text-bone-dim'}`}>{i + 1}</span>
        </button>
      ))}
    </div>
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
      aria-label={`${PARTS[part].name} ${item ? item.name : '비어 있음'}, 강화 ${enhance}`}
      className="relative flex min-h-0 flex-1 items-center gap-2 rounded-xl bg-soot-850 p-1.5 text-left hover:bg-soot-800"
    >
      <EquipFace item={item} part={part} className="size-11" iconSize={25} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-bold" style={{ color: item ? gradeOf(item.grade).color : undefined }}>
          {item ? gradeOf(item.grade).name : PARTS[part].name}
        </span>
        <span className="block text-xs text-bone-mute">{item ? `Lv.${item.level}` : '없음'}</span>
      </span>
      {enhance > 0 && <span className="absolute top-1 right-1.5 text-xs font-extrabold text-ember">+{enhance}</span>}
    </button>
  );
}

function RecentStrip() {
  const recent = useForgeFx((s) => s.recent);
  if (recent.length === 0) return null;
  return (
    <ul className="no-bar mt-2 flex gap-1.5 overflow-x-auto" aria-label="최근에 연 장비">
      {recent.map((r) => (
        <li key={r.id} className="flex shrink-0 animate-pop items-center gap-1 rounded-lg bg-soot-850 py-1 pr-2 pl-1 text-xs">
          <EquipFace item={r.item} part={r.item.part} className="size-6 !rounded-md" iconSize={15} />
          <GameIcon name="gold" size={12} />
          <Num value={r.gold} />
        </li>
      ))}
    </ul>
  );
}

/** 모루 레벨과 승급 상태. 승급할 수 있으면 색이 바뀌고, 승급 중이면 남은 시간을 보여 준다. */
function AnvilBar({ onOpen }: { onOpen: () => void }) {
  const level = useGame((s) => s.anvilLevel);
  const exp = useGame((s) => s.anvilExp);
  const end = useGame((s) => s.anvilEnd);
  const gold = useGame((s) => s.gold);
  const a = anvilState({ anvilLevel: level, anvilExp: exp, anvilEnd: end, gold });
  const now = useNow(a.working);
  const text = level >= ANVIL_MAX ? '최대' : a.working ? clock((end - now) / 1000) : a.full ? '승급 가능' : `${exp.toLocaleString('en-US')}/${a.need.toLocaleString('en-US')}`;
  return (
    <button
      type="button"
      data-tour="anvil-info"
      onClick={() => {
        play('tap');
        onOpen();
      }}
      className={`flex h-10 w-full items-center gap-2 rounded-lg px-2 text-[13px] font-bold ${a.full ? 'bg-[#1f4a3b] text-[#d3f7e4]' : 'hover:bg-soot-850'}`}
    >
      <span className="shrink-0">모루 Lv.{level}{a.working && <span className="text-ember"> → {level + 1}</span>}</span>
      <Bar value={level >= ANVIL_MAX ? 1 : a.need > 0 ? exp / a.need : 1} color={a.full ? '#7fdcae' : '#ff7a35'} className="h-2 flex-1" label="모루 경험치" />
      <span className={`shrink-0 text-xs ${a.full ? '' : a.working ? 'text-ember' : 'text-bone-mute'}`}>{text}</span>
      <span className="flex shrink-0 items-center gap-1 text-bone-dim">
        <ListChecks size={15} aria-hidden="true" />
        승급·확률
      </span>
    </button>
  );
}

export function ForgeTab() {
  const box = useGame((s) => s.box);
  const slot = useGame((s) => s.selectedSlot);
  const level = useGame((s) => s.anvilLevel);
  const pending = useGame((s) => s.pending);
  const auto = useGame((s) => s.autoForge);
  const setAuto = useGame((s) => s.setAutoForge);
  const openBox = useGame((s) => s.openBox);
  const [part, setPart] = useState<PartId | null>(null);
  const [autoSheet, setAutoSheet] = useState(false);
  const anvilOpen = useUi((s) => s.anvilOpen);
  const showAnvil = (open: boolean) => useUi.setState({ anvilOpen: open });
  const [striking, setStriking] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  const forge = () => {
    if (striking || pending || box < 1) return;
    setStriking(true);
    useForgeFx.getState().strike();
    timer.current = setTimeout(() => {
      setStriking(false);
      const item = openBox();
      if (item) {
        useForgeFx.getState().remember(item);
        play(item.grade >= 3 ? 'rare' : 'drop');
      }
    }, STRIKE_MS);
  };

  const row = anvilRow(level);
  const bestGrade = row.reduce((best, p, i) => (p > 0 ? i : best), 0);
  const gradeName = GRADES[auto.grade]?.name ?? '';
  const stopText = auto.cpOn && auto.gradeOn ? `전투력·${gradeName}` : auto.cpOn ? '전투력 상승' : auto.gradeOn ? `${gradeName} 이상` : '';

  return (
    <div className="flex h-full flex-col">
      <div className="scroll-y min-h-0 flex-1 px-3 pt-2.5">
        <SlotStrip />
        <div className="mt-2 grid h-[clamp(164px,24dvh,216px)] grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)_minmax(0,1fr)] gap-2">
          <div className="flex flex-col gap-1.5">
            {PART_IDS.slice(0, 3).map((p) => <GearTile key={p} slot={slot} part={p} onOpen={() => setPart(p)} />)}
          </div>
          <button type="button" onClick={forge} tabIndex={-1} aria-hidden="true" className="relative flex min-h-0 min-w-0 items-center justify-center">
            <AnvilArt heat={gradeOf(bestGrade).color} />
          </button>
          <div className="flex flex-col gap-1.5">
            {PART_IDS.slice(3).map((p) => <GearTile key={p} slot={slot} part={p} onOpen={() => setPart(p)} />)}
          </div>
        </div>
        <RecentStrip />
      </div>

      <div className="shrink-0 px-3 pt-2 pb-3">
        <AnvilBar onOpen={() => showAnvil(true)} />
        <div className="mt-1 flex gap-2">
          <Button variant="primary" size="lg" sfx={null} data-tour="forge-open" className="min-h-14 flex-1 !text-lg" disabled={box < 1 || auto.on} onClick={forge}>
            <GameIcon name="box" size={26} />
            {auto.on ? '자동 단조 중' : box < 1 ? '상자 없음' : '모루 단조'}
            <span className="rounded-md bg-black/30 px-2 py-0.5 text-sm font-extrabold text-bone">{box.toLocaleString('en-US')}</span>
          </Button>
          <Button size="lg" className={`min-h-14 w-[104px] flex-col !gap-0.5 !px-2 !text-[13px] ${auto.on ? '!bg-[#1f4a3b] !text-[#d3f7e4]' : ''}`} onClick={() => (auto.on ? setAuto({ on: false }) : setAutoSheet(true))}>
            <span className="flex items-center gap-1">
              <Settings2 size={15} aria-hidden="true" />
              {auto.on ? '멈추기' : '자동 단조'}
            </span>
            <span className="line-clamp-1 text-xs font-medium opacity-80">{stopText || '전부 분해'}</span>
          </Button>
        </div>
        {box < 1 && <p className="mt-2 text-center text-[13px] text-bone-mute">몬스터와 보스를 처치하면 단조 상자가 나옵니다.</p>}
      </div>

      {pending && <CompareSheet item={pending} />}
      {part && !pending && <EquipSheet slot={slot} part={part} onClose={() => setPart(null)} />}
      {anvilOpen && !pending && <AnvilSheet onClose={() => showAnvil(false)} />}
      {autoSheet && !pending && <AutoForgeSheet onClose={() => setAutoSheet(false)} />}
    </div>
  );
}
