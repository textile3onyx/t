/**
 * 국악풍 배경음악. 음원 파일 없이 악보(score.ts)를 합성한다.
 * 곡은 처음 필요할 때 OfflineAudioContext로 한 번만 구워 되풀이한다. 그래서 재생 중에는 타이머도 계산도 없다.
 */
import { clamp, mulberry32 } from '../lib/math';
import { BATTLE, HUNT, type Score } from './score';
import { openAudio } from './sound';

export type MusicScene = 'hunt' | 'battle';

const SCORES: Record<MusicScene, Score> = { hunt: HUNT, battle: BATTLE };
const BEATS = 12;
/** 마지막 음의 여운(초). 곡 머리에 겹쳐 이음매를 지운다. */
const TAIL = 3.5;
const FADE = 0.7;
/** 음량 1일 때의 재생 크기와, 곡을 구울 때 맞추는 평균 세기 */
const LOUD = 0.75;
const RMS = 0.12;

const STEP: Record<string, number> = { C: 0, D: 2, F: 5, G: 7, A: 9 };
const freq = (note: string): number => 440 * 2 ** (((STEP[note[0] ?? 'A'] ?? 9) - 9) / 12 + Number(note[1]) - 4);

interface Note { at: number; len: number; note: string }

function parse(line: string): Note[] {
  let at = 0;
  return line.split(' ').filter(Boolean).flatMap((token) => {
    const [note = '-', beats = '1'] = token.split(':');
    const len = Number(beats);
    const out = { at, len, note };
    at += len;
    return note === '-' ? [] : [out];
  });
}

// ── 악기 ────────────────────────────────────────────────────────
type Ctx = OfflineAudioContext;
interface Desk { ctx: Ctx; out: AudioNode; kit: Map<string, AudioBuffer>; noise: () => number }

/** 미리 구워 둔 짧은 소리. 같은 음을 여러 번 쳐도 한 번만 만든다. */
function sample(d: Desk, key: string, seconds: number, fill: (data: Float32Array, rate: number) => void): AudioBuffer {
  const hit = d.kit.get(key);
  if (hit) return hit;
  const buffer = d.ctx.createBuffer(1, Math.ceil(seconds * d.ctx.sampleRate), d.ctx.sampleRate);
  fill(buffer.getChannelData(0), d.ctx.sampleRate);
  d.kit.set(key, buffer);
  return buffer;
}

function strike(d: Desk, buffer: AudioBuffer, at: number, gain: number, rate = 1): AudioBufferSourceNode {
  const src = d.ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  const g = d.ctx.createGain();
  g.gain.value = gain;
  src.connect(g).connect(d.out);
  src.start(Math.max(0, at));
  return src;
}

/** 가야금: 뜯은 줄(Karplus-Strong). 줄의 길이는 정수 표본이라 모자란 음정은 재생 속도로 맞춘다. */
function string(d: Desk, note: string, at: number, len: number, gain: number, bend: boolean): void {
  const hz = freq(note);
  const n = Math.round(d.ctx.sampleRate / hz + 0.5);
  const ring = hz < 250 ? 2.2 : 1.5;
  const buffer = sample(d, `s${n}`, ring, (out, rate) => {
    const line = new Float32Array(n);
    let soft = 0;
    for (let i = 0; i < n; i++) line[i] = soft += (d.noise() - soft) * 0.55;
    // 줄의 한쪽 끝에서 뜯은 소리
    const near = Math.max(1, Math.round(n * 0.14));
    const pluck = line.map((v, i) => v - (line[(i + n - near) % n] ?? 0) * 0.85);
    const loss = 0.001 ** (n / rate / ring);
    for (let i = 0; i < out.length; i++) {
      const k = i % n;
      const v = pluck[k] ?? 0;
      out[i] = v * Math.min(1, (out.length - i) / 1200);
      pluck[k] = loss * 0.5 * (v + (pluck[(k + 1) % n] ?? 0));
    }
  });
  const rate = (hz * (n - 0.5)) / d.ctx.sampleRate;
  const src = strike(d, buffer, at, gain, rate);
  const speed = src.playbackRate;
  // 꺾는 음: 반음 위에서 흘러내린다.
  if (bend) {
    speed.setValueAtTime(rate * 1.059, at);
    speed.exponentialRampToValueAtTime(rate, at + 0.13);
  }
  // 농현: 길게 끄는 음은 줄을 눌러 떤다.
  if (len > 0.75) {
    const sway = d.ctx.createOscillator();
    const depth = d.ctx.createGain();
    depth.gain.value = 0;
    sway.frequency.value = 5.1;
    depth.gain.setValueAtTime(0, at + 0.2);
    depth.gain.linearRampToValueAtTime(rate * 0.014, at + 0.55);
    sway.connect(depth).connect(speed);
    sway.start(at);
    sway.stop(at + ring);
  }
}

/** 대금과 태평소: 배음을 쌓은 관. 대금에는 바람 소리를 섞는다. */
function pipe(d: Desk, kind: Score['windKind'], note: string, at: number, len: number, gain: number): void {
  const { ctx } = d;
  const reed = kind === 'reed';
  const osc = ctx.createOscillator();
  const parts = reed ? [0, 0.7, 0.9, 1, 0.75, 0.5, 0.32, 0.2, 0.1] : [0, 1, 0.34, 0.2, 0.07, 0.04];
  osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(parts.length), new Float32Array(parts)));
  const hz = freq(note);
  osc.frequency.setValueAtTime(hz * (reed ? 0.965 : 0.98), at);
  osc.frequency.exponentialRampToValueAtTime(hz, at + 0.09);
  const sway = ctx.createOscillator();
  const depth = ctx.createGain();
  depth.gain.value = 0;
  sway.frequency.value = reed ? 6.2 : 4.8;
  depth.gain.setValueAtTime(0, at + Math.min(0.15, len * 0.3));
  depth.gain.linearRampToValueAtTime(hz * 0.013, at + Math.min(0.7, len * 0.8));
  sway.connect(depth).connect(osc.frequency);
  const env = ctx.createGain();
  const rise = reed ? 0.03 : 0.09;
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(gain, at + rise);
  env.gain.linearRampToValueAtTime(gain * 0.72, at + len * 0.8);
  env.gain.linearRampToValueAtTime(0, at + len + 0.1);
  osc.connect(env).connect(d.out);
  for (const node of [osc, sway]) {
    node.start(at);
    node.stop(at + len + 0.15);
  }
  if (reed) return;
  const breath = ctx.createBufferSource();
  breath.buffer = sample(d, 'air', 2, (out) => out.forEach((_, i) => void (out[i] = d.noise())));
  breath.loop = true;
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = hz * 2;
  band.Q.value = 1.4;
  const air = ctx.createGain();
  air.gain.value = 0.16;
  breath.connect(band).connect(air).connect(env);
  breath.start(at);
  breath.stop(at + len + 0.15);
}

/** 가죽: 떨어지는 음높이의 몸통에 채가 닿는 잡음을 얹는다. */
const skin = (from: number, to: number, decay: number, snap: number, tone: number) => (d: Desk) => (out: Float32Array, rate: number): void => {
  let phase = 0;
  let low = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / rate;
    phase += (2 * Math.PI * (to + (from - to) * Math.exp(-t * 28))) / rate;
    low += (d.noise() - low) * tone;
    out[i] = Math.sin(phase) * Math.exp(-t / decay) * Math.min(1, t * 900) + low * snap * Math.exp(-t * 62);
  }
};
const KUNG = skin(165, 92, 0.15, 0.5, 0.18);
const DUK = skin(620, 430, 0.035, 1.5, 0.75);
const BOOM = skin(130, 62, 0.3, 0.8, 0.1);

/** 징과 꽹과리: 서로 어긋난 배음이 따로 사그라든다. */
const METAL = (base: number, ring: number) => (out: Float32Array, rate: number): void => {
  for (const [k, amp, life] of [[1, 1, 1], [1.49, 0.5, 0.7], [2.03, 0.62, 0.5], [2.74, 0.34, 0.34], [3.83, 0.2, 0.2], [5.12, 0.12, 0.12]] as const) {
    // 표본마다 사인을 구하지 않고 점 하나를 돌리며 줄인다.
    const turn = (2 * Math.PI * base * k) / rate;
    const fade = Math.exp(-1 / (rate * ring * life));
    const [cos, sin] = [Math.cos(turn) * fade, Math.sin(turn) * fade];
    let [x, y] = [amp * 0.4, 0];
    for (let i = 0; i < out.length; i++) {
      out[i] = (out[i] ?? 0) + y * Math.min(1, (i / rate) * 260);
      [x, y] = [x * cos - y * sin, x * sin + y * cos];
    }
  }
};

function drum(d: Desk, kind: 'D' | 'K' | 'T' | 'G' | 'R', at: number, pulse: number, gain: number): void {
  const low = () => sample(d, 'kung', 0.7, KUNG(d));
  const high = () => sample(d, 'duk', 0.22, DUK(d));
  if (kind === 'D' || kind === 'K') strike(d, low(), at, gain * (kind === 'D' ? 1 : 0.72));
  if (kind === 'D' || kind === 'T' || kind === 'G') strike(d, high(), at, gain * (kind === 'D' ? 0.5 : 0.42));
  if (kind === 'G') strike(d, high(), at - Math.min(0.055, pulse * 0.3), gain * 0.2, 1.06);
  if (kind === 'R') for (let i = 0; i < 4; i++) strike(d, high(), at + (pulse * i) / 4, gain * (0.26 - i * 0.05), 1 + i * 0.02);
}

// ── 굽기 ────────────────────────────────────────────────────────
/** 한 장단씩 나눠 적는다. 한꺼번에 하면 느린 휴대폰에서 화면이 멈칫한다. */
async function write(d: Desk, s: Score, hall: AudioNode): Promise<void> {
  const bar = s.pulse * BEATS;
  for (const [b, line] of s.melody.entries()) {
    await new Promise((done) => setTimeout(done));
    const t0 = b * bar;
    const sing = line !== '';
    for (const n of parse(sing ? line : s.arpeggio)) {
      const len = n.len * s.pulse;
      string(d, n.note, t0 + n.at * s.pulse, len, sing ? 0.62 : 0.32, sing && (n.note[0] === 'C' || n.note[0] === 'F') && n.len >= 2);
    }
    for (const n of parse(s.wind[b] ?? '')) pipe(d, s.windKind, n.note, t0 + n.at * s.pulse, n.len * s.pulse, s.windKind === 'reed' ? 0.075 : 0.14);
    (s.bass[b] ?? []).forEach((note, half) => {
      for (const k of s.riff ?? [0]) string(d, note, t0 + (half * 6 + k) * s.pulse, s.pulse, k === 0 ? 0.5 : 0.34, false);
    });
    for (const [beat, kind] of Object.entries(s.drum)) drum(d, kind, t0 + Number(beat) * s.pulse, s.pulse, s.boom > 0 ? 0.3 : 0.26);
    if (s.boom > 0) for (const k of [0, 6]) strike(d, sample(d, 'boom', 1.2, BOOM(d)), t0 + k * s.pulse, s.boom * (k === 0 ? 1 : 0.6));
    if (s.gong.includes(b)) strike(d, sample(d, 'gong', 3.2, METAL(148, 1.5)), t0, 0.3);
    for (const k of s.bell) strike(d, sample(d, 'bell', 0.5, METAL(780, 0.14)), t0 + k * s.pulse, k === 2 || k === 8 ? 0.05 : 0.032);
  }
  // 아쟁이 낮게 깔린다.
  const total = bar * s.melody.length;
  const filter = d.ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 520;
  const bow = d.ctx.createGain();
  bow.gain.value = 0;
  for (let b = 0; b < s.melody.length; b += 2) {
    bow.gain.setValueAtTime(0.012, b * bar);
    bow.gain.linearRampToValueAtTime(0.034, (b + 1.1) * bar);
    bow.gain.linearRampToValueAtTime(0.012, (b + 2) * bar);
  }
  for (const note of ['D3', 'A3']) {
    const osc = d.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = freq(note);
    osc.connect(filter);
    osc.start(0);
    osc.stop(total);
  }
  filter.connect(bow).connect(d.out);
  bow.connect(hall);
}

/** 넓은 마당의 울림 */
function echo(d: Desk): ConvolverNode {
  const hall = d.ctx.createConvolver();
  hall.buffer = sample(d, 'hall', 1.5, (out, rate) => {
    let soft = 0;
    for (let i = 0; i < out.length; i++) out[i] = (soft += (d.noise() - soft) * 0.4) * Math.exp((-i / rate) * 3.6);
  });
  return hall;
}

/** 북소리처럼 튀는 봉우리만 둥글게 누른다. */
const soften = (v: number): number => {
  const over = Math.abs(v) - 0.5;
  return over <= 0 ? v : Math.sign(v) * (0.5 + 0.4 * Math.tanh(over / 0.4));
};

/** 여운을 곡 머리에 겹치고 평균 세기를 맞춘다. */
function settle(ctx: BaseAudioContext, raw: AudioBuffer, seconds: number): AudioBuffer {
  const n = Math.round(seconds * raw.sampleRate);
  const src = raw.getChannelData(0);
  const out = ctx.createBuffer(1, n, raw.sampleRate);
  const data = out.getChannelData(0);
  let sum = 0;
  for (let i = 0; i < n; i++) {
    const v = (src[i] ?? 0) + (src[n + i] ?? 0);
    data[i] = v;
    sum += v * v;
  }
  const gain = RMS / Math.sqrt(sum / n || 1);
  for (let i = 0; i < n; i++) data[i] = soften((data[i] ?? 0) * gain);
  return out;
}

export async function bake(scene: MusicScene, ctx: BaseAudioContext, rate = 24000): Promise<AudioBuffer> {
  const s = SCORES[scene];
  const seconds = s.pulse * BEATS * s.melody.length;
  const off = new OfflineAudioContext(1, Math.ceil((seconds + TAIL) * rate), rate);
  const out = off.createGain();
  const rng = mulberry32(scene === 'hunt' ? 7 : 11);
  const desk: Desk = { ctx: off, out, kit: new Map(), noise: () => rng() * 2 - 1 };
  const hall = echo(desk);
  const wet = off.createGain();
  wet.gain.value = 0.3;
  out.connect(off.destination);
  out.connect(hall).connect(wet).connect(off.destination);
  await write(desk, s, hall);
  return settle(ctx, await off.startRendering(), seconds);
}

// ── 재생 ────────────────────────────────────────────────────────
let enabled = false;
let volume = 0.5;
let wanted: MusicScene | null = null;
let hushed = false;
let bus: GainNode | null = null;
let now: { scene: MusicScene; src: AudioBufferSourceNode; gain: GainNode; from: number } | null = null;
/** 사냥 곡은 보스전이 끝나면 끊긴 곳부터 잇는다. */
let resumeAt = 0;
let broken = false;
const tracks = new Map<MusicScene, AudioBuffer | 'baking'>();

const level = () => (enabled ? clamp(volume, 0, 1) * LOUD * (hushed ? 0.3 : 1) : 0);

function track(ctx: AudioContext, scene: MusicScene): AudioBuffer | null {
  const hit = tracks.get(scene);
  if (hit) return hit === 'baking' ? null : hit;
  tracks.set(scene, 'baking');
  bake(scene, ctx).catch(() => bake(scene, ctx, 44100)).then(
    (buffer) => {
      tracks.set(scene, buffer);
      sync();
      // 사냥 곡을 튼 뒤에 전투 곡을 미리 구워 둔다.
      if (enabled && !tracks.has('battle')) track(ctx, 'battle');
    },
    () => {
      // 이 브라우저에서는 구울 수 없다. 음악 없이 간다.
      broken = true;
    },
  );
  return null;
}

/** 지금 설정과 장면에 맞게 곡을 틀거나 바꾸거나 멈춘다. */
function sync(): void {
  const scene = enabled && !broken ? wanted : null;
  if (!scene && !now) return;
  const ctx = openAudio();
  if (!ctx) return;
  if (!bus) {
    bus = ctx.createGain();
    bus.gain.value = level();
    bus.connect(ctx.destination);
  }
  bus.gain.setTargetAtTime(level(), ctx.currentTime, 0.12);
  if (now?.scene === scene) return;
  const next = scene ? track(ctx, scene) : null;
  // 새 곡이 아직 구워지는 중이면 지금 곡을 이어 간다.
  if (scene && !next) return;
  if (now) {
    const { src, gain, from } = now;
    if (now.scene === 'hunt' && src.buffer) resumeAt = (ctx.currentTime - from) % src.buffer.duration;
    gain.gain.setTargetAtTime(0, ctx.currentTime, FADE / 4);
    src.stop(ctx.currentTime + FADE * 1.5);
    now = null;
  }
  if (!scene || !next) return;
  const src = ctx.createBufferSource();
  src.buffer = next;
  src.loop = true;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(1, ctx.currentTime + (scene === 'battle' ? 0.15 : FADE));
  src.connect(gain).connect(bus);
  const offset = scene === 'hunt' ? resumeAt : 0;
  src.start(0, offset);
  now = { scene, src, gain, from: ctx.currentTime - offset };
}

export function configureMusic(on: boolean, loudness: number): void {
  enabled = on;
  volume = loudness;
  sync();
}

/** 지금 화면에 어울리는 곡. null이면 멈춘다. quiet면 등장 장면처럼 다른 소리가 앞설 때 낮춘다. */
export function setMusic(scene: MusicScene | null, quiet: boolean): void {
  wanted = scene;
  hushed = quiet;
  sync();
}

/** 첫 조작 뒤에 부른다. 브라우저는 그 전까지 소리를 막는다. */
export const unlockMusic = (): void => {
  if (enabled && !now) sync();
};
