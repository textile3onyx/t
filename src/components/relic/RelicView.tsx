import { Plus, Trophy } from 'lucide-react';
import { useState } from 'react';
import { DUNGEONS } from '@/data/dungeons';
import { RARITIES, RARITY } from '@/data/heroes';
import { RELIC_MAP, RELIC_MAX, RELIC_SLOTS, relicCost, relicMods, RELICS, trophySource, type RelicDef } from '@/data/relics';
import { play } from '@/core/sound';
import { presetRelicMods } from '@/engine/stats';
import { useGame } from '@/store/gameStore';
import { PRESET_IDS, PRESET_NAME, type PresetId } from '@/store/types';
import { Button, RepeatButton } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Sheet } from '../ui/Sheet';
import { Segmented } from '../ui/bits';
import { modsText } from '../hero/heroBits';
import { RELIC_ICON } from '../ui/iconMaps';

/** 높은 등급부터 */
const SORTED = [...RELICS].sort((a, b) => RARITIES.indexOf(b.grade) - RARITIES.indexOf(a.grade));

function RelicBadge({ relic, className = 'size-11', dim }: { relic: RelicDef; className?: string; dim?: boolean }) {
  const Icon = RELIC_ICON[relic.icon];
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full ${className}`}
      style={{ background: `radial-gradient(circle at 40% 30%, ${relic.color}66, #0e1321 75%)`, boxShadow: `inset 0 0 0 2px ${dim ? '#293864' : relic.color}`, color: dim ? '#536499' : relic.color }}
    >
      <Icon size={20} aria-hidden="true" />
    </span>
  );
}

function RelicRow({ relic, slot = -1, action }: { relic: RelicDef; slot?: number; action?: React.ReactNode }) {
  const level = useGame((s) => s.relics[relic.id] ?? 0);
  return (
    <li className="flex items-center gap-3 border-t border-soot-700 py-2.5 first:border-0">
      <RelicBadge relic={relic} dim={level === 0} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold">
          <span style={{ color: level > 0 ? relic.color : undefined }} className={level > 0 ? '' : 'text-bone-mute'}>{relic.name}</span>
          <span className="ml-1.5 text-xs font-extrabold" style={{ color: RARITY[relic.grade].color }}>{relic.grade}</span>
          {level > 0 && <span className="ml-1.5 text-xs text-bone-mute">Lv.{level}</span>}
          {slot >= 0 && <span className="ml-1.5 rounded bg-ember-deep px-1.5 text-[11px] leading-[18px] font-extrabold whitespace-nowrap text-white">{slot + 1}번 칸</span>}
        </p>
        <p className="mt-0.5 text-[13px] leading-snug text-bone-dim">{modsText(relicMods(relic.id, Math.max(1, level)))}</p>
        {level === 0 && <p className="mt-0.5 flex items-center gap-1 text-xs text-gold"><Trophy size={12} aria-hidden="true" />{trophySource(relic.id, (d) => DUNGEONS[d].name)}</p>}
      </div>
      {action}
    </li>
  );
}

/** 덱의 신물 칸 하나를 고르는 시트 */
function RelicPicker({ preset, index, onClose }: { preset: PresetId; index: number; onClose: () => void }) {
  const equipped = useGame((s) => s.presets[preset].relics);
  const owned = useGame((s) => s.relics);
  const equip = useGame((s) => s.equipRelic);
  return (
    <Sheet title={`신물 ${index + 1}번 칸`} onClose={onClose}>
      <ul>
        {SORTED.filter((r) => owned[r.id]).map((r) => {
          const on = equipped[index] === r.id;
          const at = equipped.indexOf(r.id);
          return (
            <RelicRow
              key={r.id}
              relic={r}
              slot={at}
              action={
                <Button
                  size="sm"
                  variant={on ? 'secondary' : 'primary'}
                  sfx={null}
                  onClick={() => {
                    equip(preset, index, on ? null : r.id);
                    play(on ? 'tap' : 'equip');
                    if (!on) onClose();
                  }}
                >
                  {on ? '해제' : at >= 0 ? '이 칸으로' : '장착'}
                </Button>
              }
            />
          );
        })}
      </ul>
    </Sheet>
  );
}

/** 신물: 덱마다 세 개를 끼우고, 고대의 기억으로 강화한다. 결투장이 열리기 전에는 덱이 하나다. */
export function RelicView() {
  const duel = useGame((s) => s.unlocked.includes('arena'));
  const memory = useGame((s) => s.memory);
  const owned = useGame((s) => s.relics);
  const upgrade = useGame((s) => s.upgradeRelic);
  const [deck, setDeck] = useState<PresetId>('stage');
  const [slot, setSlot] = useState<number | null>(null);
  const preset = useGame((s) => s.presets[deck]);
  const have = SORTED.filter((r) => owned[r.id]);
  const rest = SORTED.filter((r) => !owned[r.id]);
  const effect = modsText(presetRelicMods(preset, owned));

  return (
    <div className="scroll-y h-full px-3 pt-1.5 pb-4">
      {duel && (
        <Segmented
          className="mb-2"
          label="신물을 끼울 덱"
          value={deck}
          onChange={(v) => { play('tap'); setDeck(v); }}
          options={PRESET_IDS.map((id) => ({ value: id, label: PRESET_NAME[id] }))}
        />
      )}
      <div className="grid grid-cols-3 gap-1.5">
        {Array.from({ length: RELIC_SLOTS }, (_, i) => {
          const id = preset.relics[i];
          const relic = id ? RELIC_MAP.get(id) : undefined;
          return (
            <button
              key={i}
              type="button"
              disabled={have.length === 0}
              aria-label={relic ? `${i + 1}번 칸 ${relic.name}, 눌러서 바꾸기` : `신물 ${i + 1}번 빈 칸`}
              onClick={() => { play('tap'); setSlot(i); }}
              className="flex min-h-[104px] flex-col items-center justify-center gap-1 oriental-card px-1.5 py-2 text-center enabled:hover:brightness-125"
            >
              {relic ? <RelicBadge relic={relic} /> : <span className="grid size-11 place-items-center rounded-full bg-soot-950 text-bone-mute"><Plus size={18} aria-hidden="true" /></span>}
              <span className="text-[13px] leading-tight font-bold break-keep" style={{ color: relic?.color }}>{relic?.name ?? <span className="text-bone-mute">빈 칸</span>}</span>
              {relic && id && <span className="text-xs leading-none text-bone-dim">Lv.{owned[id] ?? 1}</span>}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[13px] leading-snug text-bone-dim">
        {have.length === 0
          ? '챕터 보스(X-10)를 처음 토벌하거나 일일던전의 정해진 단계를 처음 깨면 트로피로 얻습니다.'
          : effect ? <>파티 전체 <b className="text-patina">{effect}</b></> : '칸을 눌러 신물을 끼우세요. 효과는 파티 전체에 걸립니다.'}
      </p>

      {have.length > 0 && (
        <section className="mt-4">
          <h3 className="flex items-center justify-between font-display text-base font-bold">
            가진 신물
            <span className="flex items-center gap-1.5 text-sm"><GameIcon name="memory" size={17} />{memory.toLocaleString('en-US')}</span>
          </h3>
          <ul className="mt-1">
            {have.map((r) => {
              const level = owned[r.id] ?? 1;
              const cost = relicCost(level);
              return (
                <RelicRow
                  key={r.id}
                  relic={r}
                  slot={preset.relics.indexOf(r.id)}
                  action={
                    <RepeatButton
                      size="sm"
                      variant="primary"
                      className="w-[84px] shrink-0"
                      aria-label={`${r.name} 강화, 고대의 기억 ${cost}개`}
                      disabled={level >= RELIC_MAX || memory < cost}
                      onPress={() => {
                        const ok = upgrade(r.id);
                        play(ok ? 'level' : 'error');
                        return ok;
                      }}
                    >
                      {level >= RELIC_MAX ? '최대' : <><GameIcon name="memory" size={14} />{cost.toLocaleString('en-US')}</>}
                    </RepeatButton>
                  }
                />
              );
            })}
          </ul>
        </section>
      )}
      {rest.length > 0 && (
        <section className="mt-4">
          <h3 className="font-display text-base font-bold">아직 없는 신물</h3>
          <ul className="mt-1">{rest.map((r) => <RelicRow key={r.id} relic={r} />)}</ul>
        </section>
      )}
      {slot !== null && <RelicPicker preset={deck} index={slot} onClose={() => setSlot(null)} />}
    </div>
  );
}
