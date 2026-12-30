import { ChevronLeft, ChevronRight, Clapperboard, Timer, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { play } from '@/core/sound';
import { ADS, AD_SECONDS, AD_TICKETS, offerView } from '@/data/offers';
import { showGain } from '@/hooks/navigate';
import { useNow } from '@/hooks/useNow';
import { useQuiet } from '@/hooks/useQuiet';
import { countdown } from '@/lib/time';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Num } from '../ui/bits';
import { RewardTiles } from '../ui/rewardView';
import { Popup } from '../ui/Sheet';

/** 조건을 채운 순간 한 번 저절로 뜨고, 닫은 뒤에는 전투 화면의 아이콘으로 다시 연다. */
export function OfferPopup() {
  const open = useUi((s) => s.offer);
  const ad = useUi((s) => s.ad);
  const quiet = useQuiet();
  const fresh = useGame((s) => (s.celebrate.length === 0 && s.fame.pending.length === 0 ? s.offers.find((o) => !o.seen && o.until > Date.now())?.id : undefined));
  useEffect(() => {
    if (!fresh || !quiet || open || ad) return;
    // 앞선 창이 닫히자마자 겹쳐 뜨지 않게 숨을 고른다.
    const timer = setTimeout(() => {
      play('unlock');
      useUi.setState({ offer: fresh });
    }, 900);
    return () => clearTimeout(timer);
  }, [fresh, quiet, open, ad]);
  if (ad) return <AdOverlay key={ad} id={ad} />;
  return open ? <OfferCard key={open} id={open} /> : null;
}

function OfferCard({ id }: { id: string }) {
  const offers = useGame((s) => s.offers);
  const dia = useGame((s) => s.dia);
  const adsUsed = useGame((s) => s.adsUsed);
  const now = useNow();
  const view = offerView(id);
  const offer = offers.find((o) => o.id === id);
  const live = offers.filter((o) => o.until > now);
  const at = live.findIndex((o) => o.id === id);
  const close = () => useUi.setState({ offer: null });
  const gone = !view || !offer || offer.until <= now;
  useEffect(() => useGame.getState().seeOffer(id), [id]);
  useEffect(() => {
    if (!gone) return;
    useGame.getState().dropOffers();
    useUi.setState({ offer: null });
  }, [gone]);
  if (gone) return null;
  const { def, reward, value, price, rate } = view;
  const left = AD_TICKETS - adsUsed;
  const move = (step: number) => useUi.setState({ offer: live[(at + step + live.length) % live.length]?.id ?? null });
  return (
    <Popup label={`기간 한정 특가: ${def.name}`} onClose={close} glow={def.color}>
      <p className="flex items-center justify-center gap-1 text-[13px] font-extrabold text-[#ffdca8]"><Zap size={15} fill="currentColor" aria-hidden="true" />기간 한정 특가 보급</p>
      <p className="mt-1 font-display text-[23px] leading-tight font-extrabold" style={{ color: def.color }}>{def.name}</p>
      <p className="mt-1.5 text-[13px] leading-snug text-bone-dim">{def.line}</p>
      <div className="relative mt-4 rounded-2xl px-2 pt-6 pb-3" style={{ background: `linear-gradient(180deg, ${def.color}38, #1a1118 78%)`, boxShadow: `inset 0 0 0 1.5px ${def.color}88` }}>
        <span className="absolute -top-3 left-1/2 -translate-x-1/2 -rotate-2 rounded-lg bg-linear-to-b from-[#ffe27a] to-[#f08a1c] px-3 py-0.5 font-display text-lg leading-6 font-extrabold whitespace-nowrap text-[#4a1604] shadow-[0_3px_10px_rgba(0,0,0,0.5)]">{rate}% 효율!</span>
        <RewardTiles reward={reward} />
      </div>
      <p className="mt-2 text-xs text-bone-mute">상점에서 따로 사면 레드 다이아 <s className="text-bone-dim"><Num value={value} /></s></p>
      <p className="mt-2.5 flex items-center justify-center gap-1.5 text-sm font-bold text-blood"><Timer size={15} aria-hidden="true" /><span className="font-display text-lg leading-none">{countdown((offer.until - now) / 1000)}</span> 뒤 사라집니다</p>
      <div className="mt-3 flex flex-col gap-2">
        <Button
          size="lg" variant="primary" sfx={null} className="w-full" disabled={dia < price}
          onClick={() => {
            const got = useGame.getState().buyOffer(id, 'dia');
            if (showGain(got, def.name)) {
              play('buy');
              close();
            }
          }}
        >
          <GameIcon name="dia" size={18} />{dia < price ? <><Num value={price} /> (부족)</> : <><Num value={price} />로 구매</>}
        </Button>
        <Button size="lg" className="w-full" disabled={left < 1} onClick={() => useUi.setState({ offer: null, ad: id })}>
          <Clapperboard size={17} className="text-patina" aria-hidden="true" />{left < 1 ? '오늘의 광고 티켓을 모두 썼습니다' : <>광고 보고 무료로 받기 <span className="text-xs text-bone-dim">오늘 {left}장</span></>}
        </Button>
        <div className="flex items-center justify-between">
          {live.length > 1 ? <button type="button" aria-label="이전 특가" onClick={() => move(-1)} className="grid size-10 place-items-center rounded-full text-bone-dim hover:bg-soot-700"><ChevronLeft size={20} /></button> : <span className="size-10" />}
          <button type="button" onClick={close} className="h-10 rounded-lg px-4 text-sm font-semibold text-bone-dim hover:bg-soot-700 hover:text-bone">나중에 보기</button>
          {live.length > 1 ? <button type="button" aria-label="다음 특가" onClick={() => move(1)} className="grid size-10 place-items-center rounded-full text-bone-dim hover:bg-soot-700"><ChevronRight size={20} /></button> : <span className="size-10" />}
        </div>
      </div>
    </Popup>
  );
}

/** 3초짜리 가상 광고. 게임 속 가게가 나오고, 끝나면 건너뛰기로 물자를 받는다. */
function AdOverlay({ id }: { id: string }) {
  const [ad] = useState(() => ADS[Math.floor(Math.random() * ADS.length)] ?? ADS[0]);
  const [left, setLeft] = useState<number>(AD_SECONDS);
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(timer);
  }, [left]);
  const root = document.getElementById('overlay-root');
  if (!root) return null;
  const finish = () => {
    const got = useGame.getState().buyOffer(id, 'ad');
    useUi.setState({ ad: null });
    if (!showGain(got, offerView(id)?.def.name)) useUi.getState().toast('특가 시간이 끝났습니다.', 'bad');
  };
  return createPortal(
    <div className="pointer-events-auto absolute inset-0 isolate flex animate-fade flex-col bg-[#efe2c4] text-[#2a1a12]" role="dialog" aria-modal="true" aria-label="가상 광고">
      <div className="flex items-center justify-between px-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))]">
        <span className="rounded bg-[#2a1a12] px-2 py-1 text-xs font-bold text-[#efe2c4]">가상 광고</span>
        <button type="button" disabled={left > 0} onClick={finish} className="h-10 rounded-full bg-[#2a1a12] px-4 text-sm font-bold text-[#efe2c4] disabled:opacity-60">
          {left > 0 ? `${left}초 뒤 건너뛰기` : 'SKIP >> 보상 받기'}
        </button>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
        <svg viewBox="0 0 120 96" className="w-[220px] animate-pop" aria-hidden="true">
          <path d="M16 42h88v48H16Z" fill="#b5763c" stroke="#2a1a12" strokeWidth="3" />
          <path d="M8 42 20 16h80l12 26Z" fill="#c23d1c" stroke="#2a1a12" strokeWidth="3" strokeLinejoin="round" />
          {[0, 1, 2, 3].map((i) => <path key={i} d={`M${24 + i * 22} 16h9l${i * 2 - 2} 26h-11Z`} fill="#f7ead0" opacity="0.85" />)}
          <path d="M50 90V60h20v30Z" fill="#4a2a18" stroke="#2a1a12" strokeWidth="3" />
          <circle cx="32" cy="62" r="8" fill="#ffd76a" stroke="#2a1a12" strokeWidth="3" />
          <circle cx="88" cy="62" r="8" fill="#ffd76a" stroke="#2a1a12" strokeWidth="3" />
        </svg>
        <p className="mt-6 font-display text-[34px] leading-tight font-extrabold">{ad?.title}</p>
        <p className="mt-3 text-lg leading-snug font-semibold [text-wrap:balance]">{ad?.line}</p>
        <p className="mt-4 text-sm text-[#6a5038]">{ad?.tag}</p>
      </div>
      <div className="h-1.5 bg-[#d3bf96]"><div className="h-full bg-[#c23d1c] transition-[width] duration-1000 ease-linear" style={{ width: `${((AD_SECONDS - left) / AD_SECONDS) * 100}%` }} /></div>
    </div>,
    root,
  );
}
