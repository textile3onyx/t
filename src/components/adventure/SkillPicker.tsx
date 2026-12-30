import { ADV_RARITY, ADV_SKILL_MAP } from '@/data/advSkills';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { AdventureRun } from '@/engine/adventure';
import { Sheet } from '../ui/Sheet';
import { ADV_SKILL_ICON } from '../ui/iconMaps';

const REASON = { level: '모험 레벨 상승', gift: '뜻밖의 가르침', boss: '문지기의 유산' } as const;

export function SkillPicker({ run, reason, options }: { run: AdventureRun; reason: keyof typeof REASON; options: string[] }) {
  const pick = useGame((s) => s.adventurePick);
  return (
    <Sheet title={`${REASON[reason]}: 기술 하나를 고르세요`} onClose={() => undefined} dismissible={false}>
      <div className="grid grid-cols-3 gap-2 pb-2">
        {options.map((id, i) => {
          const def = ADV_SKILL_MAP.get(id);
          if (!def) return null;
          const r = ADV_RARITY[def.rarity];
          const Icon = ADV_SKILL_ICON[def.icon];
          const have = run.skills[id] ?? 0;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                play(def.rarity === 'legend' || def.rarity === 'mythic' ? 'jackpotSR' : 'level');
                pick(id);
              }}
              className="flex min-h-[204px] animate-pop flex-col items-center rounded-xl px-2 pt-2 pb-3 text-center transition-[filter,transform] duration-150 hover:brightness-125 active:scale-[0.98]"
              style={{ background: `linear-gradient(180deg, ${r.deep}, #1a141b 88%)`, boxShadow: `inset 0 0 0 2px ${r.color}`, animationDelay: `${i * 70}ms`, animationFillMode: 'backwards' }}
            >
              <span className="text-xs font-extrabold" style={{ color: r.color }}>{r.name}</span>
              <span className="mt-2 grid size-14 place-items-center rounded-full" style={{ background: `radial-gradient(circle, ${r.color}55, transparent 72%)`, color: r.color }}>
                <Icon size={30} aria-hidden="true" />
              </span>
              <span className="mt-1.5 font-display text-[15px] leading-tight font-bold">{def.name}</span>
              <span className="mt-1.5 text-[13px] leading-snug text-bone-dim">{def.desc}</span>
              <span className="mt-auto pt-2 text-xs font-semibold" style={{ color: have > 0 ? r.color : '#9d8f8c' }}>
                {have > 0 ? `${have} → ${have + 1} / ${def.max}중첩` : '새 기술'}
              </span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}
