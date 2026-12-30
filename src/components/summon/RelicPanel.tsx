import { useState } from 'react';
import { RARITY } from '@/data/heroes';
import { RELIC_COST_DIA, RELIC_COUNTS, RELIC_GRADES, RELIC_ROW, RELICS } from '@/data/relics';
import { play } from '@/core/sound';
import { useGame, type RelicResult } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { RelicBadge, RelicVault } from '../relic/RelicSheet';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { RelicReveal } from './RelicReveal';
import { notEnough, SummonButton } from './shared';

const SHOWCASE = ['f6', 'f1', 'n5'].flatMap((id) => RELICS.find((r) => r.id === id) ?? []);

/** 파티 전체에 걸리는 유물 뽑기 */
export function RelicPanel() {
  const tickets = useGame((s) => s.relicTicket);
  const relics = useGame((s) => s.relics);
  const dia = useGame((s) => s.dia);
  const [vault, setVault] = useState(false);
  const [shown, setShown] = useState<{ key: number; count: number; list: RelicResult[] } | null>(null);
  const pull = (n: number) => {
    const list = useGame.getState().summonRelic(n);
    if (!list) return notEnough();
    useUi.setState({ revealing: true });
    setShown({ key: Date.now() + Math.random(), count: n, list });
  };
  return (
    <div>
      <section className="overflow-hidden rounded-2xl px-3 pb-3" style={{ background: 'radial-gradient(circle at 50% 22%, #2f8a7e77, transparent 60%), linear-gradient(180deg, #12282a, #1b141d)' }}>
        <div className="flex h-[104px] items-center justify-center gap-5" aria-hidden="true">
          {SHOWCASE.map((r, i) => (
            <span key={r.id} style={{ filter: `drop-shadow(0 0 ${i === 0 ? 20 : 12}px ${r.color}99)` }} className={i === 0 ? 'order-2' : i === 1 ? 'order-1 translate-y-2' : 'order-3 translate-y-2'}>
              <RelicBadge relic={r} className={i === 0 ? 'size-[72px] [&_svg]:size-9' : 'size-13 [&_svg]:size-6'} />
            </span>
          ))}
        </div>
        <h2 className="text-center font-display text-lg font-bold">지붕 끝의 어처구니를 부르다</h2>
        <p className="mt-0.5 text-center text-[13px] text-bone-dim">유물은 덱마다 세 개까지 장착하고, 효과는 파티 전체에 걸립니다.</p>
        <ul className="mt-2.5 grid grid-cols-4 rounded-lg bg-soot-950/60 py-1.5 text-center" aria-label="유물 등급 확률">
          {RELIC_GRADES.map((g, i) => (
            <li key={g} className="leading-none">
              <span className="block font-display text-[13px] font-extrabold" style={{ color: RARITY[g].color }}>{g}</span>
              <span className="mt-1 block text-xs font-bold">{RELIC_ROW[i]}%</span>
            </li>
          ))}
        </ul>
        <div className="mt-2.5 flex gap-2">
          {RELIC_COUNTS.map((n) => <SummonButton key={n} count={n} tickets={tickets} icon="relicTicket" price={RELIC_COST_DIA} primary={n === 10} onSummon={() => pull(n)} />)}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-[13px] text-bone-dim">
          <GameIcon name="relicTicket" size={17} />유물 소환권 <b className="text-bone">{tickets.toLocaleString('en-US')}</b>
          <span className="ml-auto">10회 소환은 SR 이상 1개 확정</span>
        </p>
      </section>

      <div className="mt-4 flex items-center justify-between">
        <h2 className="font-display text-lg font-bold">유물 <span className="font-sans text-[13px] font-medium text-bone-dim">{Object.keys(relics).length} / {RELICS.length}</span></h2>
        <Button size="sm" onClick={() => setVault(true)}><GameIcon name="memory" size={15} />강화·효과 보기</Button>
      </div>
      <ul className="mt-2 grid grid-cols-4 gap-2">
        {[...RELICS].reverse().map((r) => {
          const level = relics[r.id] ?? 0;
          return (
            <li key={r.id}>
              <button type="button" onClick={() => { play('tap'); setVault(true); }} aria-label={`${r.grade} ${r.name} ${level > 0 ? `레벨 ${level}` : '미보유'}`} className="flex h-full w-full flex-col items-center gap-1 rounded-xl bg-soot-850 px-1 pt-2.5 pb-2 text-center hover:bg-soot-800">
                <RelicBadge relic={r} dim={level === 0} />
                <span className={`text-xs leading-tight font-semibold ${level > 0 ? '' : 'text-bone-mute'}`}>{r.name}</span>
                <span className="mt-auto text-xs leading-none font-bold" style={{ color: level > 0 ? RARITY[r.grade].color : '#7d6f7c' }}>{level > 0 ? `${r.grade} Lv.${level}` : r.grade}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {vault && <RelicVault onClose={() => setVault(false)} />}
      {shown && (
        <RelicReveal
          key={shown.key}
          results={shown.list}
          onClose={() => { useUi.setState({ revealing: false }); setShown(null); }}
          onAgain={tickets * RELIC_COST_DIA + dia >= shown.count * RELIC_COST_DIA ? () => pull(shown.count) : undefined}
          againLabel={`${shown.count}회 다시`}
        />
      )}
    </div>
  );
}
