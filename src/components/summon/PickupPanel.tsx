import { Info } from 'lucide-react';
import { useState } from 'react';
import { ELEMENTS } from '@/data/elements';
import { describeSkill, RARITY } from '@/data/heroes';
import { bannerDaysLeft, bannerHero, BANNERS, PICKUP_COST_DIA, type BannerDef } from '@/data/summon';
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
  const pull = (n: number) => {
    const list = useGame.getState().summonPickup(banner.id, n);
    if (!list) return notEnough();
    onShow(list, () => useGame.getState().summonPickup(banner.id, n), `${n}회 연속 재소환`);
  };
  return (
    <section
      aria-label={`${banner.name}: ${hero.name} 픽업`}
      className="relative overflow-hidden rounded-2xl"
      style={{ background: `radial-gradient(circle at 80% 22%, ${el.color}77, transparent 52%), linear-gradient(115deg, #1b141d 20%, ${rarity.deep} 78%, ${el.deep})`, boxShadow: `inset 0 0 0 1.5px ${rarity.color}88` }}
    >
      <span className="absolute -top-24 -right-20 size-80 opacity-60" aria-hidden="true" style={{ background: `repeating-conic-gradient(from 0deg, ${rarity.color}44 0 7deg, transparent 7deg 22deg)`, maskImage: 'radial-gradient(circle, #000 10%, transparent 62%)', WebkitMaskImage: 'radial-gradient(circle, #000 10%, transparent 62%)', animation: 'ray 40s linear infinite' }} />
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
          <p className="mt-1.5 text-[13px] font-bold">픽업 확률 <span className="text-base text-gold">{banner.rate}%</span></p>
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
        <details className="mt-2">
          <summary className="flex min-h-8 cursor-pointer items-center text-[13px] font-semibold text-bone-dim">나머지 등급 확률</summary>
          <div className="flex pb-1"><RateRow row={banner.row} zero="없음" label={`${banner.name} 나머지 확률`} /></div>
        </details>
      </div>
    </section>
  );
}

/** 단독 픽업 배너 두 개. 소환 레벨과 무관하게 늘 같은 확률이다. */
export function PickupPanel({ onShow }: { onShow: Show }) {
  const pickup = useGame((s) => s.pickup);
  const [detail, setDetail] = useState<string | null>(null);
  return (
    <div className="space-y-2.5">
      <p className="flex items-center gap-1.5 text-[13px] text-bone-dim">
        <GameIcon name="pickup" size={17} />픽업 소환권 <b className="text-bone">{pickup.toLocaleString('en-US')}</b>
        <span className="ml-auto">게이지는 배너마다 따로 쌓입니다</span>
      </p>
      {BANNERS.map((b) => <Banner key={b.id} banner={b} onShow={onShow} onDetail={setDetail} />)}
      <p className="text-[13px] leading-relaxed text-bone-mute">게이지가 차는 소환에서는 픽업 영웅이 반드시 나오고 0으로 돌아갑니다. 그 전에 픽업 영웅이 나와도 게이지는 줄지 않습니다. 교대해도 게이지는 이어집니다.</p>
      {detail && <HeroSheet id={detail} onClose={() => setDetail(null)} />}
    </div>
  );
}
