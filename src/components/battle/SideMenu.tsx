import { CalendarCheck, ClipboardList, Moon, Sparkles, Ticket, Trophy, Type, Volume2, VolumeX, type LucideIcon } from 'lucide-react';
import { ALERTS } from '@/engine/progress';
import { openSheet } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { DamageTextMode } from '@/store/types';
import { useUi, type SheetId } from '@/store/uiStore';
import { RedDot } from '../ui/bits';

type MenuId = 'quest' | 'achievement' | 'pass' | 'attend';
const MENU: { id: MenuId & SheetId; label: string; icon: LucideIcon; color: string }[] = [
  { id: 'quest', label: '퀘스트', icon: ClipboardList, color: '#ffb35c' },
  { id: 'achievement', label: '업적', icon: Trophy, color: '#f3c55f' },
  { id: 'pass', label: '패스', icon: Ticket, color: '#c79bff' },
  { id: 'attend', label: '출석', icon: CalendarCheck, color: '#7fdcae' },
];

const PILL = 'relative flex min-h-0 w-[42px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[10px] bg-soot-950/72 text-[11px] leading-none font-bold';

function MenuButton({ item }: { item: (typeof MENU)[number] }) {
  const alert = useGame(ALERTS[item.id]);
  const Icon = item.icon;
  return (
    <button
      type="button"
      data-tour={`side-${item.id}`}
      onClick={() => {
        play('tap');
        openSheet(item.id);
      }}
      className={PILL}
    >
      <Icon size={17} color={item.color} aria-hidden="true" />
      {item.label}
      {alert && <RedDot className="-top-0.5 -right-0.5" />}
    </button>
  );
}

/** 전투 화면 왼쪽의 숙제 아이콘 열. 1-10을 클리어하면 나타난다. */
export function SideMenu() {
  const open = useGame((s) => s.unlocked.includes('menu'));
  if (!open) return null;
  return (
    <nav aria-label="숙제와 보상" className="absolute top-[50px] bottom-1.5 left-1.5 flex max-h-[186px] flex-col gap-1">
      {MENU.map((m) => <MenuButton key={m.id} item={m} />)}
    </nav>
  );
}

const TEXT_NEXT: Record<DamageTextMode, DamageTextMode> = { all: 'crit', crit: 'off', off: 'all' };
export const TEXT_LABEL: Record<DamageTextMode, string> = { all: '전체', crit: '치명', off: 'OFF' };

/** 전투 화면 오른쪽의 반투명 퀵 토글. 설정 창과 같은 값을 바꾼다. */
export function QuickToggles() {
  const effects = useGame((s) => s.settings.effects);
  const text = useGame((s) => s.settings.damageText);
  const sound = useGame((s) => s.settings.sound);
  const set = useGame((s) => s.setSettings);
  return (
    <div role="group" aria-label="전투 화면 옵션" className="absolute top-[50px] right-1.5 bottom-1.5 flex max-h-[186px] flex-col gap-1">
      <button
        type="button"
        aria-pressed={sound}
        aria-label={`사운드 ${sound ? '켜짐' : '꺼짐'}`}
        onClick={() => {
          set({ sound: !sound });
          play('tap');
        }}
        className={`${PILL} ${sound ? 'text-bone' : 'text-bone-mute'}`}
      >
        {sound ? <Volume2 size={16} className="text-ember" aria-hidden="true" /> : <VolumeX size={16} aria-hidden="true" />}
        {sound ? '소리' : '음소거'}
      </button>
      <button
        type="button"
        aria-pressed={effects}
        aria-label={`전투 이펙트 ${effects ? '켜짐' : '꺼짐'}`}
        onClick={() => {
          play('tap');
          set({ effects: !effects });
        }}
        className={`${PILL} ${effects ? 'text-bone' : 'text-bone-mute'}`}
      >
        <Sparkles size={16} className={effects ? 'text-ember' : ''} aria-hidden="true" />
        {effects ? 'FX ON' : 'FX OFF'}
      </button>
      <button
        type="button"
        aria-label={`데미지 텍스트 ${TEXT_LABEL[text]}`}
        onClick={() => {
          play('tap');
          set({ damageText: TEXT_NEXT[text] });
        }}
        className={`${PILL} ${text === 'off' ? 'text-bone-mute' : 'text-bone'}`}
      >
        <Type size={16} className={text === 'all' ? 'text-ember' : text === 'crit' ? 'text-gold' : ''} aria-hidden="true" />
        {TEXT_LABEL[text]}
      </button>
      <button
        type="button"
        aria-label="절전 모드 켜기"
        onClick={() => {
          play('tap');
          useUi.setState({ powerSave: true });
        }}
        className={`${PILL} text-bone`}
      >
        <Moon size={16} className="text-[#9fc3ff]" aria-hidden="true" />
        절전
      </button>
    </div>
  );
}
