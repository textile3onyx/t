import { useState } from 'react';
import { BONDS, bondState } from '@/data/bonds';
import { COMPANIONS } from '@/data/heroes';
import { play } from '@/core/sound';
import { promotable, seatFree } from '@/engine/progress';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { BondList, HeroGrid } from '../hero/HeroList';
import { HeroSheet } from '../hero/HeroSheet';
import { PartyView } from '../hero/PartyView';
import { Segmented } from '../ui/bits';

/** 영웅 관리. 전투 화면을 접고 넓게 쓴다. 목록·편성·인연을 한곳에서 오간다. */
export function HeroTab() {
  const view = useUi((s) => s.heroView);
  const heroes = useGame((s) => s.heroes);
  const rise = useGame(promotable);
  const seat = useGame(seatFree);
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
            { value: 'heroes', label: `영웅 ${owned}/${COMPANIONS.length}`, badge: rise && view !== 'heroes' },
            { value: 'party', label: '편성', badge: seat && view !== 'party', tour: 'hero-party' },
            { value: 'bonds', label: `인연 ${bonds}/${BONDS.length}` },
          ]}
        />
      </div>
      <div key={view} className="min-h-0 flex-1 animate-fade">
        {view === 'party' ? (
          <PartyView />
        ) : (
          <div className="scroll-y h-full px-3 pt-1.5 pb-4">
            {view === 'heroes' ? <HeroGrid onDetail={setDetail} /> : <BondList onDetail={setDetail} />}
          </div>
        )}
      </div>
      {detail && <HeroSheet id={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}
