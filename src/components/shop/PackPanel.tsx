import { PACKAGES, type PackageDef } from '@/data/shop';
import { killGold, OFFLINE } from '@/data/stages';
import { showGain } from '@/hooks/navigate';
import { useGame } from '@/store/gameStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Num } from '../ui/bits';
import { RewardLine } from '../ui/rewardView';

function PackCard({ pack }: { pack: PackageDef }) {
  const stage = useGame((s) => s.stage);
  const dia = useGame((s) => s.dia);
  const used = useGame((s) => s.shop.daily[pack.id] ?? 0);
  const sold = used >= pack.limit;
  const gold = pack.hours ? pack.hours * 3600 * OFFLINE.killsPerSecond * killGold(stage) : 0;
  return (
    <li className="flex items-center gap-3 rounded-xl bg-soot-800 p-3">
      <span className="grid size-13 shrink-0 place-items-center rounded-xl bg-soot-950"><GameIcon name={gold > 0 ? 'gold' : pack.reward?.box ? 'box' : 'relicTicket'} size={pack.id === 'gold6' ? 40 : 34} /></span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] leading-tight font-bold">{pack.name}</p>
        {gold > 0 ? <p className="mt-0.5 flex items-center gap-1 font-display text-lg leading-tight font-extrabold text-[#ffdca8]"><GameIcon name="gold" size={17} /><Num value={gold} /></p> : pack.reward && <RewardLine reward={pack.reward} size={16} className="mt-1 text-sm" />}
        <p className="mt-0.5 text-xs text-bone-mute">{gold > 0 ? '지금 스테이지 방치 수익, ' : ''}오늘 {used}/{pack.limit}</p>
      </div>
      <Button variant={sold ? 'secondary' : 'primary'} sfx={null} className="w-[84px] shrink-0 !px-1" disabled={sold || dia < pack.dia} aria-label={`${pack.name} 구매, 레드 다이아 ${pack.dia}`} onClick={() => showGain(useGame.getState().buyPackage(pack.id), pack.name)}>
        {sold ? '내일 다시' : <><GameIcon name="dia" size={15} />{pack.dia}</>}
      </Button>
    </li>
  );
}

/** 다이아로 사는 재화 묶음. 실제 결제는 없다. */
export function PackPanel() {
  return (
    <>
      <h2 className="font-display text-lg font-bold">재화 패키지</h2>
      <p className="text-[13px] text-bone-dim">게임에서 모은 레드 다이아로만 삽니다. 실제 결제는 없습니다.</p>
      <ul className="mt-2 space-y-2">{PACKAGES.map((p) => <PackCard key={p.id} pack={p} />)}</ul>
    </>
  );
}
