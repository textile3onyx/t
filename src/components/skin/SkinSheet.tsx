import { Check, RotateCcw, Shirt } from 'lucide-react';
import { useState } from 'react';
import { GRADES, gradeOf, PARTS } from '@/data/equipment';
import { LEADER_ID } from '@/data/heroes';
import {
  ALL_SKINS, lookKey, parseSkin, SKIN_MILESTONES, SKIN_PART_NAME, SKIN_PARTS, skinBonus, skinId, skinMods, skinOf, skinRate, type SkinPart,
} from '@/data/skins';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { modsText } from '../hero/heroBits';
import { Button } from '../ui/Button';
import { PartIcon } from '../ui/GameIcon';
import { HeroArt } from '../ui/HeroPortrait';
import { Sheet } from '../ui/Sheet';
import { Bar, Segmented } from '../ui/bits';

/** 외형 도감과 형상변환. 벼리기로 한 번이라도 얻은 외형만 씌울 수 있고, 장비 성능은 그대로다. */
export function SkinSheet() {
  const owned = useGame((s) => s.skins);
  const worn = useGame((s) => s.worn);
  const items = useGame((s) => s.gear[0]?.items);
  const wear = useGame((s) => s.wearSkin);
  const [part, setPart] = useState<SkinPart>('weapon');
  const [picked, setPicked] = useState<string | null>(null);
  const close = () => useUi.setState({ sheet: null });

  const has = new Set(owned);
  const rate = skinRate(owned);
  const next = SKIN_MILESTONES.find((m) => rate + 1e-9 < m.rate);
  const gear = (p: SkinPart) => skinOf(items?.[p]);
  const now = (p: SkinPart) => worn[p] ?? gear(p);
  const shown = picked ?? now(part);
  const ref = parseSkin(shown);
  const look = lookKey(Object.fromEntries(SKIN_PARTS.map((p) => [p, p === part ? shown : now(p)])));
  const mine = shown !== null && has.has(shown);
  const fixed = worn[part] !== null && worn[part] !== undefined;

  return (
    <Sheet
      title="외형 도감"
      onClose={close}
      footer={
        <div className="flex gap-2">
          <Button size="lg" className="flex-1 !gap-1.5 !px-2" disabled={!fixed} onClick={() => { wear(part, null); setPicked(null); }}>
            <RotateCcw size={16} aria-hidden="true" />장비 외형대로
          </Button>
          <Button
            size="lg" variant="primary" sfx={null} className="flex-1 !gap-1.5 !px-2" disabled={!mine || worn[part] === shown}
            onClick={() => {
              if (!shown) return;
              wear(part, shown);
              play('equip');
            }}
          >
            {worn[part] === shown && shown ? <><Check size={16} aria-hidden="true" />고정됨</> : <><Shirt size={16} aria-hidden="true" />{mine || !shown ? '이 외형 고정' : '아직 얻지 못함'}</>}
          </Button>
        </div>
      }
    >
      <div className="flex gap-3">
        <div className="relative h-[156px] w-[136px] shrink-0 overflow-hidden rounded-xl bg-[radial-gradient(circle_at_50%_45%,#c86a3a66,transparent_66%),linear-gradient(180deg,#1a233e,#0a0e19)]">
          <HeroArt id={LEADER_ID} full look={look} className="absolute inset-x-0 bottom-0 aspect-square w-full" />
          {picked && !mine && <span className="absolute top-1.5 left-1.5 rounded bg-soot-950/80 px-1.5 py-0.5 text-[11px] font-bold text-bone-dim">미리보기</span>}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="flex items-baseline justify-between text-sm font-bold">수집률<span className="font-display text-xl text-gold">{Math.floor(rate * 100)}%</span></p>
          <Bar value={rate} color="#ffc940" className="mt-1 h-2" label="외형 수집률" />
          <p className="mt-1 text-xs text-bone-mute">{owned.length}/{ALL_SKINS.length}종 · 얻기만 해도 영구 적용</p>
          <p className="mt-2 text-[13px] leading-snug font-bold text-patina">{owned.length > 0 ? modsText(skinMods(owned)) : '아직 모은 외형이 없습니다'}</p>
          {next && <p className="mt-auto oriental-card px-2.5 py-2 text-xs leading-snug text-bone-dim">{next.rate * 100}% 달성 시 추가<br /><b className="text-bone">{modsText(next.mods)}</b></p>}
        </div>
      </div>

      <Segmented
        className="mt-3" label="외형 부위" value={part}
        options={SKIN_PARTS.map((p) => ({ value: p, label: SKIN_PART_NAME[p] }))}
        onChange={(p) => { setPart(p); setPicked(null); }}
      />
      <p className="mt-2.5 flex min-h-5 items-baseline justify-between gap-2 text-sm">
        {ref && shown ? (
          <>
            <b className="truncate" style={{ color: gradeOf(ref.grade).color }}>{gradeOf(ref.grade).name} {ref.noun.name}</b>
            <span className="shrink-0 text-xs text-bone-dim">보유 {modsText(skinBonus(shown))}</span>
          </>
        ) : <span className="text-bone-mute">아래에서 외형을 고르세요.</span>}
      </p>

      <div className="mt-1.5 grid grid-cols-[52px_repeat(7,minmax(0,1fr))] gap-1" role="group" aria-label={`${SKIN_PART_NAME[part]} 외형`}>
        <span />
        {GRADES.map((g) => <span key={g.name} className="text-center text-[11px] leading-4 font-bold" style={{ color: g.color }}>{g.name}</span>)}
        {PARTS[part].nouns.map((noun) => (
          <div key={noun.id} className="contents">
            <span className="self-center truncate text-xs font-semibold text-bone-dim">{noun.name}</span>
            {GRADES.map((g, i) => {
              if (i < (noun.min ?? 0) || i > (noun.max ?? GRADES.length - 1)) return <span key={g.name} className="grid h-9 place-items-center text-xs text-soot-600" aria-hidden="true">·</span>;
              const id = skinId(part, noun.id, i);
              const own = has.has(id);
              return (
                <button
                  key={g.name}
                  type="button"
                  aria-pressed={shown === id}
                  aria-label={`${g.name} ${noun.name}${own ? '' : ' 미획득'}${worn[part] === id ? ' 고정됨' : ''}`}
                  onClick={() => { play('tap'); setPicked(id); }}
                  className={`relative grid h-9 place-items-center rounded-lg ${own ? '' : 'bg-soot-950'}`}
                  style={{ background: own ? `${g.color}2e` : undefined, boxShadow: shown === id ? `inset 0 0 0 2px ${own ? g.color : '#5f72a9'}` : undefined }}
                >
                  <PartIcon part={part} size={22} color={own ? g.color : '#304276'} dim={!own} dye={own} />
                  {worn[part] === id && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-patina text-soot-950"><Check size={11} strokeWidth={3.4} aria-hidden="true" /></span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-bone-mute">1번 슬롯의 무기·탈·도포가 내 캐릭터의 모습이 됩니다. 외형을 고정하면 장비를 바꿔도 모습이 그대로이고 성능은 장비를 따릅니다.</p>
    </Sheet>
  );
}
