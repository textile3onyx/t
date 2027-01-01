import { ArrowLeftRight, Copy, Info, Lock, LogOut, Pin, Plus, Swords, Trophy, WandSparkles } from 'lucide-react';
import { useState } from 'react';
import { ELEMENT_EDGE, ELEMENTS } from '@/data/elements';
import { openSlots, slotFeature } from '@/data/features';
import { HEROES, LEADER_ID, RARITIES, RARITY } from '@/data/heroes';
import { RELIC_MAP, RELIC_SLOTS, relicMods, RELICS } from '@/data/relics';
import { BOSS_TIER, bossTier, stageLabel } from '@/data/stages';
import { aggroShares, columnDef, COLUMNS, rowOf } from '@/engine/formation';
import { slotAtCell, type PresetResult } from '@/engine/presetOps';
import { adviceText, bossInfo, recommend } from '@/engine/recommend';
import { partyOf } from '@/engine/stats';
import { play } from '@/core/sound';
import { lockedToast } from '@/hooks/navigate';
import { useHeroName } from '@/hooks/useHeroName';
import { useGame } from '@/store/gameStore';
import { PRESET_IDS, PRESET_NAME, SLOT_COUNT, type PresetId } from '@/store/types';
import { useUi } from '@/store/uiStore';
import { ClassMark, ElementName, modsText } from './heroBits';
import { HeroSheet } from './HeroSheet';
import { RelicBadge, RelicPicker, RelicVault } from '../relic/RelicSheet';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { HeroPortrait } from '../ui/HeroPortrait';
import { LockedSlot } from '../ui/LockedSlot';
import { Num, Segmented, Stars } from '../ui/bits';

type Pick = { type: 'cell'; cell: number } | { type: 'hero'; id: string } | null;

const CELLS = [0, 1, 2, 3, 4, 5, 6, 7, 8];
const COLUMN_TONE = ['#ff8f5a', '#e3c98a', '#7ac3d6'] as const;

/** 9칸 편성. 결투장이 열리기 전에는 덱이 하나라 고르는 버튼을 두지 않는다. */
export function PartyView() {
  const duel = useGame((s) => s.unlocked.includes('arena'));
  const [presetId, setPresetId] = useState<PresetId>('stage');
  const [picked, setPicked] = useState<Pick>(null);
  const [view, setView] = useState<'heroes' | 'slots' | 'relics'>('heroes');
  const [detail, setDetail] = useState<string | null>(null);
  const [relicSlot, setRelicSlot] = useState<number | null>(null);
  const [vault, setVault] = useState(false);
  const memory = useGame((s) => s.memory);
  const trophies = useGame((s) => Object.keys(s.relics).length);
  const preset = useGame((s) => s.presets[presetId]);
  const party = useGame((s) => partyOf(s, presetId));
  const g = useGame.getState;
  const toast = useUi((s) => s.toast);
  const nameOf = useHeroName();

  const open = useGame((s) => openSlots(s.unlocked));
  const nextSlot = slotFeature(open);

  const members = party.members;
  const shares = aggroShares(members.map((m) => m.cell));
  const shareAt = new Map(members.map((m, i) => [m.cell, shares[i] ?? 0]));
  const slotAt = (cell: number) => slotAtCell(preset, cell);
  const lockAt = (cell: number) => preset.cells.findIndex((c, i) => i >= open && c === cell);
  const pickedSlot = picked?.type === 'cell' ? slotAt(picked.cell) : -1;
  const pickedHero = picked?.type === 'hero' ? picked.id : pickedSlot >= 0 ? (preset.heroes[pickedSlot] ?? null) : null;

  const report = (r: PresetResult) => {
    if (r.ok) play('equip');
    else {
      play('error');
      toast(r.error === 'leader' ? '주인공은 항상 출격합니다. 다른 칸을 고르세요.' : `출격 슬롯 ${open}개가 모두 찼습니다. 바꿀 영웅의 칸을 누르세요.`, 'bad');
    }
    return r.ok;
  };

  const tapCell = (cell: number) => {
    // 잠긴 자리는 비어 있을 때만 해금 조건을 알려 준다. 누군가를 옮기는 중이면 자물쇠가 자리를 비켜 준다.
    if (!picked && lockAt(cell) >= 0) return lockedToast(lockAt(cell));
    if (picked?.type === 'hero') {
      if (report(g().placeHero(presetId, picked.id, cell))) setPicked(null);
      return;
    }
    if (picked?.type === 'cell') {
      if (picked.cell === cell) return setPicked(null);
      const from = slotAt(picked.cell);
      const to = slotAt(cell);
      if (from >= 0) g().moveSlot(presetId, from, cell);
      else if (to >= 0) g().moveSlot(presetId, to, picked.cell);
      else return setPicked({ type: 'cell', cell });
      play('equip');
      return setPicked(null);
    }
    play('tap');
    setPicked({ type: 'cell', cell });
  };

  const tapHero = (id: string) => {
    if (picked?.type === 'cell') {
      if (report(g().placeHero(presetId, id, picked.cell))) setPicked(null);
      return;
    }
    play('tap');
    setPicked(picked?.type === 'hero' && picked.id === id ? null : { type: 'hero', id });
  };

  const hint = !picked
    ? '칸이나 영웅을 눌러 옮기세요'
    : picked.type === 'hero'
      ? `${nameOf(picked.id)}, 세울 칸을 누르세요`
      : pickedHero
        ? `${nameOf(pickedHero)}, 옮길 칸이나 교체할 영웅을 누르세요`
        : '이 칸에 세울 영웅을 누르세요';

  return (
    <div className="flex h-full flex-col">
      <div className="scroll-y min-h-0 flex-1 px-3 pt-2 pb-4">
        {duel && (
          <Segmented
            className="mb-2"
            label="편성할 덱"
            value={presetId}
            onChange={(id) => {
              play('tap');
              setPresetId(id);
              setPicked(null);
            }}
            options={PRESET_IDS.map((id) => ({ value: id, label: PRESET_NAME[id] }))}
          />
        )}
        {presetId === 'stage' && <NextBoss />}
        <div className="flex min-h-7 items-start gap-1.5">
          <div className="flex min-w-0 flex-1 flex-wrap gap-1">
            {party.synergies.length === 0 && <span className="py-1 text-[13px] leading-tight text-bone-mute">같은 속성 2명부터 시너지가 켜집니다</span>}
            {party.synergies.map((s) => (
              <span key={s.id} className="rounded-md bg-soot-800 px-2 py-1 text-xs font-semibold">
                <b style={{ color: s.color }}>{s.name} {s.count}</b> <span className="text-bone-dim">{modsText(s.mods)}</span>
              </span>
            ))}
          </div>
          <span className="shrink-0 py-1 text-[13px] leading-tight font-extrabold text-[#ffdca8]">CP <Num value={party.cp} /></span>
        </div>

        <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
          {COLUMNS.map((c, i) => (
            <p key={c.name} className="text-xs leading-tight">
              <b className="text-[13px]" style={{ color: COLUMN_TONE[i] }}>{c.name}</b>
              <span className="text-bone-dim"> 어그로 ×{c.aggro.toFixed(1)}</span>
            </p>
          ))}
        </div>

        <div data-tour="party-grid" className="mt-1.5 grid grid-cols-3 gap-1.5" role="group" aria-label="3x3 진형">
          {CELLS.map((cell) => {
            const slot = slotAt(cell);
            const id = slot >= 0 ? preset.heroes[slot] : null;
            const col = columnDef(cell);
            const tone = COLUMN_TONE[cell % 3] ?? '#fff';
            const active = picked?.type === 'cell' && picked.cell === cell;
            const target = picked !== null && !active;
            const share = shareAt.get(cell);
            const lock = lockAt(cell);
            const long = id ? [...nameOf(id)].length > 4 : false;
            // 빈칸에는 누군가를 세웠을 때의 예상 비율을 보여 준다.
            const ifPlaced = col.aggro / (members.reduce((sum, m) => sum + columnDef(m.cell).aggro, 0) + col.aggro);
            return (
              <button
                key={cell}
                type="button"
                aria-pressed={active}
                aria-label={lock >= 0 ? `${rowOf(cell) + 1}번째 줄 ${col.name}, ${lock + 1}번 출격 슬롯 잠김` : `${rowOf(cell) + 1}번째 줄 ${col.name}, ${id ? nameOf(id) : '비어 있음'}, 예상 피격 ${Math.round((share ?? ifPlaced) * 100)}%`}
                onClick={() => tapCell(cell)}
                className={`relative flex h-[60px] items-center gap-1.5 rounded-xl px-1.5 max-[389px]:gap-1 max-[389px]:px-1 text-left transition-[background-color,box-shadow] duration-150 ${active ? 'bg-soot-600' : lock >= 0 ? 'bg-soot-950 hover:bg-soot-900' : 'bg-soot-850 hover:bg-soot-800'}`}
                style={{ boxShadow: active ? 'inset 0 0 0 2px #ff5722' : target ? `inset 0 0 0 1px ${tone}` : 'inset 0 0 0 1px #19223c' }}
              >
                {id && slot >= 0 ? (
                  <>
                    <span className="relative">
                      <HeroPortrait id={id} className="size-11 max-[389px]:size-[38px]" />
                      <span className="absolute -top-1 -left-1 grid size-[18px] place-items-center rounded-full bg-soot-950 text-[11px] font-extrabold text-bone-dim" aria-hidden="true">{slot + 1}</span>
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`font-bold ${long ? 'line-clamp-2 text-xs leading-[14px] break-all' : 'block truncate text-[13px] leading-tight'}`}>{nameOf(id)}</span>
                      <span className="block truncate text-xs leading-[1.35] text-bone-dim max-[339px]:tracking-tighter">{col.tag}</span>
                      <span className="block text-xs leading-tight whitespace-nowrap text-bone-mute"><span className="max-[339px]:sr-only">피격 </span><b className="text-[13px]" style={{ color: tone }}>{Math.round((share ?? 0) * 100)}%</b></span>
                    </span>
                  </>
                ) : lock >= 0 ? (
                  <span className="flex w-full flex-col items-center gap-0.5 text-bone-mute">
                    <span className="flex items-center gap-1 text-[13px] font-bold"><Lock size={13} aria-hidden="true" />{lock + 1}번 슬롯</span>
                    <span className="text-xs">{stageLabel(slotFeature(lock)?.stage ?? 1)} 클리어</span>
                  </span>
                ) : (
                  <span className="flex w-full flex-col items-center gap-0.5 text-bone-mute">
                    <span className="flex items-center gap-1 text-xs"><Plus size={13} aria-hidden="true" />{col.label}</span>
                    <span className="text-xs">세우면 피격 {Math.round(ifPlaced * 100)}%</span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="mt-2 flex min-h-9 items-center gap-1.5">
          <p className="min-w-0 flex-1 text-[13px] leading-snug text-bone-dim" role="status">{hint}</p>
          {pickedHero && (
            <Button size="sm" onClick={() => setDetail(pickedHero)}><Info size={15} aria-hidden="true" />정보</Button>
          )}
          {pickedSlot >= 0 && pickedHero !== LEADER_ID && (
            <Button size="sm" onClick={() => { if (report(g().removeSlot(presetId, pickedSlot))) setPicked(null); }}><LogOut size={15} aria-hidden="true" />빼기</Button>
          )}
          {!picked && (
            <Button size="sm" data-tour="party-auto" onClick={() => g().autoArrange(presetId)}><WandSparkles size={15} aria-hidden="true" />자동 편성</Button>
          )}
          {!picked && presetId !== 'stage' && (
            <Button size="sm" onClick={() => { g().copyPreset('stage', presetId); toast('스테이지·보스덱을 그대로 가져왔습니다.', 'good'); }}><Copy size={15} aria-hidden="true" />가져오기</Button>
          )}
        </div>

        {/* 다섯 자리가 모두 열려 차 있으면 알릴 것이 없다. */}
        {(nextSlot || members.length < open) && <p className="mt-1 flex items-center gap-1.5 text-[13px] text-bone-dim">
          출격 <b className={members.length < open ? 'text-ember' : 'text-bone'}>{members.length}/{open}</b>
          {nextSlot && <span className="flex min-w-0 items-center gap-1 text-bone-mute"><Lock size={12} className="shrink-0" aria-hidden="true" /><span className="truncate">{open + 1}번: {stageLabel(nextSlot.stage)} 클리어 또는 임무 #{nextSlot.guide}</span></span>}
        </p>}

        <Segmented
          className="mt-2"
          label="편성 보기"
          value={view}
          onChange={(v) => { play('tap'); setView(v); }}
          options={[
            { value: 'heroes', label: '보유 영웅' },
            { value: 'slots', label: '장비 슬롯' },
            { value: 'relics', label: '신물' },
          ]}
        />

        {view === 'heroes' && <Roster preset={preset.heroes} boss={presetId === 'stage'} picked={pickedHero} onTap={tapHero} />}
        {view === 'slots' && <SlotOrder presetId={presetId} />}
        {view === 'relics' && (
          <div className="mt-2 space-y-1.5">
            {Array.from({ length: RELIC_SLOTS }, (_, i) => {
              const id = preset.relics[i];
              const relic = id ? RELIC_MAP.get(id) : undefined;
              return (
                <button key={i} type="button" onClick={() => { play('tap'); setRelicSlot(i); }} className="flex min-h-16 w-full items-center gap-3 oriental-card px-3 py-2 text-left hover:brightness-125">
                  {relic ? <RelicBadge relic={relic} /> : <span className="grid size-11 shrink-0 place-items-center rounded-full bg-soot-950 text-bone-mute"><Plus size={18} /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold">{relic ? <>{relic.name} <span className="text-xs" style={{ color: RARITY[relic.grade].color }}>{relic.grade}</span></> : `신물 ${i + 1}번 칸`}</span>
                    <span className="block text-[13px] text-bone-dim">{relic ? <RelicEffect id={relic.id} /> : '눌러서 장착'}</span>
                  </span>
                </button>
              );
            })}
            <Button className="w-full" onClick={() => setVault(true)}>
              <Trophy size={16} className="text-gold" aria-hidden="true" />신물 보관함·강화 {trophies}/{RELICS.length}
              <span className="flex items-center gap-1 text-[13px]"><GameIcon name="memory" size={15} />{memory.toLocaleString('en-US')}</span>
            </Button>
          </div>
        )}
      </div>

      {vault && <RelicVault onClose={() => setVault(false)} />}
      {detail && <HeroSheet id={detail} onClose={() => setDetail(null)} />}
      {relicSlot !== null && <RelicPicker preset={presetId} index={relicSlot} onClose={() => setRelicSlot(null)} />}
    </div>
  );
}

function RelicEffect({ id }: { id: string }) {
  const level = useGame((s) => s.relics[id] ?? 0);
  return <>Lv.{level} · {modsText(relicMods(id, level))}</>;
}

/** 지금 막고 있는 보스와 그 약점. 추천 편성은 모의전으로 가장 잘 싸우는 조합을 찾는다. */
function NextBoss() {
  const stage = useGame((s) => s.stage);
  const allies = useGame((s) => Object.keys(s.heroes).length > 1);
  const { name, weak } = bossInfo(stage);
  const advise = () => {
    const s = useGame.getState();
    const a = recommend(s);
    if (a.changed) s.setPreset('stage', a.preset);
    play(a.changed ? 'equip' : 'tap');
    useUi.getState().toast(adviceText(a), a.changed ? 'good' : 'info');
  };
  return (
    <section aria-label="다음 보스" className="mb-2 flex items-center gap-2 oriental-card py-2 pr-2 pl-3">
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm leading-tight font-bold"><span className="text-bone-dim">{stageLabel(stage)} {BOSS_TIER[bossTier(stage)].name}</span> {name}</p>
        <p className="mt-0.5 text-[13px] leading-tight text-bone-dim">약점 <ElementName id={weak} /> · 피해 ×{ELEMENT_EDGE.strong}</p>
      </div>
      <Button size="sm" className="shrink-0" sfx={null} disabled={!allies} onClick={advise}><Swords size={15} aria-hidden="true" />추천 편성</Button>
    </section>
  );
}

function Roster({ preset, boss, picked, onTap }: { preset: (string | null)[]; boss: boolean; picked: string | null; onTap: (id: string) => void }) {
  const heroes = useGame((s) => s.heroes);
  const nameOf = useHeroName();
  const weak = useGame((s) => (boss ? bossInfo(s.stage).weak : null));
  const list = HEROES.filter((h) => heroes[h.id]).sort(
    (a, b) => RARITIES.indexOf(b.rarity) - RARITIES.indexOf(a.rarity) || (heroes[b.id]?.star ?? 0) - (heroes[a.id]?.star ?? 0),
  );
  return (
    <div className="mt-2 grid grid-cols-5 gap-1.5">
      {list.map((h) => {
        const slot = preset.indexOf(h.id);
        return (
          <button
            key={h.id}
            type="button"
            aria-pressed={picked === h.id}
            aria-label={`${nameOf(h.id)}${h.element === weak ? ', 보스의 약점 속성' : ''}${slot >= 0 ? `, ${slot + 1}번 슬롯 출격 중` : ''}`}
            onClick={() => onTap(h.id)}
            className={`flex flex-col items-center gap-1 rounded-xl px-0.5 py-1.5 ${picked === h.id ? 'bg-soot-600' : 'bg-soot-850 hover:bg-soot-800'}`}
          >
            <span className="relative">
              <HeroPortrait id={h.id} className="size-14" />
              <span className="absolute right-0.5 bottom-0.5"><ClassMark id={h.id} size={12} /></span>
              {h.element === weak
                ? <span className="absolute top-0.5 left-0.5 rounded bg-soot-950/90 px-1 text-[11px] leading-4 font-extrabold" style={{ color: ELEMENTS[h.element].color }}>약점</span>
                : <span className="absolute top-1 left-1 size-2.5 rounded-full ring-2 ring-soot-950" style={{ background: ELEMENTS[h.element].color }} />}
              {slot >= 0 && <span className="absolute -top-1 -right-1 rounded-full bg-ember-deep px-1.5 text-[11px] leading-[18px] font-extrabold text-white">{slot + 1}</span>}
            </span>
            <span className="max-w-full text-center text-xs leading-tight font-semibold break-all">{nameOf(h.id)}</span>
            <Stars star={heroes[h.id]?.star ?? 1} size={10} />
          </button>
        );
      })}
    </div>
  );
}

/** 장비는 슬롯에 남으므로, 어떤 영웅이 어떤 슬롯의 장비를 쓸지 여기서 바꾼다. */
function SlotOrder({ presetId }: { presetId: PresetId }) {
  const heroes = useGame((s) => s.presets[presetId].heroes);
  const party = useGame((s) => partyOf(s, presetId));
  const swap = useGame((s) => s.swapSlots);
  const open = useGame((s) => openSlots(s.unlocked));
  const nameOf = useHeroName();
  const [from, setFrom] = useState<number | null>(null);
  return (
    <div className="mt-2">
      <p className="text-[13px] leading-relaxed text-bone-dim">장비와 강화는 슬롯에 남습니다. 두 슬롯을 차례로 누르면 동료만 서로 바뀝니다. 1번은 내 캐릭터 고정입니다.</p>
      <ul className="mt-2 space-y-1.5">
        {Array.from({ length: SLOT_COUNT }, (_, i) => {
          const id = heroes[i];
          const cp = party.members.find((m) => m.slot === i)?.cp;
          return (
            <li key={i}>
              <button
                type="button"
                aria-pressed={from === i}
                disabled={i === 0}
                onClick={() => {
                  if (i >= open) return lockedToast(i);
                  if (from === null) {
                    play('tap');
                    setFrom(i);
                  } else {
                    if (from !== i) {
                      swap(presetId, from, i);
                      play('equip');
                    }
                    setFrom(null);
                  }
                }}
                className={`flex min-h-14 w-full items-center gap-3 rounded-xl px-3 text-left ${from === i ? 'bg-soot-600' : 'bg-soot-850 hover:bg-soot-800'}`}
              >
                <span className="w-4 text-center font-display text-lg font-extrabold text-ember">{i + 1}</span>
                {i >= open ? <LockedSlot slot={i} className="size-10" /> : id ? <HeroPortrait id={id} className="size-10" /> : <span className="size-10 rounded-[10px] bg-soot-950" />}
                <span className="min-w-0 flex-1 text-sm font-bold">{id ? nameOf(id) : <span className="text-bone-mute">{i >= open ? '잠긴 슬롯' : '빈 슬롯'}</span>}</span>
                <span className="text-[13px] text-bone-dim">{cp ? <Num value={cp} /> : '-'}</span>
                {i === 0 ? <Pin size={16} className="text-ember" aria-label="고정 출격" /> : <ArrowLeftRight size={16} className={from === i ? 'text-ember' : 'text-bone-mute'} aria-hidden="true" />}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
