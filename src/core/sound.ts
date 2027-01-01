/** 외부 음원 없이 Web Audio로 합성하는 효과음. 소리마다 발진기와 잡음을 그때그때 만들어 쓰고 버린다. */
export type Sfx =
  // 화면
  | 'tap' | 'error' | 'buy' | 'coin' | 'flip'
  // 전투
  | 'hit' | 'slash' | 'crit' | 'skill' | 'thunder' | 'boss' | 'win' | 'lose'
  // 단조·성장
  | 'hammer' | 'drop' | 'rare' | 'equip' | 'enhance' | 'scrap' | 'level'
  // 해금·각성
  | 'levelup' | 'unlock' | 'oath'
  // 폭주·보스 처치·폭죽·휘장·채팅
  | 'fever' | 'slain' | 'firework' | 'tier' | 'pop'
  // 소환: 차징은 등급이 오를수록 음이 올라가고, 당첨은 화음이 두꺼워진다
  | 'entrance' | 'unveil' | 'unveilUR' | 'type'
  | 'summon' | 'charge1' | 'charge2' | 'charge3' | 'charge4' | 'jackpotSR' | 'jackpotSSR' | 'jackpotUR';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let hiss: AudioBuffer | null = null;
let enabled = true;
let broken = false;
let volume = 0.5;
const last = new Map<Sfx, number>();

/** 같은 소리가 너무 촘촘히 겹치지 않게 하는 최소 간격(ms) */
const GAP: Partial<Record<Sfx, number>> = {
  hit: 120, slash: 120, crit: 150, skill: 160, thunder: 200, coin: 60, flip: 45, hammer: 70, scrap: 70, enhance: 60, levelup: 800, pop: 250,
};

const level = () => (enabled ? volume * 0.6 : 0);

/** 끄면 울리고 있던 소리까지 바로 잦아든다. */
export function configureSound(on: boolean, loudness: number): void {
  enabled = on;
  volume = loudness;
  if (on) unlockSound();
  if (master && ctx) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.015);
}

/** 효과음과 배경음악이 함께 쓰는 오디오. 브라우저는 첫 조작 전까지 소리를 막으므로 그때까지는 null이다. */
export function openAudio(): AudioContext | null {
  if (broken || typeof AudioContext === 'undefined') return null;
  try {
    if (!ctx) {
      // 조작 전에 만들면 브라우저가 경고를 남긴다.
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
      // 아이폰에서 듣던 음악을 끊지 않고, 무음 스위치를 따른다.
      const { audioSession } = navigator as { audioSession?: { type: string } };
      if (audioSession) audioSession.type = 'ambient';
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = level();
      // 연타가 겹쳐도 찢어지지 않게 누른다.
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -14;
      limiter.ratio.value = 8;
      master.connect(limiter).connect(ctx.destination);
      hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = hiss.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running' && !document.hidden) void ctx.resume();
    return ctx;
  } catch {
    broken = true;
    return null;
  }
}

/** 첫 터치에서 부르고, 그 뒤로는 불러도 비용이 없다. */
export function unlockSound(): void {
  if (enabled) openAudio();
}

/** 화면을 끄거나 다른 앱으로 가면 소리를 통째로 재운다. 돌아오면 그 자리에서 잇는다. */
export function sleepAudio(asleep: boolean): void {
  if (!ctx || broken) return;
  void (asleep ? ctx.suspend() : ctx.resume()).catch(() => undefined);
}

interface Tone {
  type?: OscillatorType;
  /** 끝 주파수. 주면 미끄러진다. */
  to?: number;
  gain?: number;
  delay?: number;
  attack?: number;
}

function tone(freq: number, dur: number, { type = 'triangle', to, gain = 0.2, delay = 0, attack = 0.006 }: Tone = {}): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(attack, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

interface Noise {
  filter?: BiquadFilterType;
  /** 끝 주파수. 칼바람처럼 지나가는 소리를 만든다. */
  to?: number;
  q?: number;
  gain?: number;
  delay?: number;
  attack?: number;
}

function noise(dur: number, freq: number, { filter = 'lowpass', to, q = 0.8, gain = 0.1, delay = 0, attack = 0.003 }: Noise = {}): void {
  if (!ctx || !master || !hiss) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  src.buffer = hiss;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = filter;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(attack, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

/** 두드린 쇠막대의 배음(1 : 2.76 : 5.4 : 8.93). 정수배가 아니어서 쇳소리로 들린다. */
function clang(base: number, dur: number, gain: number, delay = 0): void {
  [1, 2.76, 5.4, 8.93].forEach((ratio, i) => tone(base * ratio, dur / (1 + i * 0.8), { type: 'sine', gain: gain / (1 + i * 0.7), delay, attack: 0.002 }));
}

function chord(notes: readonly number[], step: number, dur: number, gain: number, opts: Tone = {}): void {
  notes.forEach((n, i) => tone(n, dur, { ...opts, delay: (opts.delay ?? 0) + i * step, gain }));
}

/** 나팔처럼 두 줄을 살짝 어긋나게 겹친 음 */
function brass(freq: number, dur: number, gain: number, delay = 0): void {
  tone(freq, dur, { type: 'sawtooth', gain: gain * 0.42, delay, attack: 0.03 });
  tone(freq * 1.004, dur, { type: 'square', gain: gain * 0.24, delay, attack: 0.03 });
  tone(freq / 2, dur, { gain: gain * 0.6, delay, attack: 0.02 });
}

/** 북: 가죽이 처지는 낮은 울림과 채가 닿는 소리 */
function buk(delay: number, gain: number): void {
  tone(148, 0.34, { type: 'sine', to: 52, gain, delay, attack: 0.002 });
  noise(0.06, 900, { gain: gain * 0.5, delay });
}

/** 징: 어긋난 배음이 천천히 퍼지며 음이 살짝 내려앉는다 */
function jing(delay: number, gain: number): void {
  ([[138, 1], [207, 0.55], [283, 0.42], [391, 0.24], [562, 0.14]] as const).forEach(([f, k]) => tone(f, 2.4 - k * 0.4, { type: 'sine', to: f * 0.965, gain: gain * k, delay, attack: 0.03 }));
  noise(0.9, 2400, { filter: 'bandpass', to: 700, gain: gain * 0.25, delay, attack: 0.02 });
}

const RECIPES: Record<Sfx, () => void> = {
  tap: () => { tone(880, 0.045, { gain: 0.07, to: 660 }); noise(0.018, 3200, { filter: 'highpass', gain: 0.04 }); },
  error: () => { tone(196, 0.09, { type: 'square', gain: 0.06 }); tone(156, 0.13, { type: 'square', gain: 0.06, delay: 0.09 }); },
  buy: () => { tone(1320, 0.06, { gain: 0.08 }); tone(1760, 0.09, { gain: 0.08, delay: 0.05 }); clang(2100, 0.24, 0.05, 0.1); },
  coin: () => { tone(1240, 0.07, { gain: 0.07 }); tone(1650, 0.12, { gain: 0.06, delay: 0.045 }); },
  flip: () => { noise(0.05, 1800, { filter: 'bandpass', to: 5200, gain: 0.14 }); tone(700, 0.05, { gain: 0.05 }); },

  hit: () => { noise(0.055, 900, { gain: 0.12 }); tone(150, 0.06, { to: 80, gain: 0.08 }); },
  slash: () => { noise(0.1, 1400, { filter: 'bandpass', to: 5600, q: 1.6, gain: 0.13 }); noise(0.05, 800, { gain: 0.09, delay: 0.05 }); },
  crit: () => {
    noise(0.12, 2200, { filter: 'bandpass', to: 7000, q: 1.4, gain: 0.18 });
    tone(230, 0.12, { type: 'square', to: 70, gain: 0.08, delay: 0.03 });
    clang(1450, 0.16, 0.05, 0.04);
  },
  skill: () => { tone(260, 0.24, { type: 'sawtooth', to: 780, gain: 0.05, attack: 0.05 }); noise(0.26, 700, { filter: 'bandpass', to: 3400, q: 1.2, gain: 0.12, attack: 0.08 }); },
  thunder: () => { noise(0.05, 6000, { filter: 'highpass', gain: 0.18 }); noise(0.5, 500, { to: 90, gain: 0.26, delay: 0.02 }); },
  boss: () => { brass(73, 0.9, 0.3); brass(69, 1.0, 0.24, 0.32); noise(0.7, 260, { gain: 0.24 }); },
  win: () => { brass(392, 0.14, 0.2); brass(523, 0.14, 0.2, 0.12); brass(659, 0.5, 0.24, 0.24); chord([784, 1046], 0.05, 0.5, 0.08, { delay: 0.26 }); },
  lose: () => chord([392, 349, 294, 220], 0.17, 0.44, 0.13),

  // 깡! 방망이가 닿는 순간의 짧은 파열음 뒤로 쇳소리가 남는다.
  hammer: () => { noise(0.03, 4200, { filter: 'highpass', gain: 0.34 }); tone(190, 0.07, { to: 90, gain: 0.22 }); clang(1080 + Math.random() * 90, 0.42, 0.2); },
  drop: () => { tone(420, 0.1, { to: 640, gain: 0.13 }); noise(0.05, 1500, { gain: 0.08 }); },
  rare: () => chord([523, 659, 880], 0.06, 0.3, 0.14),
  equip: () => { noise(0.06, 2400, { filter: 'bandpass', gain: 0.16 }); clang(620, 0.2, 0.14, 0.04); },
  enhance: () => { clang(1500, 0.2, 0.14); tone(720, 0.16, { to: 1180, gain: 0.09, delay: 0.05 }); },
  scrap: () => { noise(0.14, 2600, { to: 700, gain: 0.2 }); clang(480, 0.1, 0.06); },
  level: () => chord([523, 784], 0.055, 0.16, 0.12),

  levelup: () => { chord([392, 523, 659, 784], 0.075, 0.26, 0.13); brass(1046, 0.42, 0.14, 0.3); },
  unlock: () => {
    noise(0.05, 3000, { filter: 'highpass', gain: 0.2 });
    clang(700, 0.3, 0.16);
    [392, 392, 523].forEach((n, i) => brass(n, 0.12, 0.2, 0.16 + i * 0.12));
    brass(659, 0.7, 0.24, 0.54);
    chord([784, 1046, 1318], 0.06, 0.7, 0.07, { delay: 0.56 });
  },
  oath: () => { clang(196, 1.8, 0.3); clang(294, 1.5, 0.16, 0.5); brass(147, 1.4, 0.18, 0.2); },

  fever: () => {
    noise(0.9, 300, { filter: 'bandpass', to: 4200, q: 0.7, gain: 0.26, attack: 0.18 });
    tone(82, 0.8, { type: 'sawtooth', to: 330, gain: 0.14, attack: 0.1 });
    brass(330, 0.5, 0.2, 0.42);
    brass(494, 0.6, 0.18, 0.5);
  },
  slain: () => { noise(0.6, 420, { to: 60, gain: 0.36 }); tone(98, 0.7, { to: 41, gain: 0.3 }); clang(520, 1.1, 0.14, 0.08); brass(523, 0.5, 0.16, 0.24); },
  firework: () => {
    [0, 0.35, 0.7, 1.15].forEach((d) => { noise(0.32, 1600, { to: 260, gain: 0.2, delay: d }); noise(0.4, 6500, { filter: 'highpass', gain: 0.05, delay: d + 0.08 }); });
    [523, 659, 784, 1046].forEach((n, i) => brass(n, i === 3 ? 0.9 : 0.16, 0.2, i * 0.13));
  },
  tier: () => { clang(880, 0.7, 0.14); [587, 740, 880, 1174].forEach((n, i) => brass(n, i === 3 ? 0.7 : 0.12, 0.17, 0.06 + i * 0.1)); },
  pop: () => tone(980, 0.06, { type: 'sine', to: 1380, gain: 0.05 }),

  summon: () => { tone(110, 0.8, { type: 'sawtooth', to: 330, gain: 0.07, attack: 0.2 }); noise(0.8, 400, { filter: 'bandpass', to: 1800, gain: 0.12, attack: 0.3 }); },
  charge1: () => { tone(262, 0.34, { to: 392, gain: 0.12, attack: 0.08 }); noise(0.3, 900, { filter: 'bandpass', to: 2400, gain: 0.09, attack: 0.1 }); },
  charge2: () => { tone(330, 0.38, { to: 554, gain: 0.13, attack: 0.08 }); tone(494, 0.38, { to: 831, gain: 0.07, attack: 0.1 }); noise(0.34, 1200, { filter: 'bandpass', to: 3600, gain: 0.11, attack: 0.1 }); },
  charge3: () => { chord([440, 554, 659], 0.05, 0.44, 0.1, { to: 1320, attack: 0.1 }); noise(0.42, 1500, { filter: 'bandpass', to: 6000, gain: 0.15, attack: 0.12 }); RECIPES.thunder(); },
  charge4: () => { tone(55, 0.9, { type: 'sawtooth', to: 220, gain: 0.2, attack: 0.2 }); chord([494, 622, 740], 0.05, 0.5, 0.11, { to: 1480, attack: 0.1 }); RECIPES.thunder(); noise(0.6, 300, { gain: 0.3, delay: 0.18 }); },
  jackpotSR: () => chord([523, 659, 784, 1046], 0.06, 0.4, 0.13),
  jackpotSSR: () => { chord([392, 494, 587, 784, 988], 0.07, 0.7, 0.14); brass(784, 0.7, 0.18, 0.34); clang(1568, 0.8, 0.07, 0.36); },
  // 등장 장면: 어둠을 가르는 섬광 → 일격과 함께 터지는 팡파르
  entrance: () => {
    buk(0.02, 0.4);
    noise(0.55, 500, { filter: 'bandpass', to: 5200, gain: 0.3, attack: 0.12 });
    tone(1400, 0.5, { type: 'sawtooth', to: 180, gain: 0.08, delay: 0.08 });
    tone(55, 1.2, { type: 'sine', to: 98, gain: 0.26, attack: 0.5, delay: 0.3 });
    [0.62, 0.84, 1.0, 1.12].forEach((d, i) => noise(0.12, 170, { gain: 0.16 + i * 0.04, delay: d }));
  },
  unveil: () => {
    buk(0, 0.5);
    jing(0.02, 0.2);
    [0.36, 0.48, 0.54].forEach((d) => buk(d, 0.26));
    noise(0.5, 300, { gain: 0.36 });
    clang(740, 0.9, 0.16);
    [330, 415, 494].forEach((n, i) => brass(n, 0.16, 0.2, 0.1 + i * 0.12));
    brass(659, 1.0, 0.25, 0.48);
    chord([659, 831, 988], 0.05, 0.9, 0.08, { delay: 0.5 });
  },
  unveilUR: () => {
    buk(0, 0.6);
    jing(0.02, 0.28);
    [0.24, 0.36, 0.42, 0.54, 0.6].forEach((d, i) => buk(d, 0.22 + i * 0.05));
    jing(0.66, 0.22);
    noise(0.8, 220, { gain: 0.42 });
    clang(587, 1.3, 0.18);
    clang(1174, 1.5, 0.1, 0.05);
    [220, 294, 370, 440, 587].forEach((n, i) => brass(n, 0.15, 0.2, 0.08 + i * 0.1));
    brass(740, 1.4, 0.26, 0.6);
    brass(370, 1.4, 0.16, 0.6);
    chord([740, 880, 1174, 1480, 1760], 0.06, 1.3, 0.08, { delay: 0.64 });
  },
  type: () => tone(620, 0.03, { type: 'square', gain: 0.018 }),
  jackpotUR: () => {
    noise(0.7, 240, { gain: 0.34 });
    [294, 370, 440, 587].forEach((n, i) => brass(n, 0.18, 0.2, i * 0.11));
    brass(740, 1.1, 0.26, 0.44);
    chord([880, 1174, 1480, 1760], 0.07, 1.1, 0.09, { delay: 0.46 });
    clang(1174, 1.4, 0.1, 0.46);
  },
};

export function play(sfx: Sfx): void {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const now = performance.now();
  if (now - (last.get(sfx) ?? -1e9) < (GAP[sfx] ?? 0)) return;
  last.set(sfx, now);
  RECIPES[sfx]();
}

// 도에서 시작해 오음계로 올라간다. 연달아 주울수록 높아지고, 잠시 끊기면 처음으로 돌아간다.
const COIN_SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24] as const;
let coinStep = 0;
let coinAt = 0;

/** 빨려 든 재화 하나. 이어질수록 음이 한 칸씩 오른다. */
export function playCoin(): void {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const now = performance.now();
  if (now - coinAt < 34) return;
  coinStep = now - coinAt < 420 ? Math.min(COIN_SCALE.length - 1, coinStep + 1) : 0;
  coinAt = now;
  const f = 988 * 2 ** ((COIN_SCALE[coinStep] ?? 0) / 12);
  tone(f, 0.05, { gain: 0.045 });
  tone(f * 1.335, 0.1, { gain: 0.04, delay: 0.028 });
}
