import { CLASSES } from '@/data/classes';
import { ELEMENTS, type ElementId } from '@/data/elements';
import { getHero, RARITY, type Rarity } from '@/data/heroes';
import { MOD_LABEL, type ModKey, type Mods } from '@/data/mods';
import { lighten } from '@/lib/color';
import { formatPercent } from '@/lib/format';
import { CLASS_ICON } from '../ui/iconMaps';

export function RarityTag({ rarity }: { rarity: Rarity }) {
  const r = RARITY[rarity];
  return <span className="rounded px-1.5 py-0.5 text-xs leading-none font-extrabold" style={{ background: r.color, color: '#0c111e' }}>{r.name}</span>;
}

export function ClassMark({ id, size = 14 }: { id: string; size?: number }) {
  const cls = CLASSES[getHero(id).cls];
  const Icon = CLASS_ICON[cls.id];
  return (
    <span className="grid place-items-center rounded-full bg-soot-950/85" style={{ width: size + 6, height: size + 6, color: cls.color }}>
      <Icon size={size} strokeWidth={2.4} aria-label={cls.name} />
    </span>
  );
}

/** 글 속에 섞어 쓰는 속성 이름. 짙은 바탕에서도 읽히도록 속성 색을 조금 밝힌다. */
export function ElementName({ id }: { id: ElementId }) {
  const el = ELEMENTS[id];
  return <b style={{ color: lighten(el.color, 0.35) }}>{el.name}</b>;
}

export function TypeLine({ id }: { id: string }) {
  const hero = getHero(id);
  const el = ELEMENTS[hero.element];
  const cls = CLASSES[hero.cls];
  const Icon = CLASS_ICON[hero.cls];
  return (
    <span className="flex items-center gap-2 text-[13px] font-semibold">
      <span className="flex items-center gap-1" style={{ color: el.color }}>
        <span className="size-2.5 rounded-full" style={{ background: el.color }} />
        {el.name}
      </span>
      <span className="flex items-center gap-1" style={{ color: cls.color }}>
        <Icon size={14} aria-hidden="true" />
        {cls.name}
      </span>
    </span>
  );
}

/** 횟수로 읽는 효과는 정수로, 나머지는 퍼센트로 쓴다. */
const COUNT_KEYS: ReadonlySet<ModKey> = new Set<ModKey>(['revive']);

export function modText(key: ModKey, value: number): string {
  return `${MOD_LABEL[key]} +${COUNT_KEYS.has(key) ? value : formatPercent(value)}`;
}

export function modsText(mods: Mods): string {
  return (Object.keys(mods) as ModKey[]).filter((k) => mods[k]).map((k) => modText(k, mods[k] ?? 0)).join(', ');
}
