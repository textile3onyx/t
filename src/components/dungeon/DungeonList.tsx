import { ChevronsRight, FastForward, Hourglass, Shield, Swords, Trophy } from 'lucide-react';
import { DAILY_KEYS, DUNGEON_IDS, DUNGEONS } from '@/data/dungeons';
import { nextDungeonTrophy, RELIC_MAP } from '@/data/relics';
import { launchDungeon, rewardLines } from '@/engine/launch';
import { partyOf } from '@/engine/stats';
import { goTo } from '@/hooks/navigate';
import { useBusy } from '@/hooks/useBusy';
import { play } from '@/core/sound';
import { paintDungeon } from '@/render/props';
import { useGame } from '@/store/gameStore';
import type { DungeonId } from '@/store/types';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { PixelArt } from '../ui/PixelArt';
import { Num, useFormat } from '../ui/bits';

const PAINT = Object.fromEntries(DUNGEON_IDS.map((id) => [id, (ctx: CanvasRenderingContext2D, w: number, h: number) => paintDungeon(ctx, w, h, id)])) as Record<DungeonId, (ctx: CanvasRenderingContext2D, w: number, h: number) => void>;

function DungeonCard({ id }: { id: DungeonId }) {
  const def = DUNGEONS[id];
  const { best, keys } = useGame((s) => s.dungeons[id]);
  const sweep = useGame((s) => s.sweep);
  const toast = useUi((s) => s.toast);
  const busy = useBusy();
  const f = useFormat();
  const level = best + 1;
  const lines = rewardLines(def.reward(level)).map((l) => `${l.label} ${l.value}`).join(' · ');
  const next = nextDungeonTrophy(id, best);
  const trophy = next && RELIC_MAP.get(next.id);
  return (
    <li className="oriental-card p-3">
      <div className="flex gap-3">
        <span className="block size-[72px] shrink-0 overflow-hidden rounded-lg" style={{ background: `radial-gradient(circle at 50% 78%, ${def.color}66, transparent 70%), #080c1a`, boxShadow: `inset 0 0 0 1px ${def.color}88` }}>
          <PixelArt paint={PAINT[id]} className="size-full" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[17px] leading-tight font-bold" style={{ color: def.color }}>{def.name}</h3>
          <p className="mt-1 text-[13px] text-bone-dim">최고 {best > 0 ? `${best}단계` : '기록 없음'} · 보상 {def.rewardName}</p>
          <p className="mt-1.5 flex items-center gap-1" aria-label={`열쇠 ${keys}개`}>
            {Array.from({ length: Math.max(DAILY_KEYS, Math.min(6, keys)) }, (_, i) => (
              <span key={i} className={i < keys ? '' : 'opacity-25 grayscale'}><GameIcon name="key" size={21} /></span>
            ))}
            {keys > 6 && <span className="text-[13px] font-bold">×{f(keys)}</span>}
          </p>
        </div>
      </div>
      <p className="mt-2.5 text-[13px] leading-relaxed text-bone-dim">{def.gimmick}</p>
      <p className="mt-1 flex items-center gap-1.5 text-[13px] font-semibold text-[#e8c99a]"><Shield size={14} className="shrink-0" aria-hidden="true" />{def.tip}</p>
      <div className="mt-2.5 flex gap-2">
        <Button
          className="flex-1"
          disabled={best < 1 || keys < 1}
          sfx={null}
          onClick={() => {
            const reward = sweep(id);
            if (!reward) return play('error');
            play('coin');
            toast(`${best}단계 소탕: ${rewardLines(reward).map((l) => `${l.label} ${l.value}`).join(', ')}`, 'good');
          }}
        >
          <FastForward size={16} aria-hidden="true" />
          {best > 0 ? `${best}단계 소탕` : '소탕 잠김'}
        </Button>
        <Button variant="primary" className="flex-[1.3]" disabled={keys < 1 || busy} onClick={() => launchDungeon(id, level)}>
          {busy ? <Hourglass size={16} aria-hidden="true" /> : <Swords size={16} aria-hidden="true" />}
          {keys < 1 ? '열쇠 없음' : busy ? '전투 중' : `${level}단계 도전`}
        </Button>
      </div>
      <p className="mt-2 text-xs text-bone-mute">{level}단계 보상: {lines}</p>
      {next && trophy && (
        <p className="mt-1 flex items-center gap-1.5 text-xs text-bone-dim">
          <Trophy size={13} className="shrink-0 text-gold" aria-hidden="true" />{next.level}단계를 처음 깨면 신물 <b style={{ color: trophy.color }}>{trophy.name}</b>
        </p>
      )}
    </li>
  );
}

/** 세 던전의 남은 열쇠를 각자의 최고 단계로 한 번에 쓴다. */
function SweepAll() {
  const runs = useGame((s) => DUNGEON_IDS.reduce((sum, id) => sum + (s.dungeons[id].best > 0 ? s.dungeons[id].keys : 0), 0));
  const sweepAll = useGame((s) => s.sweepAll);
  const toast = useUi((s) => s.toast);
  return (
    <Button
      variant={runs > 0 ? 'primary' : 'secondary'}
      className="mt-2 w-full"
      sfx={null}
      disabled={runs < 1}
      onClick={() => {
        const got = sweepAll();
        if (!got) return play('error');
        play('coin');
        toast(`전체 소탕 ${got.runs}회: ${rewardLines(got.reward).map((l) => `${l.label} ${l.value}`).join(', ')}`, 'good');
      }}
    >
      <ChevronsRight size={18} aria-hidden="true" />전체 일괄 소탕
      <span className="flex items-center gap-1 text-[13px]"><GameIcon name="key" size={15} />{runs}</span>
    </Button>
  );
}

export function DungeonList() {
  const cp = useGame((s) => partyOf(s, 'stage').cp);
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] leading-snug text-bone-dim">스테이지·보스덱(CP <b className="text-bone"><Num value={cp} /></b>)이 그대로 출격합니다. 지면 열쇠를 쓰지 않습니다.</p>
        <Button size="sm" className="shrink-0" sfx={null} onClick={() => goTo('party')}>편성</Button>
      </div>
      <SweepAll />
      <ul className="mt-2 space-y-2">
        {DUNGEON_IDS.map((id) => <DungeonCard key={id} id={id} />)}
      </ul>
    </div>
  );
}
