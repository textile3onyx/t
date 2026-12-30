/** 외부 음원 없이 WebAudio로 합성하는 효과음 */
export type Sfx =
  | 'tap' | 'hit' | 'crit' | 'hammer' | 'drop' | 'rare' | 'equip' | 'scrap' | 'level' | 'coin' | 'summon' | 'flip'
  | 'legend' | 'win' | 'lose' | 'boss' | 'error';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let enabled = true;
let volume = 0.5;
const last = new Map<Sfx, number>();

/** 같은 소리가 너무 촘촘히 겹치지 않게 하는 최소 간격(ms) */
const GAP: Partial<Record<Sfx, number>> = { hit: 110, crit: 140, coin: 60, flip: 45, hammer: 70, scrap: 70 };

export function configureSound(on: boolean, level: number): void {
  enabled = on;
  volume = level;
  if (master && ctx) master.gain.setTargetAtTime(on ? level * 0.5 : 0, ctx.currentTime, 0.02);
}

/** 브라우저는 첫 조작 전까지 소리를 막는다. 첫 터치에서 한 번 부른다. */
export function unlockSound(): void {
  if (!enabled) return;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = volume * 0.5;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    enabled = false;
  }
}

function tone(freq: number, dur: number, opts: { type?: OscillatorType; to?: number; gain?: number; delay?: number } = {}): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + (opts.delay ?? 0);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = opts.type ?? 'triangle';
  osc.frequency.setValueAtTime(freq, t);
  if (opts.to) osc.frequency.exponentialRampToValueAtTime(opts.to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(opts.gain ?? 0.2, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur: number, cutoff: number, gain: number, delay = 0): void {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t);
}

const chord = (notes: number[], step: number, dur: number, gain: number) =>
  notes.forEach((n, i) => tone(n, dur, { delay: i * step, gain }));

export function play(sfx: Sfx): void {
  if (!enabled || !ctx || ctx.state !== 'running') return;
  const now = performance.now();
  if (now - (last.get(sfx) ?? -1e9) < (GAP[sfx] ?? 0)) return;
  last.set(sfx, now);
  switch (sfx) {
    case 'tap': tone(520, 0.05, { gain: 0.07 }); break;
    case 'hit': noise(0.05, 900, 0.07); break;
    case 'crit': noise(0.09, 1800, 0.13); tone(240, 0.09, { type: 'square', to: 90, gain: 0.05 }); break;
    case 'hammer': noise(0.05, 5200, 0.3); tone(1180, 0.28, { to: 1120, gain: 0.16 }); tone(1770, 0.2, { gain: 0.07 }); break;
    case 'drop': tone(420, 0.12, { to: 640, gain: 0.12 }); break;
    case 'rare': chord([523, 659, 880], 0.06, 0.28, 0.13); break;
    case 'equip': tone(300, 0.08, { gain: 0.16 }); tone(610, 0.16, { delay: 0.06, gain: 0.14 }); break;
    case 'scrap': noise(0.12, 2600, 0.16); break;
    case 'level': chord([392, 523, 659, 784], 0.07, 0.3, 0.13); break;
    case 'coin': tone(1240, 0.07, { gain: 0.06 }); tone(1650, 0.1, { delay: 0.04, gain: 0.05 }); break;
    case 'summon': tone(120, 0.7, { type: 'sawtooth', to: 460, gain: 0.07 }); noise(0.6, 700, 0.1); break;
    case 'flip': noise(0.05, 3200, 0.12); tone(700, 0.05, { gain: 0.05 }); break;
    case 'legend': chord([392, 494, 587, 784, 988], 0.075, 0.6, 0.15); break;
    case 'win': chord([523, 659, 784, 1046], 0.1, 0.42, 0.15); break;
    case 'lose': chord([392, 349, 294], 0.16, 0.4, 0.12); break;
    case 'boss': tone(74, 0.9, { type: 'sawtooth', to: 52, gain: 0.2 }); noise(0.5, 300, 0.2); break;
    case 'error': tone(190, 0.12, { type: 'square', gain: 0.06 }); break;
  }
}
