import { Shield, FastForward, Swords, Hourglass } from 'lucide-react';
import { DAILY_KEYS, DUNGEON_IDS, DUNGEONS } from '@/data/dungeons';
import { launchDungeon, rewardLines } from '@/engine/launch';
import { partyOf } from '@/engine/stats';
import { useBusy } from '@/hooks/useBusy';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import type { DungeonId } from '@/store/types';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Num, useFormat } from '../ui/bits';

function DungeonArt({ id, color }: { id: DungeonId; color: string }) {
  return (
    <svg viewBox="0 0 72 72" className="size-[72px] shrink-0 rounded-xl bg-soot-950" aria-hidden="true">
      <circle cx="36" cy="34" r="30" fill={color} opacity="0.16" />
      {id === 'golem' && (
        <g stroke="#1a1018" strokeWidth="1.500">
          {[0, 1, 2].map((row) => [0, 1, 2, 3].map((c) => <rect key={`${row}${c}`} x={6 + c * 16 - (row % 2) * 8} y={36 + row * 11} width="15" height="10" rx="1.500" fill={row % 2 ? '#a77a2c' : '#c99a3e'} />))}
          <path d="M24 34V20l12-8 12 8v14Z" fill="#e8b64a" />
          <path d="M29 24h5v3h-5Zm9 0h5v3h-5Z" fill="#5b1d10" stroke="none" />
        </g>
      )}
      {id === 'brazier' && (
        <g stroke="#1a1018" strokeWidth="1.500" strokeLinejoin="round">
          <path d="M36 8c5 10 15 14 13 27-1 7-6 11-13 11s-12-4-13-11c-1-7 4-10 6-15 1 4 3 6 5 6 2-5-2-11 2-18Z" fill="#ff7a3a" />
          <path d="M36 26c3 5 7 7 6 13-1 4-3 6-6 6s-6-2-6-6c0-3 2-4 3-7 1 2 1 3 2 3 1-2-1-5 1-9Z" fill="#ffe0a0" stroke="none" />
          <path d="M14 42h44l-7 14H21Z" fill="#5d5060" />
          <path d="M26 56h20l4 8H22Z" fill="#40343f" />
        </g>
      )}
      {id === 'ruins' && (
        <g stroke="#1a1018" strokeWidth="1.500" strokeLinejoin="round">
          <path d="M10 60h52v5H10Z" fill="#5a7263" />
          <path d="M14 26h9v34h-9Zm35 8h9v26h-9Z" fill="#87a892" />
          <path d="M31 18h10v42H31Z" fill="#a5c7b0" />
          <path d="M11 20h15v6H11Zm17-8h16v6H28Z" fill="#c4dfcb" />
          <path d="M8 60c6-9 10-6 12-12M62 60c-5-8-9-5-12-14" fill="none" stroke="#5fae7c" strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}

function DungeonCard({ id }: { id: DungeonId }) {
  const def = DUNGEONS[id];
  const { best, keys } = useGame((s) => s.dungeons[id]);
  const sweep = useGame((s) => s.sweep);
  const toast = useUi((s) => s.toast);
  const busy = useBusy();
  const f = useFormat();
  const level = best + 1;
  const lines = rewardLines(def.reward(level)).map((l) => `${l.label} ${l.value}`).join(' · ');
  return (
    <li className="rounded-2xl bg-soot-850 p-3">
      <div className="flex gap-3">
        <DungeonArt id={id} color={def.color} />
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
    </li>
  );
}

export function DungeonList() {
  const cp = useGame((s) => partyOf(s, 'boss').cp);
  const setTab = useUi((s) => s.setTab);
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] leading-snug text-bone-dim">보스·던전덱(CP <b className="text-bone"><Num value={cp} /></b>)이 자동으로 출격합니다. 지면 열쇠를 쓰지 않습니다.</p>
        <Button size="sm" className="shrink-0" onClick={() => setTab('party')}>편성</Button>
      </div>
      <ul className="mt-2 space-y-2">
        {DUNGEON_IDS.map((id) => <DungeonCard key={id} id={id} />)}
      </ul>
    </div>
  );
}
