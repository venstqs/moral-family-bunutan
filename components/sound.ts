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

/** The string giving way. */
export function snap() {
  const a = audio();
  if (!a) return;
  const length = 0.16;
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * length), a.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
  const source = a.createBufferSource();
  source.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 1200;
  const gain = a.createGain();
  gain.gain.value = 0.5;
  source.connect(filter).connect(gain).connect(a.destination);
  source.start();
  tone(a, 220, a.currentTime, 0.25, 0.25, 'triangle');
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
