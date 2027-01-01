import { ELEMENTS } from '../data/elements';
import { FEVER } from '../data/fever';
import type { ThemeId } from '../data/stages';
import { BOSS_TIER, bossTier, stageLabel, themeOf, wavesFor } from '../data/stages';
import { play, playCoin, type Sfx } from '../core/sound';
import { BattleRenderer } from '../render/battleRenderer';
import type { LootKind } from '../render/fx';
import { useGame } from '../store/gameStore';
import { useUi, type BattleMode, type Hud } from '../store/uiStore';
import {
  createBattle, hpRatio, igniteFever, living, runToEnd, stepBattle, syncAllies, TICK, type Battle, type BattleConfig,
} from './battle';
import { partyUnits, stageBoss, stageWave } from './encounterBuilder';
import { raidScore } from './guild';
import { DamageMeter } from './meter';
import { bossInfo } from './recommend';
import { partyOf, type Party } from './stats';

export interface SpecialBattle {
  mode: Exclude<BattleMode, 'stage' | 'boss'>;
  title: string;
  sub: string;
  foeName: string;
  theme: ThemeId;
  config: BattleConfig;
  onEnd: (won: boolean, battle: Battle) => void;
}

const MAX_STEPS_PER_FRAME = 6;
const HUD_INTERVAL = 0.15;

/**
 * 화면 상단 전투를 굴리는 단일 컨트롤러. React 바깥에서 requestAnimationFrame으로 그리고,
 * 전투 논리는 누적 시간을 100ms 틱으로 잘라 진행한다. 배속은 누적 속도만 바꾼다.
 */
class BattleController {
  private renderer: BattleRenderer | null = null;
  private battle: Battle | null = null;
  private mode: BattleMode = 'stage';
  private stage = 1;
  private party: Party | null = null;
  private special: SpecialBattle | null = null;
  private acc = 0;
  private lastTime = 0;
  private raf = 0;
  private hudIn = 0;
  private endIn = 0;
  /** 폭주 게이지는 사냥·보스전·토벌전을 오가도 이어진다 */
  private heat = { heat: 0, left: 0 };
  private readonly meter = new DamageMeter();
  private meterIn = 0;
  /** 전투 화면이 접혀 있는지(영웅 탭) */
  private folded = false;
  private paused = false;
  /** 재화가 빨려 도착했을 때 화면이 재화 바를 튕긴다 */
  onCollect: ((kind: LootKind) => void) | null = null;

  attach(canvas: HTMLCanvasElement): () => void {
    this.renderer = new BattleRenderer(canvas);
    this.renderer.onCollect = (kind) => {
      if (kind === 'box') play('drop');
      else playCoin();
      this.onCollect?.(kind);
    };
    const fit = () => {
      const box = canvas.getBoundingClientRect();
      this.folded = box.width === 0 || box.height === 0;
      if (this.folded) return;
      this.renderer?.resize(box.width, box.height, Math.min(3, window.devicePixelRatio || 1));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    if (!this.battle) this.startStage();
    this.lastTime = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.1, (now - this.lastTime) / 1000);
      this.lastTime = now;
      this.update(dt);
    };
    this.raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(this.raf);
      observer.disconnect();
      this.renderer = null;
    };
  }

  /** 그리지 않고 계산만 하는 때. 절전 모드이거나 전투 화면이 접혀 있다. */
  private get unseen(): boolean {
    return this.folded || useUi.getState().powerSave;
  }

  get busy(): boolean {
    return this.special !== null;
  }

  /** 끝나는 전투의 게이지를 받아 두고, 이어 쓸 초깃값을 돌려준다. */
  private feverSeed(): NonNullable<BattleConfig['fever']> {
    const f = this.battle?.fever;
    if (f) this.heat = { heat: f.heat, left: f.left };
    return { ...this.heat, auto: useGame.getState().settings.autoFever };
  }

  /** 가득 찬 게이지를 눌러서 터뜨린다. */
  ignite(): boolean {
    return this.battle !== null && igniteFever(this.battle);
  }

  /** 테스트용: 게이지를 가득 채운다. */
  fillFever(): void {
    if (this.battle?.fever) this.battle.fever.heat = 1;
    else this.heat = { heat: 1, left: 0 };
  }

  // ── 시작·종료 ────────────────────────────────────────────
  private startStage(): void {
    const s = useGame.getState();
    this.mode = 'stage';
    this.special = null;
    this.stage = s.stage;
    this.party = partyOf(s, 'stage');
    this.battle = createBattle({
      fever: this.feverSeed(),
      allies: partyUnits(this.party), allyTeam: this.party.teamMods,
      waves: [stageWave(s.stage, 0)], waveHeal: 0.2, intermission: 0.85,
    });
    this.endIn = 0;
    this.renderer?.reset();
    this.pushHud();
  }

  challengeBoss(): boolean {
    const s = useGame.getState();
    if (this.mode !== 'stage' || s.waves < wavesFor(s.stage)) return false;
    this.mode = 'boss';
    this.stage = s.stage;
    this.party = partyOf(s, 'stage');
    this.battle = createBattle({
      fever: this.feverSeed(),
      allies: partyUnits(this.party), allyTeam: this.party.teamMods, waves: [stageBoss(s.stage)], timeLimit: BOSS_TIER[bossTier(s.stage)].time,
    });
    this.endIn = 0;
    this.renderer?.reset();
    const boss = living(this.battle, 1)[0];
    this.renderer?.showBanner(boss?.init.name ?? '보스', `${stageLabel(s.stage)} ${BOSS_TIER[bossTier(s.stage)].name} · 약점 ${ELEMENTS[bossInfo(s.stage).weak].name}`, '#ff8f70');
    play('boss');
    s.bossChallenged();
    this.pushHud();
    return true;
  }

  /** 세이브를 바꾼 뒤 전투를 처음부터 다시 시작한다. */
  restart(): void {
    this.startStage();
  }

  startSpecial(special: SpecialBattle): boolean {
    if (this.special) return false;
    this.special = special;
    this.mode = special.mode;
    this.party = null;
    const fever = this.feverSeed();
    this.battle = createBattle(special.mode === 'raid' ? { ...special.config, fever } : special.config);
    this.endIn = 0;
    this.renderer?.reset();
    this.renderer?.showBanner(special.title, special.sub, '#ffb35c');
    play('boss');
    this.pushHud();
    return true;
  }

  /** 남은 전투를 즉시 계산한다. */
  skip(): void {
    if (!this.special || !this.battle || this.battle.over) return;
    runToEnd(this.battle);
    this.battle.events.length = 0;
    this.endIn = 0.15;
  }

  /** 보스전에서 물러난다. */
  retreat(): void {
    if (this.mode !== 'boss') return;
    useGame.getState().setAutoBoss(false);
    this.startStage();
  }

  private finish(): void {
    const b = this.battle;
    if (!b) return;
    const won = b.over === 'win';
    if (this.special) {
      const { onEnd } = this.special;
      play(won ? 'win' : 'lose');
      this.startStage();
      onEnd(won, b);
      return;
    }
    if (this.mode === 'boss') {
      const s = useGame.getState();
      if (won) {
        s.stageCleared(this.stage);
        play('win');
        this.startStage();
        const next = useGame.getState().stage;
        const moved = themeOf(next).id !== themeOf(this.stage - 1 || 1).id;
        this.renderer?.showBanner(`스테이지 ${stageLabel(next)}`, moved ? themeOf(next).name : '');
      } else {
        // 지면 자동 도전을 끄고 사냥으로 돌아가 성장할 시간을 준다.
        s.setAutoBoss(false);
        play('lose');
        const helped = s.bossLost();
        // 함께 세울 동료가 있으면 편성을 바꿔 볼 길을 알려 준다.
        const allies = Object.keys(s.heroes).length > 1 && s.unlocked.includes('slot2');
        useUi.getState().toast(
          helped ? '보스전 패배. [특가]에 보급 수레가 도착했습니다.'
            : allies ? `보스전 패배. 약점은 ${ELEMENTS[bossInfo(this.stage).weak].name}입니다. 편성에서 추천을 받아 보세요.`
              : '보스전 패배. 사냥을 반복합니다. 강해지면 다시 도전하세요.', 'bad');
        this.startStage();
      }
      return;
    }
    this.startStage();
  }

  // ── 프레임 ───────────────────────────────────────────────
  private update(dt: number): void {
    const speed = useGame.getState().speed;
    const b = this.battle;
    if (b) {
      if (b.over) {
        this.endIn -= dt;
        if (this.endIn <= 0) this.finish();
      } else {
        this.acc += dt * speed;
        let steps = 0;
        while (this.acc >= TICK && steps < MAX_STEPS_PER_FRAME && this.battle === b && !b.over) {
          this.acc -= TICK;
          steps += 1;
          this.tick(b);
        }
        if (steps === MAX_STEPS_PER_FRAME) this.acc = 0;
        // 보스를 쓰러뜨리면 마무리 연출과 전리품이 빨려 드는 시간을 준다.
        if (b.over) this.endIn = b.over === 'win' ? (this.mode === 'boss' ? 1.25 : 0.7) : 1.1;
      }
    }
    this.hudIn -= dt;
    if (this.hudIn <= 0) {
      this.hudIn = HUD_INTERVAL;
      this.pushHud();
    }
    if (!this.renderer) return;
    if (this.unseen) {
      this.paused = true;
      return;
    }
    // 쉬는 동안 바뀐 자리와 체력을 처음부터 다시 잡는다.
    if (this.paused) this.renderer.reset();
    this.paused = false;
    this.meterIn -= dt;
    if (this.meterIn <= 0 && b && useUi.getState().meterOn) {
      this.meterIn = 0.4;
      useUi.setState({ meter: this.meter.rows(b) });
    }
    const { settings, rank, gear } = useGame.getState();
    this.renderer.effectsOn = settings.effects;
    this.renderer.textMode = settings.damageText;
    this.renderer.rank = rank;
    this.renderer.enhance = Object.values(gear[0]?.enhance ?? {}).reduce((sum, n) => sum + n, 0);
    this.renderer.frame(this.battle, this.special?.theme ?? themeOf(this.stage).id, dt, speed);
  }

  private tick(b: Battle): void {
    if (!this.special) {
      const party = partyOf(useGame.getState(), 'stage');
      if (party !== this.party) {
        this.party = party;
        b.team[0] = party.teamMods;
        syncAllies(b, partyUnits(party), this.mode === 'stage');
      }
    }
    if (b.fever) b.fever.auto = useGame.getState().settings.autoFever;
    stepBattle(b);
    this.meter.step(b);
    if (b.events.length === 0) return;
    const events = b.events;
    b.events = [];
    if (!this.unseen) this.renderer?.consume(b, events);
    let hit: Sfx | null = null;
    let crit = false;
    for (const e of events) {
      if (e.t === 'hit' && e.kind !== 'dot') {
        if (e.crit) crit = true;
        else if (hit !== 'slash') hit = b.units.some((u) => u.uid === e.src && u.side === 0) ? 'slash' : 'hit';
      }
      if (e.t === 'skill') play(e.vfx === 'lightning' || e.vfx === 'quake' ? 'thunder' : 'skill');
      if (e.t === 'fever' && e.on) play('fever');
      const fell = e.t === 'death' && b.units.some((u) => u.uid === e.dst && u.side === 1) ? e.dst : 0;
      if (fell && this.mode === 'boss') {
        play('slain');
        this.spill(b, fell, [...Array<LootKind>(12).fill('gold'), 'gem', 'gem', 'gem', 'box', 'box']);
      }
      if (this.mode !== 'stage') continue;
      if (fell) {
        const d = useGame.getState().rewardKill(this.stage);
        const items: LootKind[] = ['gold', 'gold', 'gold'];
        if (d.box) items.push('box');
        if (d.ticket) items.push('gem');
        if (d.stone || d.scroll) items.push('shard');
        this.spill(b, fell, items);
      }
      if (e.t === 'waveClear') this.onWaveClear(b);
    }
    if (crit) play('crit');
    else if (hit) play(hit);
  }

  private spill(b: Battle, uid: number, items: LootKind[]): void {
    if (!this.unseen) this.renderer?.dropLoot(b, uid, items);
  }

  private onWaveClear(b: Battle): void {
    const s = useGame.getState();
    s.waveCleared();
    const { waves, autoBoss } = useGame.getState();
    // 사냥은 끝나지 않는다. 다음 무리를 이어 붙이고 전투 종료 판정을 되돌린다.
    b.waves = [stageWave(this.stage, waves)];
    b.waveIndex = -1;
    b.over = null;
    b.pause = b.intermission;
    b.events = [];
    if (autoBoss && waves >= wavesFor(this.stage)) this.challengeBoss();
  }

  private pushHud(): void {
    const b = this.battle;
    if (!b) return;
    const foe = b.units.find((u) => u.side === 1 && u.init.boss);
    // 여러 무리와 싸우는 전투는 남은 무리까지 합친 비율로 보여 준다.
    const total = b.waves.length;
    const crowd = total > 1 ? (total - b.waveIndex - 1 + hpRatio(b, 1)) / total : hpRatio(b, 1);
    const next: Hud = {
      mode: this.mode,
      title: this.special?.title ?? '',
      timeLimit: b.timeLimit,
      timeLeft: b.timeLimit > 0 ? Math.max(0, Math.ceil((b.timeLimit - b.t) * 10) / 10) : 0,
      foeHp: Math.round((foe ? Math.max(0, foe.hp) / foe.maxHp : crowd) * 200) / 200,
      foeName: this.special?.foeName ?? foe?.init.name ?? '',
      turn: b.turn,
      fever: b.fever ? Math.floor((b.fever.left > 0 ? b.fever.left / FEVER.time : b.fever.heat) * 100) / 100 : -1,
      raging: (b.fever?.left ?? 0) > 0,
      score: this.mode === 'raid' ? raidScore(b) : 0,
    };
    const prev = useUi.getState().hud;
    if ((Object.keys(next) as (keyof Hud)[]).some((k) => next[k] !== prev[k])) useUi.getState().setHud(next);
  }
}

export const battleController = new BattleController();
