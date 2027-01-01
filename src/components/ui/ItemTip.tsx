import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { play } from '@/core/sound';
import { ITEMS, type ItemId } from '@/data/items';
import { mix } from '@/lib/color';
import { useGame, type GameState } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { PixelIcon } from './PixelIcon';
import { Num } from './bits';

/** 지금 가진 수. 던전 열쇠는 던전마다 따로라서, 경험치는 상단 막대가 있어서 적지 않는다. */
const HELD: Partial<Record<ItemId, (s: GameState) => number>> = {
  gold: (s) => s.gold, dia: (s) => s.dia, box: (s) => s.box, ticket: (s) => s.ticket, stone: (s) => s.stone, scroll: (s) => s.scroll,
  memory: (s) => s.memory, haste: (s) => s.haste, guildCoin: (s) => s.guild.coin, pickup: (s) => s.pickup, duel: (s) => s.coin,
  essence: (s) => s.essence, mileage: (s) => s.mileage, crate: (s) => s.market.crates, pickSR: (s) => s.picks.SR, pickSSR: (s) => s.picks.SSR, pickUR: (s) => s.picks.UR,
};

const PRESSABLE = 'button, a, input, label, [role="button"]';
/** 손가락으로 누르고 있으면 이만큼 뒤에, 짧게 누르면 뗄 때 뜬다 */
const HOLD_MS = 300;
const TOUCH_STAY_MS = 4000;
/** 이보다 많이 움직이면 누른 것이 아니라 스크롤이다 */
const SLOP = 10;
const EDGE = 8;
const GAP = 8;

/** 아이콘이 하나뿐인 한 줄(아이콘과 수량)은 줄 전체를 그 아이콘으로 본다. 작은 아이콘을 정확히 짚지 않아도 된다. */
function lineIcon(el: Element | null): Element | null {
  if (!el || el.getBoundingClientRect().height > 48) return null;
  const icons = el.querySelectorAll(':scope > [data-item]');
  return icons.length === 1 ? (icons[0] ?? null) : null;
}

function iconAt(target: EventTarget | null): Element | null {
  if (!(target instanceof Element)) return null;
  return target.closest('[data-item]') ?? lineIcon(target) ?? lineIcon(target.parentElement);
}

interface Tip {
  id: ItemId;
  icon: Element;
}

/**
 * 재화 아이콘이 무엇인지 알려 주는 아이템 카드. `GameIcon`이 다는 `data-item`을 찾아 화면에 하나만 띄운다.
 * 마우스는 올리면, 손가락은 누르면 뜬다. 버튼 안의 아이콘을 손가락으로 누르면 버튼이 우선이다.
 */
export function ItemTip() {
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    let shown: Element | null = null;
    let press: { icon: Element; x: number; y: number } | null = null;
    let hold = 0;
    let stay = 0;

    const hide = () => {
      clearTimeout(stay);
      if (!shown) return;
      shown = null;
      setTip(null);
    };
    const show = (icon: Element) => {
      clearTimeout(stay);
      shown = icon;
      setTip({ id: icon.getAttribute('data-item') as ItemId, icon });
    };
    const drop = () => {
      clearTimeout(hold);
      press = null;
    };
    const showTouch = () => {
      if (!press) return;
      show(press.icon);
      play('tap');
      stay = window.setTimeout(hide, TOUCH_STAY_MS);
      drop();
    };

    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const icon = iconAt(e.target);
      if (icon === shown) return;
      if (icon) show(icon);
      else hide();
    };
    const down = (e: PointerEvent) => {
      const icon = iconAt(e.target);
      const inButton = !!icon?.closest(PRESSABLE);
      if (e.pointerType !== 'touch') {
        if (!icon || inButton) hide();
        return;
      }
      const again = icon !== null && icon === shown;
      hide();
      drop();
      if (!icon || inButton || again) return;
      press = { icon, x: e.clientX, y: e.clientY };
      hold = window.setTimeout(showTouch, HOLD_MS);
    };
    const move = (e: PointerEvent) => {
      if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > SLOP) drop();
    };
    const leave = () => {
      drop();
      hide();
    };
    // 손가락은 뗄 때마다 화면을 벗어난 것으로 알려 온다. 마우스가 창 밖으로 나갈 때만 닫는다.
    const exit = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') leave();
    };
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') hide();
    };
    // 그림을 길게 누를 때 뜨는 브라우저의 이미지 메뉴를 막는다.
    const menu = (e: Event) => {
      if (press || (shown && iconAt(e.target) === shown)) e.preventDefault();
    };

    document.addEventListener('pointerover', over);
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointermove', move);
    document.addEventListener('pointerup', showTouch);
    document.addEventListener('pointercancel', drop);
    document.addEventListener('scroll', leave, true);
    document.addEventListener('keydown', key);
    document.addEventListener('contextmenu', menu);
    document.documentElement.addEventListener('pointerleave', exit);
    // 탭이나 창이 바뀌면 가리키던 아이콘이 사라진다.
    const unwatch = useUi.subscribe((s, p) => {
      if (s.tab !== p.tab || s.sheet !== p.sheet) leave();
    });
    return () => {
      leave();
      unwatch();
      document.removeEventListener('pointerover', over);
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointermove', move);
      document.removeEventListener('pointerup', showTouch);
      document.removeEventListener('pointercancel', drop);
      document.removeEventListener('scroll', leave, true);
      document.removeEventListener('keydown', key);
      document.removeEventListener('contextmenu', menu);
      document.documentElement.removeEventListener('pointerleave', exit);
    };
  }, []);

  return tip && <ItemCard key={tip.id} tip={tip} />;
}

/** 홈의 장비 칸과 창의 틀을 그대로 쓴다: 금테 처마, 아이템 색 칸에 담긴 도트 그림, 명조 이름. */
function ItemCard({ tip }: { tip: Tip }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number; tail: number; below: boolean } | null>(null);
  const held = useGame((s) => HELD[tip.id]?.(s));
  const item = ITEMS[tip.id];

  // 손가락에 가리지 않게 아이콘 위에 놓고, 위가 좁으면 아래로 내린다. 휴대폰 틀 밖으로 나가지 않는다.
  useLayoutEffect(() => {
    const el = box.current;
    const frame = el?.offsetParent?.getBoundingClientRect();
    if (!el || !frame) return;
    const icon = tip.icon.getBoundingClientRect();
    const center = icon.left + icon.width / 2 - frame.left;
    const left = Math.max(EDGE, Math.min(frame.width - el.offsetWidth - EDGE, center - el.offsetWidth / 2));
    const above = icon.top - frame.top - GAP - el.offsetHeight;
    const below = above < EDGE;
    setAt({ left, top: below ? icon.bottom - frame.top + GAP : above, tail: Math.max(18, Math.min(el.offsetWidth - 18, center - left)), below });
  }, [tip]);

  return (
    <div
      ref={box}
      role="tooltip"
      className={`oriental-card eaves pointer-events-none absolute z-[52] w-[272px] !rounded-xl !border-brass p-3 text-left !shadow-[0_10px_26px_rgba(0,0,0,0.75)] ${at ? 'animate-pop' : 'invisible'}`}
      style={at ? { left: at.left, top: at.top, transformOrigin: `${at.tail}px ${at.below ? '0' : '100%'}` } : { left: 0, top: 0 }}
    >
      {at && (
        <span
          className={`absolute size-3 -translate-x-1/2 rotate-45 border-brass ${at.below ? '-top-[7px] border-t-2 border-l-2 bg-[#151e38]' : '-bottom-[7px] border-r border-b bg-[#0e1428]'}`}
          style={{ left: at.tail }}
          aria-hidden="true"
        />
      )}
      <div className="flex items-center gap-3">
        <span
          className="grid size-16 shrink-0 place-items-center rounded-[10px]"
          style={{ background: `linear-gradient(160deg, ${item.color}55, ${mix(item.color, '#0b0f1a', 0.78)} 55%, #0b0f1a)`, boxShadow: `inset 0 0 0 2px ${item.color}` }}
        >
          <PixelIcon name={tip.id} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-[19px] leading-tight font-extrabold" style={{ color: item.color }}>{item.name}</p>
          {held !== undefined && (
            <p className="mt-1.5 flex h-6 items-center justify-between rounded-lg bg-soot-950 px-2 text-xs text-bone-mute">
              보유 <b className="text-[13px] text-bone"><Num value={held} /></b>
            </p>
          )}
        </div>
      </div>
      <p className="mt-2.5 text-[13px] leading-snug font-semibold break-keep text-bone">{item.use}</p>
      {item.from.length > 0 && (
        <div className="mt-2.5 border-t border-soot-700 pt-2">
          <p className="text-xs leading-none font-bold text-brass">얻는 곳</p>
          <ul className="mt-1.5 flex flex-wrap gap-1">
            {item.from.map((place) => (
              <li key={place} className="rounded-md border border-soot-700 bg-soot-800 px-1.5 py-0.5 text-xs font-semibold text-bone-dim">{place}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
