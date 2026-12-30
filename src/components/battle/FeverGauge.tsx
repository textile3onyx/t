import { Flame } from 'lucide-react';
import { FEVER } from '@/data/fever';
import { battleController } from '@/engine/battleController';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';

/** 전투 화면 아래 가장자리의 잿불 폭주 게이지. 자동을 끄면 가득 찼을 때 눌러서 터뜨린다. */
export function FeverGauge() {
  const heat = useUi((s) => s.hud.fever);
  const raging = useUi((s) => s.hud.raging);
  const auto = useGame((s) => s.settings.autoFever);
  if (heat < 0) return null;
  const full = heat >= 1 && !raging;
  const label = raging ? `잿불 폭주 ${Math.ceil(heat * FEVER.time)}초` : full && !auto ? '눌러서 폭주!' : '잿불 폭주';
  return (
    <button
      type="button"
      disabled={!full}
      onClick={() => battleController.ignite()}
      aria-label={raging ? '잿불 폭주 중' : full ? '잿불 폭주 터뜨리기' : `잿불 폭주 게이지 ${Math.floor(heat * 100)}%`}
      className={`absolute right-[52px] bottom-0 left-[52px] flex h-6 items-end pb-1 ${full && !auto ? 'animate-retry rounded-full' : ''}`}
    >
      <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-black/70 shadow-[inset_0_0_0_1px_rgba(255,190,120,0.28)]">
        <span
          className={`absolute inset-y-0 left-0 rounded-full transition-[width] duration-150 ${raging || full ? 'fever-hot' : ''}`}
          style={{ width: `${heat * 100}%`, background: raging || full ? undefined : 'linear-gradient(90deg, #8a2410, #e8622a 70%, #ffc65a)' }}
        />
        <span className="absolute inset-0 flex items-center justify-center gap-1 text-[10px] leading-none font-extrabold text-white [text-shadow:0_0_3px_#000,0_1px_2px_#000]">
          <Flame size={10} fill="currentColor" className={raging || full ? 'text-[#ffe9a0]' : 'text-[#ffb35c]'} aria-hidden="true" />
          {label}
        </span>
      </span>
    </button>
  );
}
