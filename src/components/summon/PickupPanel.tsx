import { Info } from 'lucide-react';
import { useState } from 'react';
import { ELEMENTS } from '@/data/elements';
import { describeSkill, RARITIES, RARITY } from '@/data/heroes';
import { bannerDaysLeft, bannerHero, BANNERS, PICKUP_COST_DIA, pickupRate, summonLevel, summonRow, type BannerDef } from '@/data/summon';
import { play } from '@/core/sound';
import { useGame, type SummonResult } from '@/store/gameStore';
import { TypeLine } from '../hero/heroBits';
import { HeroSheet } from '../hero/HeroSheet';
import { GameIcon } from '../ui/GameIcon';
import { HeroArt } from '../ui/HeroPortrait';
import { Bar } from '../ui/bits';
import { notEnough, RateRow, SummonButton } from './shared';

type Show = (list: SummonResult[], again: () => SummonResult[] | null, label: string) => void;

function Banner({ banner, onShow, onDetail }: { banner: BannerDef; onShow: Show; onDetail: (id: string) => void }) {
  const hero = bannerHero(banner.id);
  const rarity = RARITY[hero.rarity];
  const el = ELEMENTS[hero.element];
  const gauge = useGame((s) => s.pity[banner.id]);
  const pickup = useGame((s) => s.pickup);
  const owned = useGame((s) => s.heroes[hero.id]);
  const left = banner.pity - gauge;
  const level = useGame((s) => summonLevel(s.summonCount));
  const row = summonRow(level);
  const pull = (n: number) => {
    const list = useGame.getState().summonPickup(banner.id, n);
    if (!list) return notEnough();
    onShow(list, () => useGame.getState().summonPickup(banner.id, n), `${n}회 연속 재소환`);
  };
  return (
    <section
      aria-label={`${banner.name}: ${hero.name} 픽업`}
      className="relative overflow-hidden rounded-2xl"
      style={{ background: `radial-gradient(circle at 80% 22%, ${el.color}77, transparent 52%), linear-gradient(115deg, #0e1428 20%, ${rarity.deep} 78%, ${el.deep})`, boxShadow: `inset 0 0 0 1.5px ${rarity.color}88` }}
    >
      <span className="absolute -top-6 -right-4 size-48 rounded-full" aria-hidden="true" style={{ background: `radial-gradient(circle, ${rarity.color}55, transparent 68%)`, animation: 'heat 3s ease-in-out infinite' }} />
      <HeroArt id={hero.id} full className="absolute top-0 -right-3 size-[168px]" />
      <div className="relative px-3 pt-3 pb-3">
        <p className="flex items-center gap-1.5 text-xs font-bold">
          <span className="rounded bg-black/45 px-1.5 py-0.5" style={{ color: rarity.color }}>{banner.name}</span>
          <span className="rounded bg-black/45 px-1.5 py-0.5 text-bone-dim">{bannerDaysLeft()}일 뒤 교대</span>
        </p>
        <div className="mt-2 max-w-[58%]">
          <p className="font-display text-[13px] font-bold text-bone-dim">{hero.title}</p>
          <p className="font-display text-[27px] leading-tight font-extrabold [text-shadow:0_2px_8px_rgba(0,0,0,0.7)]"><span style={{ color: rarity.color }}>{hero.rarity}</span> {hero.name}</p>
          <div className="mt-1"><TypeLine id={hero.id} /></div>
          <p className="mt-1.5 text-[13px] font-bold">픽업 확률 <span className="text-base text-gold">{pickupRate(banner, hero, level)}%</span></p>
          <p className="text-xs text-bone-dim">{hero.rarity} {row[RARITIES.indexOf(hero.rarity)] ?? 0}% 중 {banner.share * 100}%가 {hero.name}</p>
        </div>
        <button
          type="button"
          onClick={() => { play('tap'); onDetail(hero.id); }}
          className="mt-3 block w-full rounded-xl bg-black/50 px-3 py-2.5 text-left hover:bg-black/60"
        >
          <span className="flex items-center gap-1.5 text-[13px] font-bold">
            <span style={{ color: el.color }}>{hero.skill.name}</span>
            <span className="font-medium text-bone-mute">쿨타임 {hero.skill.cd}초</span>
            <Info size={14} className="ml-auto text-bone-mute" aria-label="영웅 상세 보기" />
          </span>
          <span className="mt-0.5 block text-[13px] leading-snug text-bone-dim">{describeSkill(hero.skill)}</span>
        </button>
        <div className="mt-2.5">
          <p className="flex items-baseline justify-between text-[13px] font-bold">
            <span>확정까지 <span className="text-gold">{left}회</span></span>
            <span className="text-xs font-medium text-bone-dim">{gauge}/{banner.pity}{owned ? ` · 보유 ★${owned.star}` : ' · 미보유'}</span>
          </p>
          <Bar value={gauge / banner.pity} color={rarity.color} className="mt-1 h-2.5" label="픽업 확정 게이지" />
        </div>
        <div className="mt-2.5 flex gap-2">
          <SummonButton count={1} tickets={pickup} icon="pickup" price={PICKUP_COST_DIA} onSummon={() => pull(1)} />
          <SummonButton count={10} tickets={pickup} icon="pickup" price={PICKUP_COST_DIA} primary onSummon={() => pull(10)} />
        </div>
        <p className="mt-2.5 mb-1 flex items-baseline justify-between text-[13px] font-bold">등급 확률<span className="text-xs font-medium text-bone-dim">소환 레벨 {level}의 상시 소환과 같음</span></p>
        <div className="flex"><RateRow row={row} zero="잠김" label={`${banner.name} 소환 레벨 ${level} 등급 확률`} /></div>
      </div>
    </section>
  );
}

/** UR 단독 픽업 배너. 소환 레벨이 PICKUP_LEVEL이 되면 열리고, 등급 확률은 상시 소환을 따라간다. */
export function PickupPanel({ onShow }: { onShow: Show }) {
  const pickup = useGame((s) => s.pickup);
  const [detail, setDetail] = useState<string | null>(null);
  return (
    <div className="space-y-2.5">
      <p className="flex items-center gap-1.5 text-[13px] text-bone-dim">
        <GameIcon name="pickup" size={17} />픽업 소환권 <b className="text-bone">{pickup.toLocaleString('en-US')}</b>
      </p>
      {BANNERS.map((b) => <Banner key={b.id} banner={b} onShow={onShow} onDetail={setDetail} />)}
      <p className="text-[13px] leading-relaxed text-bone-mute">상시 소환으로 소환 레벨을 올리면 픽업 확률도 함께 오릅니다. 게이지가 차는 소환에서는 픽업 영웅이 반드시 나오고 0으로 돌아갑니다. 그 전에 픽업 영웅이 나와도 게이지는 줄지 않습니다. 교대해도 게이지는 이어집니다.</p>
      {detail && <HeroSheet id={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}
