import { enhanceMult, gradeOf, PARTS, subMods, type Equip, type PartId } from '@/data/equipment';
import { MOD_KEYS, MOD_LABEL, type ModKey } from '@/data/mods';
import { formatPercent } from '@/lib/format';
import { PartIcon } from '../ui/GameIcon';
import { Delta, Num } from '../ui/bits';

export type FlatKey = 'atk' | 'hp' | 'def';
export const FLAT: { key: FlatKey; label: string }[] = [
  { key: 'atk', label: '공격력' },
  { key: 'hp', label: '생명력' },
  { key: 'def', label: '방어력' },
];

export function EquipFace({ item, part, className = 'size-14', iconSize = 28 }: { item?: Equip | undefined; part: PartId; className?: string; iconSize?: number | string }) {
  const grade = item ? gradeOf(item.grade) : null;
  return (
    <span
      className={`relative grid shrink-0 place-items-center rounded-[10px] ${className}`}
      style={
        grade
          ? { background: `linear-gradient(160deg, ${grade.color}55, ${grade.deep} 55%, #140f16)`, boxShadow: `inset 0 0 0 2px ${grade.color}` }
          : { background: '#141017', boxShadow: 'inset 0 0 0 1px #3b303c' }
      }
    >
      <PartIcon part={part} size={iconSize} color={grade ? '#f7efe2' : '#7d6f7c'} dim={!item} />
    </span>
  );
}

/** 장비를 바꿨을 때의 능력치 비교표. before가 없으면 빈 부위와 비교한다. */
export function CompareTable({ before, after, enhance }: { before?: Equip | undefined; after: Equip; enhance: number }) {
  const mult = enhanceMult(enhance);
  const old = subMods(before);
  const next = subMods(after);
  const subs = MOD_KEYS.filter((k) => (old[k] ?? 0) !== 0 || (next[k] ?? 0) !== 0);
  const flats = FLAT.filter(({ key }) => after[key] > 0 || (before?.[key] ?? 0) > 0);
  return (
    <table className="w-full text-sm">
      <thead className="text-xs text-bone-mute">
        <tr>
          <th className="py-1 text-left font-semibold">능력치</th>
          <th className="py-1 text-right font-semibold">현재</th>
          <th className="py-1 text-right font-semibold">새 장비</th>
          <th className="w-[84px] py-1 text-right font-semibold">변화</th>
        </tr>
      </thead>
      <tbody>
        {flats.map(({ key, label }) => (
          <tr key={key} className="border-t border-soot-700">
            <th className="py-1.5 text-left font-semibold">{label}</th>
            <td className="text-right text-bone-dim"><Num value={(before?.[key] ?? 0) * mult} /></td>
            <td className="text-right font-bold"><Num value={after[key] * mult} /></td>
            <td className="text-right"><Delta value={(after[key] - (before?.[key] ?? 0)) * mult} /></td>
          </tr>
        ))}
        {subs.map((key: ModKey) => (
          <tr key={key} className="border-t border-soot-700">
            <th className="py-1.5 text-left font-medium text-bone-dim">{MOD_LABEL[key]}</th>
            <td className="text-right text-bone-dim">{old[key] ? formatPercent(old[key]) : '-'}</td>
            <td className="text-right font-bold">{next[key] ? formatPercent(next[key]) : '-'}</td>
            <td className="text-right"><Delta value={(next[key] ?? 0) - (old[key] ?? 0)} percent /></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function equipTitle(item: Equip) {
  const grade = gradeOf(item.grade);
  return (
    <>
      <span style={{ color: grade.color }}>{item.name}</span>
      <span className="ml-2 font-sans text-xs font-semibold text-bone-mute">
        {grade.name} {PARTS[item.part].name} · Lv.{item.level}
      </span>
    </>
  );
}
