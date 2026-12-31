import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { CircleHelp, Eye, EyeOff, Menu } from 'lucide-react';
import { play as sfx, setSound } from '../core/sound';
import { CLASSES, COLD, ELITE_NAME } from '../data/classes';
import { TERRAIN } from '../data/terrain';
import type { BattleDef } from '../data/types';
import { unitKind } from '../data/units';
import { atkAt, defAt, rangeOf } from '../engine/battle';
import { idx, terrainAt } from '../engine/path';
import type { Unit } from '../engine/types';
import { BattleController, type ForecastView, type ResultView } from '../game/battleController';
import { MapRenderer } from '../render/mapRenderer';
import { useSave } from '../store/save';
import { Help } from '../components/Help';
import { Sheet } from '../components/Sheet';
import { Sprite, TileIcon } from '../components/Sprite';
import { Stars } from '../components/Stars';

function useVersion(ctl: BattleController | null): number {
  const subscribe = useCallback((fn: () => void) => (ctl ? ctl.subscribe(fn) : () => {}), [ctl]);
  return useSyncExternalStore(subscribe, () => (ctl ? ctl.version : 0));
}

const WEATHER = {
  blizzard: `혹한: 적은 차례마다 병력 ${COLD}을 잃는다`,
  southwind: '남풍: 아군의 화살은 한 칸 더 나가고 적의 화살은 무뎌진다',
} as const;

// ── 정보 칸 ───────────────────────────────────────────

function Delta({ label, base, now }: { label: string; base: number; now: number }) {
  return (
    <span className="whitespace-nowrap">
      <span className="text-hanji-mute">{label}</span>{' '}
      <b className={now > base ? 'text-jade' : now < base ? 'text-seal-bright' : 'text-hanji'}>
        {now}
        {now > base ? '▲' : now < base ? '▼' : ''}
      </b>
    </span>
  );
}

function UnitCard({ ctl, u, onMore }: { ctl: BattleController; u: Unit; onMore: () => void }) {
  const b = ctl.b;
  const cls = CLASSES[u.cls];
  const ally = u.side === 'ally';
  const [rmin, rmax] = rangeOf(b, u);
  const land = TERRAIN[terrainAt(b, idx(b, u.x, u.y))];
  const strong = cls.strong.map((c) => CLASSES[c].name).join('·');
  const kind = unitKind(u.kind);
  const tags = [u.hero ? '장수' : '', ELITE_NAME[u.elite] ?? '', u.asleep ? '잠듦' : '', u.done && ally ? '행동 끝' : ''].filter(Boolean);
  return (
    <button type="button" onClick={onMore} aria-label={`${u.name} 자세히 보기`} className="flex h-full w-full flex-col text-left">
      <div className="flex w-full gap-2.5">
        <div className={`grid size-[52px] shrink-0 place-items-center overflow-hidden rounded-md ring-1 short:size-12 ${ally ? 'bg-indigo/35 ring-indigo-bright/50' : 'bg-seal/30 ring-seal-bright/50'}`}>
          <Sprite id={u.sprite} faction={u.faction} scale={3} flip={!ally} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-1.5">
            <h3 className="truncate text-[15px] leading-tight font-extrabold text-hanji">{u.name}</h3>
            <span className={`shrink-0 text-[11.5px] font-bold ${ally ? 'text-indigo-bright' : 'text-seal-bright'}`}>{cls.name}</span>
            {tags.map((t) => (
              <span key={t} className="shrink-0 rounded-sm bg-ink-700 px-1 text-[10.5px] leading-[15px] font-bold text-gilt-bright">{t}</span>
            ))}
            <span className="ml-auto shrink-0 font-pixel text-[12px] leading-none text-hanji">
              {u.hp}<span className="text-hanji-mute">/{u.maxHp}</span>
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-ink-700" role="img" aria-label={`병력 ${u.hp} / ${u.maxHp}`}>
            <div className={`h-full ${ally ? 'bg-indigo-bright' : 'bg-seal-bright'}`} style={{ width: `${(u.hp / u.maxHp) * 100}%` }} />
          </div>
          <p className="mt-1.5 flex gap-x-2.5 overflow-hidden text-[12px] leading-tight whitespace-nowrap">
            <Delta label="공" base={u.atk} now={atkAt(b, u, u.x, u.y)} />
            <Delta label="방" base={u.def} now={defAt(b, u, u.x, u.y)} />
            <span><span className="text-hanji-mute">이동</span> <b>{u.mov}</b></span>
            <span><span className="text-hanji-mute">사거리</span> <b>{rmin === rmax ? rmax : `${rmin}~${rmax}`}</b></span>
            <span className="truncate text-hanji-mute">
              {land.name}
              {land.def ? ` ${land.def > 0 ? '+' : ''}${land.def}` : ''}
            </span>
          </p>
        </div>
      </div>
      <p className="mt-1.5 line-clamp-2 text-[12px] leading-snug text-hanji-dim short:mt-1">
        {u.skill ? (
          <>
            <b className="text-gilt-bright">계책 {u.skill.name}</b>
            <span className="text-hanji-mute">{u.cd > 0 ? ` (${u.cd}차례 뒤)` : ''}</span> {u.skill.text}
            {u.passive ? ` · ${u.passive.name}: ${u.passive.text}` : ''}
          </>
        ) : u.passive ? (
          <>
            <b className="text-gilt-bright">{u.passive.name}</b> {u.passive.text}
          </>
        ) : (
          <>
            {strong && <b className="text-hanji">강한 상대 {strong}. </b>}
            {kind.bio ?? cls.note}
          </>
        )}
      </p>
    </button>
  );
}

/** 부대 한 장을 통째로 펼친다. */
function UnitSheet({ ctl, u, onClose }: { ctl: BattleController; u: Unit; onClose: () => void }) {
  const b = ctl.b;
  const cls = CLASSES[u.cls];
  const kind = unitKind(u.kind);
  const land = TERRAIN[terrainAt(b, idx(b, u.x, u.y))];
  const [rmin, rmax] = rangeOf(b, u);
  const strong = cls.strong.map((c) => CLASSES[c].name).join(', ');
  const weak = (Object.keys(CLASSES) as (keyof typeof CLASSES)[]).filter((c) => CLASSES[c].strong.includes(u.cls)).map((c) => CLASSES[c].name).join(', ');
  const rows: [string, string][] = [
    ['병력', `${u.hp} / ${u.maxHp}`],
    ['공격', `${atkAt(b, u, u.x, u.y)}${atkAt(b, u, u.x, u.y) !== u.atk ? ` (기본 ${u.atk})` : ''}`],
    ['방어', `${defAt(b, u, u.x, u.y)}${defAt(b, u, u.x, u.y) !== u.def ? ` (기본 ${u.def})` : ''}`],
    ['이동', String(u.mov)],
    ['사거리', rmin === rmax ? String(rmax) : `${rmin}~${rmax}`],
    ['선 자리', `${land.name}${land.def ? ` (방어 ${land.def > 0 ? '+' : ''}${land.def})` : ''}`],
  ];
  return (
    <Sheet title={u.name} onClose={onClose}>
      <div className="flex items-start gap-3">
        <div className="grid size-[76px] shrink-0 place-items-center rounded-md bg-[#cdbd98] ring-1 ring-[#a8956b]">
          <Sprite id={u.sprite} faction={u.faction} scale={4} flip={u.side === 'enemy'} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-black text-seal">
            {kind.title ?? (u.side === 'ally' ? '아군' : '적군')} · {cls.name}
            {u.elite ? ` · ${ELITE_NAME[u.elite] ?? ''}` : ''}
          </p>
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#3a3023]">{kind.bio ?? cls.note}</p>
        </div>
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-x-3 gap-y-1.5 border-y border-[#b9a882] py-2.5">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[11.5px] text-[#6b5b43]">{k}</dt>
            <dd className="text-[14px] font-bold text-[#231d15]">{v}</dd>
          </div>
        ))}
      </dl>
      <dl className="mt-2.5 space-y-2 pb-3 text-[13.5px] leading-relaxed text-[#3a3023]">
        {strong && (
          <div>
            <dt className="inline font-black text-[#231d15]">강한 상대 </dt>
            <dd className="inline">{strong}</dd>
          </div>
        )}
        {weak && (
          <div>
            <dt className="inline font-black text-[#231d15]">약한 상대 </dt>
            <dd className="inline">{weak}</dd>
          </div>
        )}
        {u.skill && (
          <div>
            <dt className="font-black text-[#231d15]">
              계책 {u.skill.name}
              <span className="ml-1.5 text-[12px] font-semibold text-[#6b5b43]">
                {u.cd > 0 ? `${u.cd}차례 뒤에 다시` : `쓰고 나면 ${u.skill.cd}차례 쉰다`}
              </span>
            </dt>
            <dd>{u.skill.text}</dd>
          </div>
        )}
        {u.passive && (
          <div>
            <dt className="font-black text-[#231d15]">{u.passive.name}</dt>
            <dd>{u.passive.text}</dd>
          </div>
        )}
        {u.buffs.map((f, i) => (
          <div key={i}>
            <dt className="inline font-black text-[#231d15]">{f.name} </dt>
            <dd className="inline">
              {f.atk ? `공격 ${f.atk > 0 ? '+' : ''}${f.atk} ` : ''}
              {f.def ? `방어 ${f.def > 0 ? '+' : ''}${f.def} ` : ''}({f.turns}차례 남음)
            </dd>
          </div>
        ))}
        {!u.skill && !u.passive && kind.bio && <p>{cls.note}</p>}
      </dl>
    </Sheet>
  );
}

function Side({ u, hp, after, flip, fall }: { u: Unit; hp: number; after: number; flip: boolean; fall: boolean }) {
  const ally = u.side === 'ally';
  return (
    <div className={`flex min-w-0 items-center gap-2 ${flip ? 'flex-row-reverse text-right' : ''}`}>
      <div className={`grid size-12 shrink-0 place-items-center rounded-md ring-1 ${ally ? 'bg-indigo/35 ring-indigo-bright/50' : 'bg-seal/30 ring-seal-bright/50'}`}>
        <Sprite id={u.sprite} faction={u.faction} scale={2} flip={!ally} />
      </div>
      <div className="min-w-0">
        <p className="truncate text-[13px] leading-tight font-extrabold text-hanji">{u.name}</p>
        <p className="mt-1 font-pixel text-[12px] leading-none whitespace-nowrap">
          <span className="text-hanji-dim">{hp}</span>
          <span className="px-1 text-hanji-mute">→</span>
          {fall ? <span className="text-seal-bright">격파</span> : <span className={after < hp ? 'text-seal-bright' : 'text-hanji'}>{after}</span>}
        </p>
      </div>
    </div>
  );
}

const edgeText = (e: 1 | 0 | -1) => (e > 0 ? '상성 우세 ▲' : e < 0 ? '상성 열세 ▼' : '');

function ForecastCard({ v }: { v: ForecastView }) {
  const { a, d, f, skill } = v;
  const notes = [
    skill ? `계책 ${skill.name}: 반격받지 않는다` : '',
    f.asleep ? '잠든 적: 피해 2배, 반격 없음' : '',
    f.fortified ? '굳은 자리를 때린다: 피해 1.5배' : '',
    f.dies ? '반격을 받으면 이 부대가 쓰러진다!' : '',
  ].filter(Boolean);
  return (
    <div className="flex h-full flex-col justify-center">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
        <Side u={a} hp={a.hp} after={Math.max(0, a.hp - f.counter)} flip={false} fall={f.dies} />
        <div className="text-center">
          <p className={`font-pixel text-[12px] leading-none whitespace-nowrap ${f.edge > 0 ? 'text-gilt-bright' : f.edge < 0 ? 'text-hanji-mute' : 'text-hanji'}`}>
            {f.dmg} ▶
          </p>
          <p className="mt-2 font-pixel text-[12px] leading-none whitespace-nowrap text-seal-bright">
            {f.canCounter ? `◀ ${f.counter}` : <span className="text-hanji-mute">반격 없음</span>}
          </p>
        </div>
        <Side u={d} hp={d.hp} after={Math.max(0, d.hp - f.dmg)} flip fall={f.kill} />
      </div>
      <p className={`mt-2 truncate text-center text-[12px] leading-tight ${f.dies ? 'font-bold text-seal-bright' : 'text-hanji-dim'}`}>
        {[edgeText(f.edge), ...notes].filter(Boolean).join(' · ') || '한 번 더 누르면 공격합니다'}
      </p>
    </div>
  );
}

function Hint({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="flex h-full flex-col justify-center gap-1">
      <p className="text-[14px] leading-snug font-bold text-hanji">{title}</p>
      {lines.map((l) => (
        <p key={l} className="text-[12.5px] leading-snug text-hanji-dim">{l}</p>
      ))}
    </div>
  );
}

function Info({ ctl, onMore }: { ctl: BattleController; onMore: () => void }) {
  const b = ctl.b;
  const s = ctl.selected;
  const forecast = ctl.forecastView;
  if (forecast) return <ForecastCard v={forecast} />;
  if (ctl.mode === 'target') return <Hint title="칠 상대를 고르세요" lines={['붉은 모서리가 켜진 적을 누르면 결과를 미리 보여 줍니다.']} />;
  if (ctl.mode === 'skill' && s?.skill) {
    const whirl = ctl.whirlView;
    const lines = whirl.length
      ? [whirl.map((w) => `${w.d.name} ${w.f.dmg}${w.f.kill ? '(격파)' : ''}`).join(' · ')]
      : s.skill.kind === 'rally'
        ? [`${ctl.skillAffects.length}부대가 힘을 얻는다.`]
        : ctl.target
          ? [`${ctl.target.name}에게 쓴다. 한 번 더 누르거나 [계책 쓰기]를 누르세요.`]
          : ['금빛 칸의 부대를 고르세요.'];
    return <Hint title={`계책 ${s.skill.name}`} lines={[s.skill.text, ...lines]} />;
  }
  if (ctl.focus) return <UnitCard ctl={ctl} u={ctl.focus} onMore={onMore} />;
  if (ctl.tile !== null) {
    const id = terrainAt(b, ctl.tile);
    const t = TERRAIN[id];
    const cost = t.cost.foot >= 99 ? '지나갈 수 없다' : `이동 보병 ${t.cost.foot} · 말 ${t.cost.horse >= 99 ? '불가' : t.cost.horse}`;
    return (
      <div className="flex h-full items-center gap-3">
        <TileIcon terrain={id} theme={b.def.theme === 'night' ? 'summer' : b.def.theme} scale={3} className="rounded-md ring-1 ring-ink-600" />
        <div className="min-w-0">
          <p className="text-[15px] font-extrabold text-hanji">
            {t.name}
            <span className={`ml-2 text-[12px] font-bold ${t.def < 0 ? 'text-seal-bright' : t.def > 0 ? 'text-jade' : 'text-hanji-mute'}`}>방어 {t.def >= 0 ? `+${t.def}` : t.def}</span>
          </p>
          <p className="text-[12px] text-hanji-mute">{cost}</p>
          <p className="mt-0.5 text-[12.5px] leading-snug text-hanji-dim">{t.note}</p>
        </div>
      </div>
    );
  }
  const lines: string[] = [];
  const tips = b.def.tips;
  if (ctl.confirmEnd) {
    return <Hint title={`아직 움직이지 않은 부대가 ${ctl.idleCount} 있습니다`} lines={['그대로 차례를 넘길까요?']} />;
  }
  if (tips?.length && b.phase === 'ally') lines.push(tips[Math.min(b.turn - 1, tips.length - 1)]!);
  if (b.weather) lines.push(WEATHER[b.weather]);
  if (b.flood > 0) lines.push(`강물이 불어 여울이 끊겼다 (${b.flood}차례 남음)`);
  const st = b.def.stratagem;
  if (st && !b.stratagemUsed && lines.length < 2) {
    lines.push(b.turn >= st.from ? `계책 「${st.name}」을 쓸 수 있다. 부대의 행동을 쓰지 않는다.` : `계책 「${st.name}」은 ${st.from}차례부터 쓸 수 있다.`);
  }
  if (!lines.length) lines.push('적을 누르면 그 부대가 닿는 칸이 보입니다.');
  const title = ctl.busy
    ? b.phase === 'enemy' ? '적이 움직이는 중' : '…'
    : ctl.idleCount > 0 ? `부대를 눌러 고르세요 · 남은 부대 ${ctl.idleCount}` : '모든 부대가 움직였습니다';
  return <Hint title={title} lines={lines.slice(0, 2)} />;
}

// ── 행동 버튼 ─────────────────────────────────────────

function Act({ onClick, children, kind = 'ink', disabled = false, wide = false, pulse = false }: {
  onClick: () => void;
  children: React.ReactNode;
  kind?: 'ink' | 'seal' | 'gilt';
  disabled?: boolean;
  wide?: boolean;
  pulse?: boolean;
}) {
  const look = kind === 'seal' ? 'btn-seal' : kind === 'gilt'
    ? 'btn-ink !border-gilt !text-gilt-bright disabled:!border-ink-600 disabled:!text-ink-500'
    : 'btn-ink';
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`${look} h-12 min-w-0 rounded-lg px-2 text-[15px] leading-tight short:h-11 ${wide ? 'flex-[1.6]' : 'flex-1'} ${pulse && !disabled ? 'animate-pulse-soft' : ''}`}
    >
      <span className="line-clamp-2">{children}</span>
    </button>
  );
}

function Actions({ ctl, onStratagem }: { ctl: BattleController; onStratagem: () => void }) {
  const b = ctl.b;
  const s = ctl.selected;
  const st = b.def.stratagem;
  if (ctl.mode === 'target' || ctl.mode === 'skill') {
    const ready = ctl.mode === 'target' ? !!ctl.target : ctl.skillAffects.length > 0 && (!!ctl.target || !(s?.skill && ['strike', 'taunt', 'command'].includes(s.skill.kind)));
    return (
      <>
        <Act onClick={() => ctl.cancel()}>취소</Act>
        <Act kind="seal" wide disabled={!ready} onClick={() => void ctl.confirm()}>
          {ctl.mode === 'target' ? '공격' : '계책 쓰기'}
        </Act>
      </>
    );
  }
  if ((ctl.mode === 'menu' || ctl.mode === 'selected') && s) {
    return (
      <>
        <Act onClick={() => ctl.cancel()}>{ctl.canUndo ? '물리기' : '취소'}</Act>
        {s.skill && (
          <Act kind="gilt" disabled={!ctl.skillReady} onClick={() => ctl.actSkill()}>
            {s.cd > 0 ? `계책 (${s.cd})` : '계책'}
          </Act>
        )}
        <Act onClick={() => ctl.actWait()}>대기</Act>
        <Act kind="seal" disabled={!ctl.canStrike} onClick={() => ctl.actAttack()}>공격</Act>
      </>
    );
  }
  if (ctl.confirmEnd) {
    return (
      <>
        <Act onClick={() => ctl.cancel()}>돌아가기</Act>
        <Act kind="seal" wide onClick={() => ctl.endTurn()}>차례 넘기기</Act>
      </>
    );
  }
  const mine = !ctl.busy && b.phase === 'ally';
  return (
    <>
      {st && (
        <Act kind="gilt" disabled={!ctl.stratagemReady} pulse={ctl.stratagemReady} onClick={onStratagem}>
          {b.stratagemUsed ? `${st.name} (씀)` : st.name}
        </Act>
      )}
      <Act disabled={!mine || ctl.idleCount === 0} onClick={() => ctl.next()}>다음 부대</Act>
      <Act kind={mine && ctl.idleCount === 0 ? 'seal' : 'ink'} disabled={!mine} onClick={() => ctl.endTurn()}>차례 넘기기</Act>
    </>
  );
}

// ── 결과 ─────────────────────────────────────────────

function Result({ def, view, onRetry, onExit, onNext }: {
  def: BattleDef;
  view: ResultView;
  onRetry: () => void;
  onExit: () => void;
  onNext: () => void;
}) {
  const win = view.result === 'win';
  return (
    <div className="absolute inset-0 z-40 grid animate-fade place-items-center bg-black/70 px-5">
      <section role="dialog" aria-modal="true" aria-label={win ? '승리' : '패배'} className="paper w-full max-w-[340px] animate-rise rounded-xl px-5 pt-6 pb-5 text-center">
        <div className="relative mx-auto w-fit">
          <h2 className="font-serif text-[40px] leading-none font-black text-[#231d15]">{win ? '승리' : '패배'}</h2>
          {win && (
            <span aria-hidden className="absolute -top-3 -right-11 grid size-10 animate-stamp place-items-center rounded-[5px] bg-seal font-serif text-[13px] leading-none font-black text-[#ffe9d6]">
              大捷
            </span>
          )}
        </div>
        <p className="mt-2 font-serif text-[14.5px] text-[#3a3023]">{view.reason}</p>
        {win && (
          <div className="mt-4 flex justify-center">
            <Stars count={view.stars} size={38} stamp />
          </div>
        )}
        <dl className="mt-4 divide-y divide-[#cdbd98] border-y border-[#b9a882] text-left text-[13px]">
          <div className="flex items-center justify-between py-2">
            <dt className="text-[#5a4c38]">걸린 차례</dt>
            <dd className="font-bold text-[#231d15]">
              {view.turns}차례
              {win && def.par > 0 && <span className="ml-1.5 text-[11.5px] font-semibold text-[#6b5b43]">별 셋: {def.par} 이하</span>}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-[#5a4c38]">잃은 부대</dt>
            <dd className="font-bold text-[#231d15]">
              {view.losses}
              {win && <span className="ml-1.5 text-[11.5px] font-semibold text-[#6b5b43]">별 둘: {def.maxLoss} 이하</span>}
            </dd>
          </div>
          <div className="flex items-center justify-between py-2">
            <dt className="text-[#5a4c38]">물리친 적</dt>
            <dd className="font-bold text-[#231d15]">{view.kills}</dd>
          </div>
        </dl>
        {!win && <p className="mt-3 text-[12.5px] leading-snug text-[#5a4c38]">지형과 상성을 다시 살펴보세요. 적을 누르면 닿는 범위가 보입니다.</p>}
        <div className="mt-5 flex gap-2">
          {win ? (
            <>
              <button type="button" onClick={onRetry} className="h-12 rounded-lg border border-[#8e7d5c] px-4 text-[14px] font-bold text-[#3a3023]">다시 하기</button>
              <button type="button" onClick={onNext} className="btn-seal h-12 min-w-0 flex-1 rounded-lg text-[16px]">이야기 계속</button>
            </>
          ) : (
            <>
              <button type="button" onClick={onExit} className="h-12 rounded-lg border border-[#8e7d5c] px-4 text-[14px] font-bold text-[#3a3023]">물러나기</button>
              <button type="button" onClick={onRetry} className="btn-seal h-12 min-w-0 flex-1 rounded-lg text-[16px]">다시 하기</button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

// ── 진영 메뉴 ─────────────────────────────────────────

function Toggle({ label, note, on, onChange }: { label: string; note: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex min-h-13 w-full items-center gap-3 border-b border-[#cdbd98] py-2 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[14.5px] font-bold text-[#231d15]">{label}</span>
        <span className="block text-[12px] leading-snug text-[#6b5b43]">{note}</span>
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${on ? 'bg-seal' : 'bg-[#b9a882]'}`}>
        <span className={`absolute top-0.5 size-6 rounded-full bg-[#fff8e8] shadow transition-[left] ${on ? 'left-[22px]' : 'left-0.5'}`} />
      </span>
    </button>
  );
}

// ── 화면 ─────────────────────────────────────────────

export function BattleScreen({ def, onExit, onWon }: { def: BattleDef; onExit: () => void; onWon: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<MapRenderer | null>(null);
  const [ctl, setCtl] = useState<BattleController | null>(null);
  const [run, setRun] = useState(0);
  const [sheet, setSheet] = useState<'menu' | 'help' | 'stratagem' | 'unit' | null>(null);
  const settings = useSave((s) => s.settings);
  const helped = useSave((s) => s.helped);
  useVersion(ctl);

  useEffect(() => setSound(settings.sound), [settings.sound]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const save = useSave.getState;
    const c = new BattleController(def, {
      fast: () => save().settings.fast,
      autoEnd: () => save().settings.autoEnd,
      onEnd: (view) => {
        if (view.result === 'win' && view.stars > 0) save().record(def.id, { stars: view.stars as 1 | 2 | 3, turns: view.turns, losses: view.losses });
      },
    });
    const r = new MapRenderer(canvas, c.b);
    rendererRef.current = r;
    c.danger = save().settings.danger;
    c.attach(r);
    // 처음 싸우는 사람에게는 병서를 먼저 펼친다. 덮는 동안 전투는 기다린다.
    if (save().helped) c.start();
    setCtl(c);
    // 개발 중에는 콘솔에서 전투를 들여다볼 수 있게 둔다.
    if (import.meta.env.DEV) (window as unknown as { __ctl?: BattleController }).__ctl = c;
    return () => {
      c.destroy();
      r.destroy();
      rendererRef.current = null;
    };
  }, [def, run]);

  useEffect(() => {
    if (ctl && !helped) setSheet('help');
  }, [ctl, helped]);

  useEffect(() => {
    ctl?.toggleDanger(settings.danger);
  }, [ctl, settings.danger]);

  // 글쇠: Esc 물리기, Enter 확정·넘기기, Tab 다음 부대, E 차례 넘기기
  useEffect(() => {
    if (!ctl) return;
    const onKey = (e: KeyboardEvent) => {
      if (sheet || ctl.result) return;
      if (e.key === 'Escape') ctl.cancel();
      else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (ctl.dialog || ctl.banner) ctl.advance();
        else void ctl.confirm();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        ctl.next();
      } else if (e.key.toLowerCase() === 'e') ctl.endTurn();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [ctl, sheet]);

  const drag = useRef<{ x: number; y: number; lx: number; ly: number; panned: boolean } | null>(null);
  const onDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, panned: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = rendererRef.current;
    if (!r) return;
    const d = drag.current;
    if (!d) {
      if (e.pointerType === 'mouse') r.hover = r.tileAt(e.clientX, e.clientY);
      return;
    }
    if (!d.panned && r.pannable && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) d.panned = true;
    if (d.panned) r.pan(e.clientX - d.lx, e.clientY - d.ly);
    d.lx = e.clientX;
    d.ly = e.clientY;
  };
  const onUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    drag.current = null;
    const r = rendererRef.current;
    if (!d || d.panned || !r || !ctl) return;
    const tile = r.tileAt(e.clientX, e.clientY);
    if (tile !== null) ctl.tap(tile);
    else if (ctl.dialog || ctl.banner) ctl.advance();
  };

  const closeHelp = () => {
    setSheet(null);
    if (!helped) useSave.getState().markHelped();
    ctl?.start();
  };

  const b = ctl?.b;
  const st = def.stratagem;
  const limit = def.turnLimit;
  const banner = ctl?.banner;
  const dialog = ctl?.dialog;
  const flash = ctl ? ctl.goalFlash >= ctl.version - 6 && ctl.goalFlash > 0 : false;
  const tone = banner
    ? banner.tone === 'ally' ? 'border-indigo-bright bg-indigo/90 text-white'
      : banner.tone === 'enemy' ? 'border-seal-bright bg-seal-deep/90 text-white'
        : banner.tone === 'skill' ? 'border-gilt bg-ink-950/90 text-gilt-bright'
          : banner.tone === 'good' ? 'border-jade bg-ink-950/90 text-hanji'
            : banner.tone === 'bad' ? 'border-seal-bright bg-ink-950/90 text-hanji'
              : 'border-ink-500 bg-ink-950/90 text-hanji'
    : '';

  return (
    <main className="relative flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-ink-700 bg-ink-900 pt-safe">
        <div className="flex h-11 items-center">
        <button type="button" onClick={() => { sfx('tap'); setSheet('menu'); }} aria-label="진영 메뉴" className="grid size-11 place-items-center text-hanji-dim">
          <Menu size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-serif text-[15.5px] leading-tight font-black text-hanji">{def.title}</h1>
        </div>
        <p className="shrink-0 px-1 font-pixel text-[12px] leading-none text-hanji-dim">
          <span className={b?.phase === 'enemy' ? 'text-seal-bright' : 'text-indigo-bright'}>{b?.phase === 'enemy' ? '적군' : '아군'}</span>
          <span className="px-1.5 text-ink-500">|</span>
          {b?.turn ?? 1}{limit ? <span className="text-hanji-mute">/{limit}</span> : ''}차례
        </p>
        <button
          type="button"
          aria-pressed={settings.danger}
          aria-label="적이 닿는 범위 보기"
          onClick={() => { sfx('tap'); useSave.getState().set({ danger: !settings.danger }); }}
          className={`grid size-11 place-items-center ${settings.danger ? 'text-seal-bright' : 'text-hanji-dim'}`}
        >
          {settings.danger ? <Eye size={20} /> : <EyeOff size={20} />}
        </button>
        <button type="button" onClick={() => { sfx('tap'); setSheet('help'); }} aria-label="병서 보기" className="grid size-11 place-items-center text-hanji-dim">
          <CircleHelp size={20} />
        </button>
        </div>
      </header>

      <div className={`flex min-h-8 shrink-0 items-center gap-2 border-b border-ink-700 px-3 py-1 transition-colors duration-700 short:min-h-7 short:py-0.5 ${flash ? 'bg-gilt/30' : 'bg-ink-850'}`}>
        <span className="shrink-0 rounded-sm bg-gilt px-1.5 text-[11px] leading-[18px] font-black text-[#231d15]">목표</span>
        <p className="min-w-0 flex-1 truncate text-[13px] font-bold text-hanji">{b?.goalText ?? def.goalText}</p>
        <p className="shrink-0 font-pixel text-[12px] leading-none text-gilt-bright">{ctl?.progress}</p>
      </div>

      <div className="relative min-h-0 flex-1 bg-ink-950">
        <canvas
          ref={canvasRef}
          className="pixel absolute inset-0 size-full touch-none"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={() => { drag.current = null; }}
          onPointerLeave={() => { if (rendererRef.current) rendererRef.current.hover = null; }}
        />
        {banner && (
          <div key={banner.key} className="pointer-events-none absolute inset-x-0 top-[34%] flex justify-center">
            <div className={`w-full animate-banner border-y-2 px-4 py-2.5 text-center ${tone}`}>
              <p className={`font-serif leading-tight font-black ${banner.tone === 'skill' ? 'text-[19px]' : 'text-[22px]'}`}>{banner.text}</p>
              {banner.sub && <p className="mt-0.5 text-[12.5px] font-semibold opacity-85">{banner.sub}</p>}
            </div>
          </div>
        )}
        {ctl?.log && !dialog && (
          <p aria-live="polite" className="pointer-events-none absolute bottom-1 left-1 max-w-[calc(100%-8px)] truncate rounded-sm bg-ink-950/80 px-1.5 py-0.5 text-[11.5px] leading-tight text-hanji-dim">
            {ctl.log}
          </p>
        )}
      </div>

      <div className="shrink-0 border-t border-ink-600 bg-ink-900 pb-safe">
        <div className="h-[104px] px-3 pt-2 short:h-[96px]">{ctl && <Info ctl={ctl} onMore={() => { sfx('tap'); setSheet('unit'); }} />}</div>
        <div className="flex h-[62px] items-start gap-2 px-3 pt-1.5 short:h-[52px] short:pt-0.5">
          {ctl && <Actions ctl={ctl} onStratagem={() => { sfx('tap'); setSheet('stratagem'); }} />}
        </div>
      </div>

      {dialog && (
        <div className="absolute inset-0 z-30 flex items-end">
          <button type="button" aria-label="계속" className="absolute inset-0" onClick={() => ctl?.advance()} />
          <div className="paper pointer-events-none relative w-full animate-rise rounded-t-xl px-4 pt-3.5 pb-safe">
            <div className="flex min-h-[156px] items-start gap-3 pb-3 short:min-h-[140px]">
              {!dialog.narrator && dialog.faction && (
                <div className="grid size-[76px] shrink-0 place-items-center rounded-md bg-[#cdbd98] ring-1 ring-[#a8956b]">
                  <Sprite id={dialog.sprite} faction={dialog.faction} scale={4} />
                </div>
              )}
              <div className="min-w-0 flex-1">
                {!dialog.narrator && <p className="text-[12.5px] font-black text-seal">{dialog.name}</p>}
                <p className={`font-serif text-[15.5px] leading-[1.7] text-[#231d15] ${dialog.narrator ? 'pt-2 text-center italic' : 'mt-0.5'}`}>{dialog.text}</p>
              </div>
            </div>
            <span aria-hidden className="absolute right-4 bottom-3 animate-pulse text-[12px] text-[#6b5b43]">▼ 눌러서 계속</span>
          </div>
        </div>
      )}

      {ctl?.result && (
        <Result def={def} view={ctl.result} onRetry={() => setRun((n) => n + 1)} onExit={onExit} onNext={onWon} />
      )}

      {sheet === 'help' && <Help theme={def.theme} onClose={closeHelp} />}
      {sheet === 'unit' && ctl?.focus && <UnitSheet ctl={ctl} u={ctl.focus} onClose={() => setSheet(null)} />}
      {sheet === 'stratagem' && st && (
        <Sheet title={`계책: ${st.name}`} onClose={() => setSheet(null)}>
          <p className="font-serif text-[15px] leading-relaxed text-[#2e261b]">{st.text}</p>
          <p className="mt-2 text-[12.5px] text-[#6b5b43]">전장마다 한 번만 쓸 수 있습니다. 부대의 행동을 쓰지 않습니다.</p>
          <div className="mt-4 mb-3 flex gap-2">
            <button type="button" onClick={() => setSheet(null)} className="h-12 rounded-lg border border-[#8e7d5c] px-5 text-[14px] font-bold text-[#3a3023]">아직</button>
            <button type="button" onClick={() => { setSheet(null); ctl?.fireStratagem(); }} className="btn-seal h-12 flex-1 rounded-lg text-[16px]">지금 쓴다</button>
          </div>
        </Sheet>
      )}
      {sheet === 'menu' && (
        <Sheet title="진영" onClose={() => setSheet(null)}>
          <Toggle label="소리" note="효과음을 낸다" on={settings.sound} onChange={(v) => useSave.getState().set({ sound: v })} />
          <Toggle label="빠른 진행" note="움직임과 적의 차례를 두 배 빠르게 본다" on={settings.fast} onChange={(v) => useSave.getState().set({ fast: v })} />
          <Toggle label="차례 자동 넘김" note="모든 부대가 움직이면 스스로 적의 차례로 넘어간다" on={settings.autoEnd} onChange={(v) => useSave.getState().set({ autoEnd: v })} />
          <Toggle label="적의 범위 표시" note="모든 적이 다음 차례에 닿는 칸을 붉게 보여 준다" on={settings.danger} onChange={(v) => useSave.getState().set({ danger: v })} />
          <div className="mt-4 mb-3 flex gap-2">
            <button type="button" onClick={onExit} className="h-12 flex-1 rounded-lg border border-[#8e7d5c] text-[14px] font-bold text-[#3a3023]">물러나기</button>
            <button type="button" onClick={() => { setSheet(null); setRun((n) => n + 1); }} className="h-12 flex-1 rounded-lg border border-[#8e7d5c] text-[14px] font-bold text-[#3a3023]">처음부터 다시</button>
          </div>
        </Sheet>
      )}
    </main>
  );
}
