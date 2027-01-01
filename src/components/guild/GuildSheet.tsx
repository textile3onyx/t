import { Check, Coins, FastForward, Flag, HandCoins, Lock, Swords } from 'lucide-react';
import { useState } from 'react';
import {
  ATTEND_REWARD, COOP_CHESTS, CREST_COLORS, CRESTS, DONATE, GUILD_FOUND_DIA, GUILD_NAME_MAX, GUILD_NAME_MIN, GUILD_SHOP, GUILD_SKILL_IDS, GUILD_SKILL_MAX, GUILD_SKILLS,
  GUILDS, guildSkillCost, RAID, raidReward, type CrestId,
} from '@/data/guild';
import { FEATURE_MAP, unlockMark } from '@/data/features';
import { getHero } from '@/data/heroes';
import { TITLE_MAP } from '@/data/profile';
import { killGold } from '@/data/stages';
import { guildChestsReady, guildLevel, guildPoints, guildRoster, guildSkillReady, raidBoard, raidSweepable } from '@/engine/guild';
import { launchRaid } from '@/engine/launch';
import { showGain } from '@/hooks/navigate';
import { useBusy } from '@/hooks/useBusy';
import { useNow } from '@/hooks/useNow';
import { play } from '@/core/sound';
import { useGame } from '@/store/gameStore';
import { useUi } from '@/store/uiStore';
import { Button } from '../ui/Button';
import { GameIcon } from '../ui/GameIcon';
import { Bar, Num, RedDot, Segmented } from '../ui/bits';
import { RewardLine } from '../ui/rewardView';
import { Sheet } from '../ui/Sheet';
import { Crest, CREST_NAME } from './Crest';

const close = () => useUi.setState({ sheet: null });

export function GuildSheet() {
  const id = useGame((s) => s.guild.id);
  return id ? <GuildHall /> : <JoinView />;
}

// ── 입단·창설 ─────────────────────────────────────────────
function JoinView() {
  const [founding, setFounding] = useState(false);
  const join = useGame((s) => s.joinGuild);
  return (
    <Sheet title={founding ? '문파 창설' : '문파'} onClose={close}>
      {founding ? <FoundForm onBack={() => setFounding(false)} /> : (
        <>
          <p className="text-sm leading-relaxed text-bone-dim">문파에 들어가면 매일 주화를 모으고, 흑이무기 토벌전에서 문파원들과 피해 순위를 겨룹니다.</p>
          <ul className="mt-3 space-y-2">
            {GUILDS.map((g) => (
              <li key={g.id} className="flex items-center gap-3 oriental-card p-3">
                <Crest crest={g.crest} color={g.color} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-1.5"><b className="truncate font-display text-base">{g.name}</b><span className="shrink-0 text-xs text-bone-mute">Lv.{g.level} · 19/20명</span></span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-bone-dim">{g.motto}</span>
                </span>
                <Button variant="primary" sfx={null} className="shrink-0 !px-3.5" onClick={() => { play(join(g.id) ? 'unlock' : 'error'); }}>가입</Button>
              </li>
            ))}
          </ul>
          <Button size="lg" className="mt-3 w-full" onClick={() => setFounding(true)}><Flag size={17} className="text-gold" aria-hidden="true" />내 문파 창설<span className="flex items-center gap-1 text-[13px]"><GameIcon name="dia" size={14} />{GUILD_FOUND_DIA}</span></Button>
          <p className="mt-3 text-center text-xs text-bone-mute">문파원은 게임이 움직이는 가상의 인물입니다.</p>
        </>
      )}
    </Sheet>
  );
}

function FoundForm({ onBack }: { onBack: () => void }) {
  const dia = useGame((s) => s.dia);
  const found = useGame((s) => s.foundGuild);
  const [name, setName] = useState('');
  const [crest, setCrest] = useState<CrestId>('shield');
  const [color, setColor] = useState(CREST_COLORS[0] ?? '#8c2a1e');
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const ok = found(name.trim(), crest, color);
        if (!ok) setError('한글·영문·숫자 2~8자로 적어 주세요.');
        play(ok ? 'oath' : 'error');
      }}
    >
      <div className="flex items-center gap-4 rounded-xl bg-soot-900 p-4">
        <Crest crest={crest} color={color} size={68} />
        <label className="min-w-0 flex-1 text-[13px] font-semibold text-bone-dim">
          문파 이름 ({GUILD_NAME_MIN}~{GUILD_NAME_MAX}자)
          <input
            value={name} maxLength={GUILD_NAME_MAX} onChange={(e) => { setName(e.target.value); setError(null); }} aria-invalid={error !== null}
            className="mt-1 h-11 w-full rounded-lg bg-soot-950 px-3 font-display text-lg font-bold text-bone outline-none focus-visible:shadow-[inset_0_0_0_2px_#ff9d57]"
          />
        </label>
      </div>
      {error && <p className="mt-2 text-sm font-semibold text-blood" role="alert">{error}</p>}
      <p className="mt-4 mb-1.5 text-sm font-bold">문장</p>
      <div className="grid grid-cols-8 gap-1">
        {CRESTS.map((c) => (
          <button key={c} type="button" aria-label={CREST_NAME[c]} aria-pressed={crest === c} onClick={() => { play('tap'); setCrest(c); }} className={`grid h-12 place-items-center rounded-lg ${crest === c ? 'bg-soot-600 shadow-[inset_0_0_0_2px_#ff9d57]' : 'bg-soot-800'}`}><Crest crest={c} color={color} size={30} /></button>
        ))}
      </div>
      <p className="mt-3 mb-1.5 text-sm font-bold">바탕색</p>
      <div className="grid grid-cols-8 gap-1">
        {CREST_COLORS.map((c, i) => (
          <button key={c} type="button" aria-label={`바탕색 ${i + 1}`} aria-pressed={color === c} onClick={() => { play('tap'); setColor(c); }} className="grid h-10 place-items-center rounded-lg text-white" style={{ background: c, boxShadow: color === c ? 'inset 0 0 0 2px #ffe2a8' : undefined }}>{color === c && <Check size={17} aria-hidden="true" />}</button>
        ))}
      </div>
      <div className="mt-5 flex gap-2">
        <Button size="lg" className="flex-1" onClick={onBack}>뒤로</Button>
        <Button size="lg" type="submit" variant="primary" sfx={null} className="flex-1" disabled={name.trim().length < GUILD_NAME_MIN || dia < GUILD_FOUND_DIA}><GameIcon name="dia" size={16} />{GUILD_FOUND_DIA} 창설</Button>
      </div>
    </form>
  );
}

// ── 문파 본관 ────────────────────────────────────────────
function GuildHall() {
  const guild = useGame((s) => s.guild);
  const now = useNow(true, 5000);
  const view = useUi((s) => s.guildView);
  const level = guildLevel(guild, now);
  const t = guild.today;
  return (
    <Sheet title="문파" onClose={close}>
      <div className="flex items-center gap-3 rounded-xl bg-soot-900 px-3 py-2.5">
        <Crest crest={guild.crest} color={guild.color} size={52} />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-xl leading-tight font-extrabold">{guild.name}</span>
          <span className="block text-[13px] text-bone-dim">Lv.{level} · 문파원 20명 · 오늘 {guildPoints(guild, now).toLocaleString('en-US')}점</span>
        </span>
        <span className="flex shrink-0 items-center gap-1 rounded-lg bg-soot-950 px-2.5 py-1.5 text-sm font-bold"><GameIcon name="guildCoin" size={17} /><span className="sr-only">문파 주화</span>{guild.coin.toLocaleString('en-US')}</span>
      </div>
      <Segmented
        className="mt-2.5" label="문파 메뉴" value={view}
        onChange={(v) => { play('tap'); useUi.setState({ guildView: v }); }}
        options={[
          { value: 'attend', label: '출석·기부', badge: !t.attended || guildChestsReady(guild, now) > 0 },
          { value: 'raid', label: '토벌전', badge: t.tries < RAID.tries },
          { value: 'skill', label: '기술', badge: guildSkillReady(guild) },
          { value: 'shop', label: '상점' },
        ]}
      />
      <div className="mt-3">
        {view === 'attend' && <AttendView now={now} />}
        {view === 'raid' && <RaidView now={now} />}
        {view === 'skill' && <SkillView />}
        {view === 'shop' && <ShopView />}
      </div>
    </Sheet>
  );
}

function AttendView({ now }: { now: number }) {
  const guild = useGame((s) => s.guild);
  const stage = useGame((s) => s.stage);
  const gold = useGame((s) => s.gold);
  const dia = useGame((s) => s.dia);
  const { guildAttend, guildDonate, claimCoop, leaveGuild } = useGame.getState();
  const [leaving, setLeaving] = useState(false);
  const t = guild.today;
  const points = guildPoints(guild, now);
  const ready = guildChestsReady(guild, now);
  const goldCost = Math.ceil(killGold(stage) * DONATE.gold.kills);
  const roster = guildRoster(guild, now);
  const last = COOP_CHESTS.at(-1)?.at ?? 1;
  return (
    <>
      <div className="grid grid-cols-3 gap-2">
        <Button className="relative flex-col !gap-1 !px-1 py-2.5" sfx={null} disabled={t.attended} onClick={() => showGain(guildAttend(), '문파 출석')}>
          <span className="flex items-center gap-1 text-sm"><Check size={15} className="text-patina" aria-hidden="true" />{t.attended ? '출석 완료' : '출석'}</span>
          <RewardLine reward={ATTEND_REWARD} size={13} className="justify-center text-xs" />
          {!t.attended && <RedDot />}
        </Button>
        <Button className="flex-col !gap-1 !px-1 py-2.5" sfx={null} disabled={t.gold >= DONATE.gold.times || gold < goldCost} onClick={() => showGain(guildDonate('gold') ? { guildCoin: DONATE.gold.coin } : null, '엽전 기부')}>
          <span className="flex items-center gap-1 text-sm"><HandCoins size={15} className="text-gold" aria-hidden="true" />기부 {t.gold}/{DONATE.gold.times}</span>
          <span className="flex items-center gap-1 text-xs"><GameIcon name="gold" size={13} /><Num value={goldCost} /></span>
        </Button>
        <Button className="flex-col !gap-1 !px-1 py-2.5" sfx={null} disabled={t.dia >= DONATE.dia.times || dia < DONATE.dia.dia} onClick={() => showGain(guildDonate('dia') ? { guildCoin: DONATE.dia.coin } : null, '여의주 기부')}>
          <span className="flex items-center gap-1 text-sm"><Coins size={15} className="text-[#ff7a86]" aria-hidden="true" />기부 {t.dia}/{DONATE.dia.times}</span>
          <span className="flex items-center gap-1 text-xs"><GameIcon name="dia" size={13} />{DONATE.dia.dia}</span>
        </Button>
      </div>
      <p className="mt-1.5 text-xs text-bone-mute">엽전 기부는 주화 {DONATE.gold.coin}개, 여의주 기부는 주화 {DONATE.dia.coin}개를 받습니다.</p>

      <section className="mt-3 oriental-card px-3.5 py-3">
        <h3 className="flex items-baseline justify-between text-sm font-bold">협동 보따리<span className="text-[13px] text-bone-dim">오늘의 활동 {points.toLocaleString('en-US')}/{last}</span></h3>
        <Bar value={points / last} color="#8fc3ff" className="mt-2 h-2.5" label="문파 활동 점수" />
        <ul className="mt-2.5 grid grid-cols-3 gap-2">
          {COOP_CHESTS.map((c, i) => (
            <li key={c.at} className={`flex flex-col items-center gap-1 rounded-lg px-1 py-2 text-xs ${i < t.chests ? 'bg-soot-900 opacity-55' : points >= c.at ? 'bg-[#0e4a52]' : 'bg-soot-900'}`}>
              <b className="flex items-center gap-1">{i < t.chests ? <><Check size={13} aria-hidden="true" />받음</> : `${c.at}점`}</b>
              <RewardLine reward={c.reward} size={13} className="justify-center text-[11px]" />
            </li>
          ))}
        </ul>
        <Button variant={ready > 0 ? 'primary' : 'secondary'} className="mt-2.5 w-full" sfx={null} disabled={ready < 1} onClick={() => showGain(claimCoop(), '협동 보따리')}>{ready > 0 ? `보따리 ${ready}개 받기` : '문파원들이 점수를 모으는 중'}</Button>
      </section>

      <h3 className="mt-4 mb-1 text-sm font-bold">문파원의 오늘</h3>
      <ul className="text-[13px]">
        {roster.map((m) => (
          <li key={m.name} className="flex items-center gap-2 border-t border-soot-700 py-2 first:border-0">
            <span className="w-12 shrink-0 text-xs text-bone-mute">{m.role}</span>
            <span className="min-w-0 flex-1 truncate font-semibold">{m.name}</span>
            <span className={`shrink-0 text-xs font-bold ${m.attended ? 'text-patina' : 'text-bone-mute'}`}>{m.attended ? '출석' : '미접속'}</span>
            <span className="w-16 shrink-0 text-right text-xs text-bone-dim">기부 {m.donated}</span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => {
          if (!leaving) return setLeaving(true);
          leaveGuild();
          play('tap');
        }}
        className={`mt-3 h-10 w-full rounded-lg text-[13px] font-semibold ${leaving ? 'bg-[#6d1a22] text-[#ffe3df]' : 'text-bone-mute hover:bg-soot-800'}`}
      >
        {leaving ? '한 번 더 누르면 탈퇴합니다. 주화와 기술은 남습니다.' : '문파 탈퇴'}
      </button>
    </>
  );
}

function RaidView({ now }: { now: number }) {
  const guild = useGame((s) => s.guild);
  const nick = useGame((s) => s.profile.name);
  const busy = useBusy();
  const board = raidBoard(guild, nick, now);
  const place = board.findIndex((r) => r.me) + 1;
  const above = board[place - 2];
  const mine = board[place - 1];
  const left = RAID.tries - guild.today.tries;
  const top = board[0]?.damage ?? 1;
  return (
    <>
      <section className="relative overflow-hidden rounded-xl bg-[radial-gradient(circle_at_82%_30%,#c2451c88,transparent_58%),linear-gradient(160deg,#4a1712,#0c101d)] px-4 py-3.5">
        <p className="text-xs font-bold text-[#ffb98a]">거대 보스 · {RAID.time}초 피해 측정</p>
        <p className="font-display text-2xl leading-tight font-extrabold">{RAID.name}</p>
        <p className="mt-1 max-w-[270px] text-[13px] leading-snug text-[#e6cfc2]">방어력이 없어 공격력이 그대로 점수가 됩니다. 주기적인 숨결은 보호막으로 버티세요. 스테이지·보스덱이 그대로 나갑니다.</p>
        <div className="mt-3 flex items-end justify-between gap-3">
          <p className="text-[13px] leading-tight text-[#e6cfc2]">내 순위 <b className="ml-1 font-display text-[26px] leading-none text-gold">{place}위</b><br />최고 피해 <b className="text-bone"><Num value={guild.today.best || guild.best} /></b></p>
          <Button size="lg" variant="primary" className="shrink-0" disabled={left < 1 || busy} onClick={() => { close(); launchRaid(); }}><Swords size={17} aria-hidden="true" />{left < 1 ? '오늘 도전 완료' : busy ? '전투 중' : `토벌 출격 ${left}/${RAID.tries}`}</Button>
        </div>
        <Button
          className="mt-2 w-full" sfx={null} disabled={!raidSweepable(guild)}
          onClick={() => {
            const got = useGame.getState().raidSweep();
            showGain(got?.reward ?? null, `토벌 소탕 ${got?.runs ?? 0}회 · 문파 ${got?.place ?? place}위`);
          }}
        >
          <FastForward size={16} aria-hidden="true" />
          {left < 1 ? '오늘 토벌을 모두 마쳤습니다' : guild.today.tries === 0 ? '한 번 직접 싸우면 즉시 소탕이 열립니다' : <>즉시 소탕 {left}회 <span className="text-xs text-bone-dim">피해 <Num value={guild.today.best} /> 기준</span></>}
        </Button>
      </section>
      {place > 1 && above && mine && mine.damage > 0 && (
        <p className="mt-2 oriental-card px-3 py-2 text-[13px] text-bone-dim"><b className="text-bone">{above.name}</b>까지 피해 <b className="text-ember"><Num value={above.damage - mine.damage} /></b> 남았습니다.</p>
      )}
      <ol className="mt-3">
        {board.map((r, i) => (
          <li key={`${r.name}${r.me}`} className={`relative flex h-10 items-center gap-2 overflow-hidden rounded-lg px-2.5 text-[13px] ${r.me ? 'my-1 bg-[#2a1a34] shadow-[inset_0_0_0_1.5px_#ffb35c]' : i % 2 ? '' : 'bg-soot-800'}`}>
            <span className="absolute inset-y-0 left-0 bg-ember/12" style={{ width: `${(r.damage / top) * 100}%` }} aria-hidden="true" />
            <b className={`relative w-7 shrink-0 text-center font-display text-base ${i === 0 ? 'text-gold' : i === 1 ? 'text-[#d3dbe6]' : i === 2 ? 'text-[#e0a070]' : 'text-bone-mute'}`}>{i + 1}</b>
            <span className="relative min-w-0 flex-1 truncate font-bold">{r.name}<span className="ml-1.5 text-xs font-medium text-bone-mute">{r.role}</span></span>
            <span className="relative shrink-0 font-bold">{r.damage > 0 ? <Num value={r.damage} /> : '기록 없음'}</span>
          </li>
        ))}
      </ol>
      <h3 className="mt-3 mb-1 text-sm font-bold">순위 보상</h3>
      <ul className="oriental-card px-3 text-[13px]">
        {([[1, '1위'], [3, '2~3위'], [10, '4~10위'], [20, '11~20위']] as const).map(([p, label]) => (
          <li key={p} className="flex items-center justify-between border-t border-soot-700 py-2 first:border-0"><span className="text-bone-dim">{label}</span><RewardLine reward={raidReward(p)} size={14} className="text-[13px]" /></li>
        ))}
      </ul>
    </>
  );
}

function SkillView() {
  const guild = useGame((s) => s.guild);
  const learn = useGame((s) => s.learnGuildSkill);
  return (
    <ul className="space-y-2">
      {GUILD_SKILL_IDS.map((id) => {
        const def = GUILD_SKILLS[id];
        const lv = guild.skills[id];
        const cost = guildSkillCost(lv);
        const max = lv >= GUILD_SKILL_MAX;
        const pct = (n: number) => `+${(n * def.per * 100).toFixed(1)}%`;
        return (
          <li key={id} className="flex items-center gap-3 oriental-card p-3">
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline gap-2"><b className="font-display text-base">{def.name}</b><span className="text-xs text-bone-mute">Lv.{lv}/{GUILD_SKILL_MAX}</span></span>
              <span className="mt-0.5 block text-[13px] text-bone-dim">{def.desc} <b className="text-patina">{pct(lv)}</b>{!max && <> → <b className="text-patina">{pct(lv + 1)}</b></>}</span>
              <Bar value={lv / GUILD_SKILL_MAX} color="#8fc3ff" className="mt-1.5 h-1.5" label={`${def.name} 레벨`} />
            </span>
            <Button variant="primary" sfx={null} className="w-[92px] shrink-0 flex-col !gap-0.5 !px-1 py-1.5" disabled={max || guild.coin < cost} onClick={() => play(learn(id) ? 'level' : 'error')}>
              {max ? '최대' : '연마'}{!max && <span className="flex items-center gap-1 text-xs"><GameIcon name="guildCoin" size={13} />{cost}</span>}
            </Button>
          </li>
        );
      })}
      <li className="px-1 text-xs text-bone-mute">문파를 옮겨도 기술은 그대로 적용됩니다.</li>
    </ul>
  );
}

function ShopView() {
  const guild = useGame((s) => s.guild);
  const earned = useGame((s) => s.profile.earned);
  const unlocked = useGame((s) => s.unlocked);
  const buy = useGame((s) => s.buyGuildGood);
  const toast = useUi((s) => s.toast);
  return (
    <ul className="space-y-1.5">
      {GUILD_SHOP.map((g) => {
        const used = guild.shop[g.id] ?? 0;
        const own = g.title !== undefined && earned.includes(g.title);
        const sold = own || (g.limit !== undefined && used >= g.limit);
        const locked = g.need && !unlocked.includes(g.need) ? FEATURE_MAP.get(g.need) : undefined;
        return (
          <li key={g.id} className="flex min-h-14 items-center gap-3 oriental-card px-3 py-2">
            <span className="min-w-0 flex-1">
              <b className="block truncate text-sm">{g.name}</b>
              <span className="block text-xs text-bone-mute">{g.title ? TITLE_MAP.get(g.title)?.how ?? '전용 칭호' : g.shards ? '가진 UR 동료 중 한 명의 조각' : ''}{g.limit !== undefined && `${g.shards ? ' · ' : ''}이번 주 ${used}/${g.limit}`}</span>
            </span>
            <Button
              sfx={null} variant={sold || locked ? 'secondary' : 'primary'} className="w-[92px] shrink-0 !gap-1 !px-1" disabled={sold || !!locked || guild.coin < g.price}
              onClick={() => {
                const got = buy(g.id);
                if (!got) {
                  play('error');
                  toast(g.shards ? '조각을 받을 UR 동료가 없습니다.' : '지금은 살 수 없습니다.', 'bad');
                } else if ('reward' in got) showGain(got.reward, g.name);
                else {
                  play('buy');
                  toast('heroId' in got ? `${getHero(got.heroId).name} 조각을 받았습니다.` : `새 칭호: ${TITLE_MAP.get(got.title)?.name ?? ''}`, 'good');
                }
              }}
            >
              {locked ? <span className="flex items-center gap-1 text-xs"><Lock size={13} aria-hidden="true" />{unlockMark(locked)}</span> : own ? '보유' : sold ? '매진' : <><GameIcon name="guildCoin" size={15} />{g.price.toLocaleString('en-US')}</>}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}
