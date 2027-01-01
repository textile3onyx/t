import { useState } from 'react';
import { BONDS, bondState } from '@/data/bonds';
import { COMPANIONS } from '@/data/heroes';
import { RELICS } from '@/data/relics';
import { play } from '@/core/sound';
import { promotable, relicDue, seatFree } from '@/engine/progress';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { BondList, HeroGrid } from '../hero/HeroList';
import { HeroSheet } from '../hero/HeroSheet';
import { PartyView } from '../hero/PartyView';
import { RelicView } from '../relic/RelicView';
import { Segmented } from '../ui/bits';

/** 영웅 관리. 전투 화면을 접고 넓게 쓴다. 목록·편성·신물·인연을 한곳에서 오간다. */
export function HeroTab() {
  const view = useUi((s) => s.heroView);
  const heroes = useGame((s) => s.heroes);
  const rise = useGame(promotable);
  const seat = useGame(seatFree);
  const relic = useGame(relicDue);
  const count = useGame((s) => Object.keys(s.relics).length);
  const [detail, setDetail] = useState<string | null>(null);
  const owned = COMPANIONS.filter((h) => heroes[h.id]).length;
  const bonds = BONDS.filter((b) => bondState(b, heroes).level > 0).length;
  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 px-3 pt-2.5 pb-1">
        <Segmented
          label="영웅 관리"
          value={view}
          onChange={(v) => { play('tap'); useUi.setState({ heroView: v }); }}
          options={[
            { value: 'heroes', label: <Count name="영웅" have={owned} all={COMPANIONS.length} />, badge: rise && view !== 'heroes' },
            { value: 'party', label: '편성', badge: seat && view !== 'party', tour: 'hero-party' },
            { value: 'relics', label: <Count name="신물" have={count} all={RELICS.length} />, badge: relic && view !== 'relics' },
            { value: 'bonds', label: <Count name="인연" have={bonds} all={BONDS.length} /> },
          ]}
        />
      </div>
      <div key={view} className="min-h-0 flex-1 animate-fade">
        {view === 'party' ? <PartyView /> : view === 'relics' ? <RelicView /> : (
          <div className="scroll-y h-full px-3 pt-1.5 pb-4">
            {view === 'heroes' ? <HeroGrid onDetail={setDetail} /> : <BondList onDetail={setDetail} />}
          </div>
        )}
      </div>
      {detail && <HeroSheet id={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}

function Count({ name, have, all }: { name: string; have: number; all: number }) {
  return <span className="whitespace-nowrap">{name} <span className="text-[11px] font-semibold text-bone-mute">{have}/{all}</span></span>;
}
