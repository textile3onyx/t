import { tierIndex } from '../data/arena';
import { bondLevels } from '../data/bonds';
import { FRAMES, TITLES, type FrameDef, type Need, type TitleDef } from '../data/profile';
import type { SaveState } from '../store/types';

/** 조건형 칭호·테두리의 현재 값 */
function needValue(s: SaveState, kind: Exclude<Need['kind'], 'free' | 'buy'>): number {
  switch (kind) {
    case 'rank':
      return s.rank;
    case 'stage':
      return s.stage - 1;
    case 'tier':
      return tierIndex(s.arena.score);
    case 'summon':
      return s.counters.summon ?? 0;
    case 'kill':
      return s.counters.kill ?? 0;
    case 'forge':
      return s.counters.forge ?? 0;
    case 'bond':
      return bondLevels(s.heroes).filter((lv) => lv > 0).length;
    case 'skin':
      return s.skins.length;
    case 'relic':
      return Object.keys(s.relics).length;
    case 'trip':
      // 장을 넘겼다면 60일을 돌파한 적이 있다.
      return s.adventure.chapter > 1 ? 60 : s.adventure.bestDay;
  }
}

function met(s: SaveState, id: string, need: Need): boolean {
  if (need.kind === 'free') return true;
  // 한 번 얻은 것은 승점이 떨어져도 사라지지 않는다. 산 것과 얻은 것을 같은 목록에 적어 둔다.
  if (s.profile.earned.includes(id)) return true;
  return need.kind !== 'buy' && needValue(s, need.kind) >= need.value;
}

export const hasTitle = (s: SaveState, t: TitleDef): boolean => met(s, t.id, t.need);
export const hasFrame = (s: SaveState, f: FrameDef): boolean => met(s, `f:${f.id}`, f.need);

/** 새로 조건을 채운 칭호·테두리의 id. 스토어가 earned에 적어 영구 보유로 만든다. */
export function freshHonors(s: SaveState): string[] {
  return [
    ...TITLES.filter((t) => t.need.kind !== 'free' && !s.profile.earned.includes(t.id) && hasTitle(s, t)).map((t) => t.id),
    ...FRAMES.filter((f) => f.need.kind !== 'free' && !s.profile.earned.includes(`f:${f.id}`) && hasFrame(s, f)).map((f) => `f:${f.id}`),
  ];
}
