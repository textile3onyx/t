import { ChartColumn, ChevronDown, ChevronUp, ClipboardList, Gift, Moon, Music, Music2, Shield, Sparkles, Trophy, Type, Volume2, VolumeX, type LucideIcon } from 'lucide-react';
import type { FeatureId } from '@/data/features';
import { ALERTS } from '@/engine/progress';
import { openSheet } from '@/hooks/navigate';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { DamageTextMode } from '@/store/types';
import { useUi, type SheetId } from '@/store/uiStore';
import { EventIcon } from '../event/EventIcon';
import { OfferIcon } from '../offer/OfferIcon';
import { RedDot } from '../ui/bits';

type MenuId = 'quest' | 'achievement' | 'benefit' | 'guild';
const MENU: { id: MenuId & SheetId; label: string; icon: LucideIcon; color: string; need: FeatureId }[] = [
  { id: 'quest', label: '임무', icon: ClipboardList, color: '#ffb35c', need: 'menu' },
  { id: 'achievement', label: '업적', icon: Trophy, color: '#ffc940', need: 'menu' },
  { id: 'benefit', label: '혜택', icon: Gift, color: '#2ce6d8', need: 'menu' },
  { id: 'guild', label: '문파', icon: Shield, color: '#8fc3ff', need: 'guild' },
];

/** 도트 화면 위의 단추는 모서리를 둥글리지 않는다. */
export const PILL = 'relative flex h-[34px] w-[42px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-[3px] bg-soot-950/75 text-[11px] leading-none font-bold shadow-[inset_0_0_0_1px_rgba(255,240,220,0.12)] [@media(max-height:700px)]:h-[27px] [@media(max-height:700px)]:gap-px [@media(max-height:700px)]:text-[10px] [@media(max-height:700px)]:[&>svg]:size-[13px]';
const COLUMN = 'absolute top-[44px] flex flex-col gap-1 [@media(max-height:700px)]:gap-[3px]';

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
      <Icon size={16} color={item.color} aria-hidden="true" />
      {item.label}
      {alert && <RedDot className="-top-0.5 -right-0.5" />}
    </button>
  );
}

/** 전투 화면 왼쪽의 아이콘 열. 1-10을 클리어하면 나타나고, 2-5부터 문파가 붙는다. 특가는 열려 있을 때만 맨 아래에 불이 들어온다. */
export function SideMenu() {
  const unlocked = useGame((s) => s.unlocked);
  return (
    <nav aria-label="숙제와 보상" className={`${COLUMN} left-1.5`}>
      {MENU.filter((m) => unlocked.includes(m.need)).map((m) => <MenuButton key={m.id} item={m} />)}
      <OfferIcon />
    </nav>
  );
}

const TEXT_NEXT: Record<DamageTextMode, DamageTextMode> = { all: 'crit', crit: 'off', off: 'all' };
export const TEXT_LABEL: Record<DamageTextMode, string> = { all: '전체', crit: '치명', off: 'OFF' };

/** 접어 둔 옵션: 이펙트, 데미지 텍스트, 효과음, 배경음악. 설정 창과 같은 값을 바꾼다. */
function Options() {
  const effects = useGame((s) => s.settings.effects);
  const text = useGame((s) => s.settings.damageText);
  const sound = useGame((s) => s.settings.sound);
  const music = useGame((s) => s.settings.music);
  const set = useGame((s) => s.setSettings);
  return (
    <>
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
        <Sparkles size={15} className={effects ? 'text-ember' : ''} aria-hidden="true" />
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
        <Type size={15} className={text === 'all' ? 'text-ember' : text === 'crit' ? 'text-gold' : ''} aria-hidden="true" />
        {TEXT_LABEL[text]}
      </button>
      <button
        type="button"
        aria-pressed={sound}
        aria-label={`효과음 ${sound ? '켜짐' : '꺼짐'}`}
        onClick={() => {
          set({ sound: !sound });
          play('tap');
        }}
        className={`${PILL} ${sound ? 'text-bone' : 'text-bone-mute'}`}
      >
        {sound ? <Volume2 size={15} className="text-ember" aria-hidden="true" /> : <VolumeX size={15} aria-hidden="true" />}
        {sound ? '효과음' : '효과음 끔'}
      </button>
      <button
        type="button"
        aria-pressed={music}
        aria-label={`배경음악 ${music ? '켜짐' : '꺼짐'}`}
        onClick={() => {
          play('tap');
          set({ music: !music });
        }}
        className={`${PILL} ${music ? 'text-bone' : 'text-bone-mute'}`}
      >
        {music ? <Music size={15} className="text-ember" aria-hidden="true" /> : <Music2 size={15} aria-hidden="true" />}
        {music ? '음악' : '음악 끔'}
      </button>
    </>
  );
}

/** 전투 화면 오른쪽: DPS와 절전만 늘 보이고, 나머지 토글은 [옵션]을 눌러야 옆으로 펼쳐진다. 맨 아래에 이벤트가 붙는다. */
export function QuickToggles() {
  const open = useUi((s) => s.optionsOpen);
  const meter = useUi((s) => s.meterOn);
  return (
    <div className={`${COLUMN} right-1.5 z-[2] items-end`}>
      <div role="group" aria-label="전투 화면 옵션" className="contents">
        <div className="flex items-start gap-1">
          {open && <div className="flex animate-fade gap-1" id="battle-options"><Options /></div>}
          <button
            type="button"
            aria-expanded={open}
            aria-controls="battle-options"
            onClick={() => {
              play('tap');
              useUi.setState({ optionsOpen: !open });
            }}
            className={`${PILL} !h-[22px] !flex-row !gap-px ${open ? 'text-ember' : 'text-bone'}`}
          >
            {open ? <ChevronUp size={12} aria-hidden="true" /> : <ChevronDown size={12} aria-hidden="true" />}옵션
          </button>
        </div>
        <button
          type="button"
          aria-pressed={meter}
          aria-label={`실시간 피해량 ${meter ? '닫기' : '보기'}`}
          onClick={() => {
            play('tap');
            useUi.setState({ meterOn: !meter });
          }}
          className={`${PILL} ${meter ? '!bg-ember-deep/90 text-white' : 'text-bone'}`}
        >
          <ChartColumn size={15} className={meter ? '' : 'text-patina'} aria-hidden="true" />
          DPS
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
          <Moon size={15} className="text-[#9fc3ff]" aria-hidden="true" />
          절전
        </button>
      </div>
      <EventIcon />
    </div>
  );
}
