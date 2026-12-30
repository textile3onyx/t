import { TierBadge } from '../ui/TierBadge';
import { cpTierIndex } from '@/data/tiers';
import { getHero, LEADER_ID } from '@/data/heroes';
import { lookFromKey } from '@/data/skins';
import { userProfile } from '@/engine/world';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { useFormat } from '../ui/bits';
import { HeroArt, HeroPortrait } from '../ui/HeroPortrait';
import { Sheet } from '../ui/Sheet';
import { Stars } from '../ui/bits';

/** 채팅에서 누른 유저의 9칸 진형과 외형을 엿본다. */
export function PeekSheet() {
  const peek = useUi((s) => s.peek);
  const born = useGame((s) => s.born);
  const f = useFormat();
  const p = peek ? userProfile(Number(peek.id), born) : null;
  if (!p) return null;
  const close = () => useUi.setState({ peek: null });
  const el = lookFromKey(getHero(LEADER_ID).look, p.look);
  return (
    <Sheet title={p.user.name} onClose={close}>
      <div className="flex items-stretch gap-3">
        <div className="relative grid w-[132px] shrink-0 place-items-end overflow-hidden rounded-xl" style={{ background: `radial-gradient(circle at 50% 40%, ${el.glow ?? el.capeTrim ?? '#c86a3a'}55, transparent 66%), linear-gradient(180deg, #3a2030, #150f17)` }}>
          <HeroArt id={LEADER_ID} full look={p.look} className="h-[140px] w-full object-contain" />
        </div>
        <dl className="flex min-w-0 flex-1 flex-col justify-between rounded-xl bg-soot-800 px-3.5 py-2.5 text-sm">
          {[['칭호', p.user.title], ['레벨', `Lv.${p.level}`], ['진행', `스테이지 ${p.stage}`]].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2"><dt className="shrink-0 text-bone-dim">{k}</dt><dd className="truncate font-bold">{v}</dd></div>
          ))}
          <div className="flex items-center justify-between gap-2">
            <dt className="shrink-0 text-bone-dim">전투력</dt>
            <dd className="flex items-center gap-1.5 font-display text-lg font-extrabold text-[#ffdca8]"><TierBadge tier={cpTierIndex(p.cp)} size={20} />{f(p.cp)}</dd>
          </div>
        </dl>
      </div>
      <h3 className="mt-4 mb-2 text-sm font-bold">진형</h3>
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: 9 }, (_, cell) => {
          const m = p.deck.find((d) => d.cell === cell);
          return (
            <div key={cell} className="flex h-[84px] flex-col items-center justify-center gap-1 rounded-xl bg-soot-950 text-xs">
              {m ? (
                <>
                  <HeroPortrait id={m.id} look={m.id === LEADER_ID ? p.look : undefined} className="size-11" />
                  <span className="max-w-full truncate px-1 leading-none font-bold">{m.id === LEADER_ID ? p.user.name : getHero(m.id).name}</span>
                  {m.id !== LEADER_ID && <Stars star={m.star} size={9} />}
                </>
              ) : null}
            </div>
          );
        })}
      </div>
      <p className="mt-2 flex justify-between px-1 text-xs text-bone-mute"><span>후열</span><span>중열</span><span>전열</span></p>
    </Sheet>
  );
}
