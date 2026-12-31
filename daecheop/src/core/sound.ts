/*
 * 효과음. 음원 파일 없이 발진기와 잡음으로 만든다.
 * 브라우저는 첫 손짓 전에는 소리를 내지 않으므로, 첫 재생 때 문맥을 만든다.
 */
export type Sfx =
  | 'tap' | 'select' | 'move' | 'hit' | 'heavy' | 'weak' | 'arrow' | 'kill' | 'heal' | 'skill'
  | 'flood' | 'banner' | 'phase' | 'win' | 'lose' | 'deny' | 'star' | 'page';

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;
let on = true;

export function setSound(enabled: boolean): void {
  on = enabled;
}

function ready(): AudioContext | null {
  if (!on || typeof window === 'undefined') return null;
  try {
    if (!ctx) {
      ctx = new AudioContext();
      out = ctx.createGain();
      out.gain.value = 0.22;
      out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

/** 음 하나: 주파수를 `to`까지 미끄러뜨리며 사그라든다. */
function tone(type: OscillatorType, from: number, to: number, dur: number, gain: number, delay = 0): void {
  if (!ctx || !out) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** 잡음 한 줄기: 걸러서 타격음과 물소리를 만든다. */
function hiss(freq: number, to: number, dur: number, gain: number, delay = 0, type: BiquadFilterType = 'bandpass'): void {
  if (!ctx || !out || !noise) return;
  const t = ctx.currentTime + delay;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  src.buffer = noise;
  filter.type = type;
  filter.frequency.setValueAtTime(freq, t);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(out);
  src.start(t);
  src.stop(t + dur + 0.02);
}

const VOICES: Record<Sfx, () => void> = {
  tap: () => tone('square', 660, 620, 0.04, 0.25),
  select: () => { tone('square', 520, 520, 0.05, 0.3); tone('square', 780, 780, 0.07, 0.3, 0.05); },
  move: () => { hiss(900, 500, 0.06, 0.35); hiss(800, 420, 0.06, 0.3, 0.09); },
  hit: () => { hiss(1800, 300, 0.12, 0.9); tone('square', 220, 70, 0.1, 0.5); },
  heavy: () => { hiss(2400, 200, 0.2, 1.1); tone('sawtooth', 300, 50, 0.2, 0.7); tone('square', 880, 440, 0.08, 0.3); },
  weak: () => { hiss(1200, 500, 0.08, 0.5); tone('triangle', 300, 200, 0.07, 0.4); },
  arrow: () => { hiss(3200, 1200, 0.14, 0.5, 0, 'highpass'); },
  kill: () => { tone('square', 330, 60, 0.3, 0.5); hiss(700, 120, 0.3, 0.7); },
  heal: () => { tone('triangle', 520, 780, 0.12, 0.45); tone('triangle', 780, 1040, 0.14, 0.4, 0.09); },
  skill: () => { tone('sawtooth', 196, 392, 0.22, 0.45); tone('square', 392, 784, 0.26, 0.35, 0.12); hiss(400, 3000, 0.3, 0.4); },
  flood: () => { hiss(300, 1400, 0.9, 1.1, 0, 'lowpass'); hiss(2000, 500, 0.8, 0.5, 0.15); tone('sine', 70, 45, 0.9, 0.9); },
  banner: () => { tone('triangle', 147, 147, 0.5, 0.6); tone('triangle', 220, 220, 0.5, 0.35, 0.02); hiss(250, 120, 0.25, 0.6, 0, 'lowpass'); },
  phase: () => { tone('triangle', 196, 196, 0.2, 0.5); hiss(220, 110, 0.16, 0.5, 0, 'lowpass'); },
  win: () => { [392, 494, 587, 784].forEach((f, i) => tone('square', f, f, 0.22, 0.4, i * 0.13)); tone('triangle', 196, 196, 0.8, 0.5); },
  lose: () => { [330, 294, 247, 196].forEach((f, i) => tone('triangle', f, f * 0.97, 0.32, 0.5, i * 0.2)); },
  deny: () => { tone('square', 160, 120, 0.1, 0.35); },
  star: () => { tone('square', 988, 988, 0.07, 0.35); tone('square', 1319, 1319, 0.16, 0.35, 0.07); },
  page: () => { hiss(2600, 900, 0.09, 0.35, 0, 'highpass'); },
};

export function play(name: Sfx): void {
  if (!ready()) return;
  VOICES[name]();
}
