import { House, Lock, Sparkles, Store, Swords, TrendingUp, Users, type LucideIcon } from 'lucide-react';
import { FEATURE_MAP, TAB_FEATURE, unlockText, type TabId } from '@/data/features';
import { stageLabel } from '@/data/stages';
import { ALERTS } from '@/engine/progress';
import { openTab } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { RedDot } from './ui/bits';

const ITEMS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: 'forge', label: '홈', icon: House },
  { id: 'party', label: '영웅', icon: Users },
  { id: 'growth', label: '성장', icon: TrendingUp },
  { id: 'summon', label: '소환', icon: Sparkles },
  { id: 'field', label: '전장', icon: Swords },
  { id: 'shop', label: '상점', icon: Store },
];

function NavItem({ item }: { item: (typeof ITEMS)[number] }) {
  const feature = TAB_FEATURE[item.id];
  const open = useGame((s) => feature === null || s.unlocked.includes(feature));
  const active = useUi((s) => s.tab === item.id) && open;
  const alert = useGame((s) => open && ALERTS[item.id](s));
  const def = feature ? FEATURE_MAP.get(feature) : undefined;
  const need = stageLabel(def?.stage ?? 1);
  const Icon = open ? item.icon : Lock;
  return (
    <button
      type="button"
      data-tour={`nav-${item.id}`}
      aria-current={active ? 'page' : undefined}
      aria-label={open ? item.label : `${item.label} 잠김, ${def ? unlockText(def) : ''} 시 해금`}
      onClick={() => {
        if (openTab(item.id)) play('tap');
      }}
      className={`relative flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 transition-colors duration-150 [@media(max-height:700px)]:h-[52px] [@media(max-height:700px)]:gap-0.5 ${active ? 'text-[#ffd9b0]' : open ? 'text-bone-mute hover:text-bone' : 'text-[#536499]'}`}
    >
      <span className={`grid h-8 w-12 place-items-center rounded-full transition-colors duration-150 [@media(max-height:700px)]:h-7 ${active ? 'bg-ember-deep text-white' : ''}`}>
        <Icon size={open ? 21 : 17} strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
      </span>
      <span className="text-xs leading-none font-bold">{open ? item.label : `${item.label} ${need}`}</span>
      {alert && !active && <RedDot className="top-1.5 left-[calc(50%+10px)]" />}
    </button>
  );
}

export function BottomNav() {
  return (
    <nav aria-label="메뉴" className="pb-safe z-10 flex shrink-0 bg-soot-850 shadow-[0_-2px_10px_rgba(0,0,0,0.45)]">
      {ITEMS.map((item) => (
        <NavItem key={item.id} item={item} />
      ))}
    </nav>
  );
}
