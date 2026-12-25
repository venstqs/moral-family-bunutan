// Sounds are made in the browser, so there are no audio files to download.
let ctx: AudioContext | undefined;
const KEY = 'bunutan-sound';

export const soundOn = () => {
  try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; }
};
export const setSound = (on: boolean) => {
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* Private browsing: lasts until reload. */ }
};

function audio() {
  if (!soundOn() || typeof AudioContext === 'undefined') return null;
  // Browsers block sound until the first tap or key press.
  if (!ctx && navigator.userActivation && !navigator.userActivation.hasBeenActive) return null;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(a: AudioContext, hz: number, at: number, length: number, volume: number, type: OscillatorType = 'sine') {
  const osc = a.createOscillator();
  osc.type = type;
  osc.frequency.value = hz;
  const gain = a.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(a.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

const SCALE = [0, 2, 4, 7, 9];
const pitch = (i: number) => 392 * 2 ** ((SCALE[i % 5] + 12 * (Math.floor(i / 5) % 3)) / 12);

/** Each parol has its own note. The five-note scale means any swipe sounds like a tune. */
export function chime(i: number, volume = 0.12) {
  const a = audio();
  if (!a) return;
  tone(a, pitch(i), a.currentTime, 0.9, volume);
  tone(a, pitch(i) * 2.76, a.currentTime, 0.25, volume * 0.35);
}

function noise(a: AudioContext, at: number, length: number, volume: number, type: BiquadFilterType, hz: number) {
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * length), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  const source = a.createBufferSource();
  source.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = hz;
  const gain = a.createGain();
  gain.gain.value = volume;
  source.connect(filter).connect(gain).connect(a.destination);
  source.start(at);
}

/** One note that slides from one pitch to another. */
function slide(a: AudioContext, from: number, to: number, at: number, length: number, volume: number, type: OscillatorType) {
  const osc = a.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  const gain = a.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(a.destination);
  osc.start(at);
  osc.stop(at + length);
}

/** The string giving way. */
export function snap() {
  const a = audio();
  if (!a) return;
  noise(a, a.currentTime, 0.16, 0.5, 'highpass', 1200);
  tone(a, 220, a.currentTime, 0.25, 0.25, 'triangle');
}

/** A whistle up, a thump, then crackle. */
export function firework() {
  const a = audio();
  if (!a) return;
  const t = a.currentTime;
  slide(a, 500, 1700, t, 0.55, 0.03, 'sine');
  noise(a, t + 0.55, 0.7, 0.7, 'lowpass', 260);
  for (let k = 0; k < 7; k++) noise(a, t + 0.75 + Math.random() * 0.6, 0.05, 0.12, 'highpass', 3000);
}

export function bells() {
  const a = audio();
  if (!a) return;
  [0, 0.55, 1.1, 1.65, 2.2].forEach((d, k) => {
    const hz = k % 2 ? 247 : 311;
    [[1, 0.16], [2, 0.08], [2.4, 0.06], [3.8, 0.03]].forEach(([m, v]) => tone(a, hz * m, a.currentTime + d, 1.9, v));
  });
}

/** The chorus of Jingle Bells, with a tambourine. */
export function carol() {
  const a = audio();
  if (!a) return;
  const beat = 0.22;
  const notes = [[4, 1], [4, 1], [4, 2], [4, 1], [4, 1], [4, 2], [4, 1], [7, 1], [0, 1.5], [2, 0.5], [4, 4]];
  let at = a.currentTime + 0.05;
  for (const [n, beats] of notes) {
    tone(a, 523 * 2 ** (n / 12), at, beat * beats * 1.1, 0.13, 'triangle');
    tone(a, 262 * 2 ** (n / 12), at, beat * beats, 0.05);
    noise(a, at, 0.08, 0.16, 'highpass', 5000);
    at += beat * beats;
  }
}

export function sizzle() {
  const a = audio();
  if (!a) return;
  noise(a, a.currentTime, 1.6, 0.18, 'highpass', 4500);
  chime(8);
}

export function bark() {
  const a = audio();
  if (!a) return;
  [0, 0.24].forEach((d) => {
    slide(a, 520, 210, a.currentTime + d, 0.13, 0.14, 'sawtooth');
    noise(a, a.currentTime + d, 0.09, 0.3, 'bandpass', 900);
  });
}

export function knock() {
  const a = audio();
  if (!a) return;
  [0, 0.16, 0.32].forEach((d) => {
    noise(a, a.currentTime + d, 0.09, 0.8, 'lowpass', 420);
    tone(a, 170, a.currentTime + d, 0.09, 0.2, 'triangle');
  });
}

/** Picking up a fruit. Each one is a step higher. */
export function pop(n: number) {
  const a = audio();
  if (!a) return;
  slide(a, 300, 900, a.currentTime, 0.09, 0.15, 'sine');
  tone(a, pitch(n), a.currentTime + 0.08, 0.5, 0.14);
}

/** Rising hum while the lantern powers up. */
export function powerUp() {
  const a = audio();
  if (!a) return;
  Array.from({ length: 12 }, (_, i) => tone(a, pitch(i) / 2, a.currentTime + i * 0.09, 0.3, 0.05 + i * 0.008, 'triangle'));
}

/** Four bars of bells for the light show. */
export function showTune() {
  const a = audio();
  if (!a) return;
  const bars = [[0, 4, 7, 12], [5, 9, 12, 17], [7, 11, 14, 19], [12, 16, 19, 24]];
  bars.forEach((bar, b) => bar.forEach((n, i) => {
    const at = a.currentTime + b * 0.72 + i * 0.18;
    tone(a, 523 * 2 ** (n / 12), at, 0.8, 0.13);
    if (i === 0) tone(a, 131 * 2 ** (n / 12), at, 0.9, 0.2, 'triangle');
  }));
  [0, 4, 7, 12].forEach((n) => tone(a, 523 * 2 ** (n / 12), a.currentTime + 2.95, 2.2, 0.1));
}

/** Two toots from the jeepney. */
export function horn() {
  const a = audio();
  if (!a) return;
  [0, 0.2].forEach((t) => [392, 494].forEach((hz) => tone(a, hz, a.currentTime + t, 0.15, 0.05, 'square')));
}
