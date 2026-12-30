import { Anvil, Castle, Compass, Sparkles, TrendingUp, Users, type LucideIcon } from 'lucide-react';
import { DUNGEON_IDS } from '@/data/dungeons';
import { GROWTH, GROWTH_IDS } from '@/data/growth';
import { MAX_STAR, STAR_COST } from '@/data/heroes';
import { SUMMON_COST_DIA } from '@/data/summon';
import { bulkCost } from '@/lib/math';
import { play } from '@/lib/sound';
import { useGame, type GameState } from '@/store/gameStore';
import { useUi, type TabId } from '@/store/uiStore';

const ITEMS: { id: TabId; label: string; icon: LucideIcon; alert: (s: GameState) => boolean }[] = [
  { id: 'forge', label: '단조', icon: Anvil, alert: (s) => s.pending !== null },
  { id: 'party', label: '편성', icon: Users, alert: (s) => s.presets.stage.heroes.includes(null) && Object.keys(s.heroes).length > s.presets.stage.heroes.filter(Boolean).length },
  { id: 'growth', label: '성장', icon: TrendingUp, alert: (s) => GROWTH_IDS.some((id) => s.gold >= bulkCost(GROWTH[id].cost, GROWTH[id].costGrowth, s.growth[id], 10)) },
  {
    id: 'summon', label: '소환', icon: Sparkles,
    alert: (s) =>
      s.ticket + Math.floor(s.dia / SUMMON_COST_DIA) >= 10 ||
      Object.values(s.heroes).some((h) => h.star < MAX_STAR && h.shards >= (STAR_COST[h.star - 1] ?? Infinity)),
  },
  { id: 'adventure', label: '모험', icon: Compass, alert: (s) => s.adventure.run !== null && s.adventure.run.status !== 'active' },
  { id: 'dungeon', label: '던전', icon: Castle, alert: (s) => DUNGEON_IDS.some((id) => s.dungeons[id].keys > 0) || !s.arena.dailyClaimed },
];

function NavItem({ item }: { item: (typeof ITEMS)[number] }) {
  const active = useUi((s) => s.tab === item.id);
  const alert = useGame(item.alert);
  const Icon = item.icon;
  return (
    <button
      type="button"
      aria-current={active ? 'page' : undefined}
      onClick={() => {
        play('tap');
        useUi.getState().setTab(item.id);
      }}
      className={`relative flex h-16 min-w-0 flex-1 flex-col items-center justify-center gap-1 transition-colors duration-150 ${active ? 'text-[#ffd9b0]' : 'text-bone-mute hover:text-bone'}`}
    >
      <span className={`grid h-8 w-12 place-items-center rounded-full transition-colors duration-150 ${active ? 'bg-ember-deep text-white' : ''}`}>
        <Icon size={21} strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
      </span>
      <span className="text-xs leading-none font-bold">{item.label}</span>
      {alert && !active && (
        <span className="absolute top-2 left-[calc(50%+10px)] size-2.5 rounded-full border-2 border-soot-850 bg-ember">
          <span className="sr-only">확인할 내용 있음</span>
        </span>
      )}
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
