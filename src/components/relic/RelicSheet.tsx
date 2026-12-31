import { Trophy } from 'lucide-react';
import { DUNGEONS } from '@/data/dungeons';
import { RARITIES, RARITY } from '@/data/heroes';
import { FAMILY_NAME, RELIC_MAX, relicCost, relicMods, RELICS, trophySource, type RelicDef } from '@/data/relics';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { PresetId } from '@/store/types';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { modsText } from '../hero/heroBits';
import { RELIC_ICON } from '../ui/iconMaps';

/** 높은 등급부터 */
const SORTED = [...RELICS].sort((a, b) => RARITIES.indexOf(b.grade) - RARITIES.indexOf(a.grade));

export function RelicBadge({ relic, className = 'size-11', dim }: { relic: RelicDef; className?: string; dim?: boolean }) {
  const Icon = RELIC_ICON[relic.icon];
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full ${className}`}
      style={{ background: `radial-gradient(circle at 40% 30%, ${relic.color}66, #1a141b 75%)`, boxShadow: `inset 0 0 0 2px ${dim ? '#4d3f4e' : relic.color}`, color: dim ? '#7d6f7c' : relic.color }}
    >
      <Icon size={20} aria-hidden="true" />
    </span>
  );
}

function RelicRow({ relic, action }: { relic: RelicDef; action: React.ReactNode }) {
  const level = useGame((s) => s.relics[relic.id] ?? 0);
  return (
    <li className="flex items-center gap-3 border-t border-soot-700 py-2.5 first:border-0">
      <RelicBadge relic={relic} dim={level === 0} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">
          <span style={{ color: level > 0 ? relic.color : undefined }} className={level > 0 ? '' : 'text-bone-mute'}>{relic.name}</span>
          <span className="ml-1.5 text-xs font-extrabold" style={{ color: RARITY[relic.grade].color }}>{relic.grade}</span>
          <span className="ml-1.5 text-xs text-bone-mute">{level > 0 ? `Lv.${level}` : '미보유'}</span>
        </p>
        <p className="mt-0.5 text-[13px] leading-snug text-bone-dim">{modsText(relicMods(relic.id, Math.max(1, level)))}</p>
        {level === 0 && <p className="mt-0.5 flex items-center gap-1 text-xs text-gold"><Trophy size={12} aria-hidden="true" />{trophySource(relic.id, (d) => DUNGEONS[d].name)}</p>}
      </div>
      {action}
    </li>
  );
}

/** 프리셋의 유물 칸 하나를 고르는 시트 */
export function RelicPicker({ preset, index, onClose }: { preset: PresetId; index: number; onClose: () => void }) {
  const equipped = useGame((s) => s.presets[preset].relics);
  const owned = useGame((s) => s.relics);
  const equip = useGame((s) => s.equipRelic);
  const list = SORTED.filter((r) => owned[r.id]);
  return (
    <Sheet title={`유물 ${index + 1}번 칸`} onClose={onClose}>
      {list.length === 0 && <p className="mb-2 rounded-lg bg-soot-800 px-3 py-2 text-[13px] text-bone-dim">아직 유물이 없습니다. 챕터 보스(X-10)를 처음 토벌하거나 일일던전의 정해진 단계를 처음 깨면 트로피로 얻습니다.</p>}
      <ul>
        {list.map((r) => {
          const on = equipped[index] === r.id;
          const other = !on && equipped.includes(r.id);
          return (
            <RelicRow
              key={r.id}
              relic={r}
              action={
                <Button
                  size="sm"
                  variant={on ? 'secondary' : 'primary'}
                  disabled={!owned[r.id]}
                  onClick={() => {
                    equip(preset, index, on ? null : r.id);
                    if (!on) onClose();
                  }}
                >
                  {on ? '해제' : other ? '이 칸으로' : '장착'}
                </Button>
              }
            />
          );
        })}
      </ul>
    </Sheet>
  );
}

/** 유물 보관함: 고대의 기억으로 강화한다. */
export function RelicVault({ onClose }: { onClose: () => void }) {
  const memory = useGame((s) => s.memory);
  const owned = useGame((s) => s.relics);
  const upgrade = useGame((s) => s.upgradeRelic);
  return (
    <Sheet title="유물 보관함" onClose={onClose}>
      <p className="flex items-center gap-2 rounded-lg bg-soot-800 px-3 py-2.5 text-sm">
        <GameIcon name="memory" size={18} />
        고대의 기억 <b className="ml-auto text-base">{memory.toLocaleString('en-US')}</b>
      </p>
      {(['figurine', 'ancient'] as const).map((family) => (
        <section key={family} className="mt-4">
          <h3 className="font-display text-base font-bold">{FAMILY_NAME[family]}</h3>
          <ul className="mt-1">
            {SORTED.filter((r) => r.family === family).map((r) => {
              const level = owned[r.id] ?? 0;
              const cost = relicCost(level);
              return (
                <RelicRow
                  key={r.id}
                  relic={r}
                  action={
                    level > 0 && (
                      <Button
                        size="sm"
                        variant="primary"
                        sfx={null}
                        className="w-[84px] shrink-0"
                        disabled={level >= RELIC_MAX || memory < cost}
                        onClick={() => play(upgrade(r.id) ? 'level' : 'error')}
                      >
                        {level >= RELIC_MAX ? '최대' : <><GameIcon name="memory" size={14} />{cost}</>}
                      </Button>
                    )
                  }
                />
              );
            })}
          </ul>
        </section>
      ))}
      <p className="mt-3 text-[13px] text-bone-mute">유물은 챕터 보스와 일일던전의 최초 클리어 트로피입니다. 장착은 덱마다 따로 하고, 고대의 기억으로 레벨을 올립니다.</p>
    </Sheet>
  );
}
