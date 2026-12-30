import { ADV_RARITY, ADV_SKILL_MAP } from '@/data/advSkills';
import type { ModKey } from '@/data/mods';
import type { AdventureRun } from '@/engine/adventure';
import { modText } from '../hero/heroBits';
import { Sheet } from '../ui/Sheet';
import { ADV_SKILL_ICON } from '../ui/iconMaps';

export function BuildSheet({ run, onClose }: { run: AdventureRun; onClose: () => void }) {
  const skills = Object.entries(run.skills);
  const boons = (Object.keys(run.boons) as ModKey[]).filter((k) => Math.abs(run.boons[k] ?? 0) > 0.0001);
  return (
    <Sheet title="이번 모험의 기술" onClose={onClose}>
      {skills.length === 0 && <p className="text-sm text-bone-dim">아직 배운 기술이 없습니다. 모험 레벨이 오를 때마다 하나씩 고릅니다.</p>}
      <ul className="space-y-1.5">
        {skills.map(([id, stacks]) => {
          const def = ADV_SKILL_MAP.get(id);
          if (!def) return null;
          const r = ADV_RARITY[def.rarity];
          const Icon = ADV_SKILL_ICON[def.icon];
          return (
            <li key={id} className="flex items-center gap-3 rounded-xl bg-soot-800 px-3 py-2">
              <Icon size={22} style={{ color: r.color }} aria-hidden="true" className="shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold" style={{ color: r.color }}>{def.name}</p>
                <p className="text-[13px] text-bone-dim">{def.desc}</p>
              </div>
              <span className="shrink-0 text-[13px] font-bold">{stacks}/{def.max}</span>
            </li>
          );
        })}
      </ul>
      {boons.length > 0 && (
        <>
          <h3 className="mt-4 text-sm font-bold">사건으로 얻은 효과</h3>
          <p className="mt-1 text-sm text-bone-dim">{boons.map((k) => modText(k, run.boons[k] ?? 0).replace('+-', '-')).join(', ')}</p>
        </>
      )}
    </Sheet>
  );
}
