import type { Battle } from './battle';

export interface MeterRow {
  uid: number;
  key: string;
  name: string;
  look?: string;
  alive: boolean;
  dps: number;
  dealt: number;
  /** 전체 피해에서 차지하는 비중 0~1 */
  share: number;
  taken: number;
  absorbed: number;
}

const SAMPLE = 0.5;
const KEEP = 13;

/** 최근 6초의 초당 피해량을 잰다. 누적값은 전투 유닛이 직접 들고 있다. */
export class DamageMeter {
  private samples: { t: number; dealt: Map<number, number> }[] = [];
  private owner: Battle | null = null;

  step(b: Battle): void {
    if (this.owner !== b) {
      this.owner = b;
      this.samples = [];
    }
    const last = this.samples.at(-1);
    if (last && b.t - last.t < SAMPLE) return;
    this.samples.push({ t: b.t, dealt: new Map(b.units.filter((u) => u.side === 0).map((u) => [u.uid, u.dealt])) });
    if (this.samples.length > KEEP) this.samples.shift();
  }

  rows(b: Battle): MeterRow[] {
    const allies = b.units.filter((u) => u.side === 0);
    const total = allies.reduce((sum, u) => sum + u.dealt, 0);
    const first = this.owner === b ? this.samples[0] : undefined;
    const span = first ? b.t - first.t : 0;
    return allies
      .map((u): MeterRow => ({
        uid: u.uid,
        key: u.init.key,
        name: u.init.name,
        look: u.init.sprite.type === 'hero' ? u.init.sprite.look : undefined,
        alive: u.alive,
        dps: span > 0.3 ? Math.max(0, u.dealt - (first?.dealt.get(u.uid) ?? 0)) / span : 0,
        dealt: u.dealt,
        share: total > 0 ? u.dealt / total : 0,
        taken: u.taken,
        absorbed: u.absorbed,
      }))
      .sort((p, q) => q.dealt - p.dealt);
  }
}
