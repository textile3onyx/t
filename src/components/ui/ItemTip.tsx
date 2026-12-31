import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ITEMS, type ItemId } from '@/data/items';
import { useGame, type GameState } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { GameIcon } from './GameIcon';
import { Num } from './bits';

/** 지금 가진 수. 던전 열쇠는 던전마다 따로라서, 경험치는 상단 막대가 있어서 적지 않는다. */
const HELD: Partial<Record<ItemId, (s: GameState) => number>> = {
  gold: (s) => s.gold, dia: (s) => s.dia, box: (s) => s.box, ticket: (s) => s.ticket, stone: (s) => s.stone, scroll: (s) => s.scroll,
  memory: (s) => s.memory, haste: (s) => s.haste, guildCoin: (s) => s.guild.coin, pickup: (s) => s.pickup, duel: (s) => s.coin,
  essence: (s) => s.essence, mileage: (s) => s.mileage, pickSR: (s) => s.picks.SR, pickSSR: (s) => s.picks.SSR, pickUR: (s) => s.picks.UR,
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
 * 재화 아이콘의 이름과 쓰임을 알려 주는 말풍선. `GameIcon`이 다는 `data-item`을 찾아 화면에 하나만 띄운다.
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

  return tip && <Bubble key={tip.id} tip={tip} />;
}

function Bubble({ tip }: { tip: Tip }) {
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
    setAt({ left, top: below ? icon.bottom - frame.top + GAP : above, tail: Math.max(14, Math.min(el.offsetWidth - 14, center - left)), below });
  }, [tip]);

  return (
    <div
      ref={box}
      role="tooltip"
      className="pointer-events-none absolute z-[52] w-max max-w-[248px] animate-fade rounded-[10px] border border-brass bg-soot-900 px-3 py-2.5 text-left shadow-[0_8px_20px_rgba(0,0,0,0.65)]"
      style={at ? { left: at.left, top: at.top } : { left: 0, top: 0, visibility: 'hidden' }}
    >
      {at && (
        <span
          className={`absolute size-2.5 -translate-x-1/2 rotate-45 border-brass bg-soot-900 ${at.below ? '-top-[6px] border-t border-l' : '-bottom-[6px] border-r border-b'}`}
          style={{ left: at.tail }}
          aria-hidden="true"
        />
      )}
      <p className="flex items-center gap-2">
        <GameIcon name={tip.id} size={24} />
        <span className="text-[15px] leading-tight font-bold">{item.name}</span>
        {held !== undefined && <span className="ml-auto pl-3 text-xs whitespace-nowrap text-bone-mute">보유 <b className="text-gold"><Num value={held} /></b></span>}
      </p>
      <p className="mt-1.5 text-[13px] leading-snug text-bone">{item.use}</p>
      {item.from && <p className="mt-1 text-xs leading-snug text-bone-dim"><span className="text-patina">얻는 곳</span> {item.from}</p>}
    </div>
  );
}
