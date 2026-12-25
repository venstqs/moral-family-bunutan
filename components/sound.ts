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
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** Paper giving way: crackling noise that rises as it tears. */
export function rip() {
  const a = audio();
  if (!a) return;
  const length = 0.42;
  const buffer = a.createBuffer(1, a.sampleRate * length, a.sampleRate);
  const data = buffer.getChannelData(0);
  let grain = 1;
  for (let i = 0; i < data.length; i++) {
    if (i % 90 === 0) grain = Math.random() ** 2;
    data[i] = (Math.random() * 2 - 1) * grain * (1 - i / data.length);
  }
  const source = a.createBufferSource();
  source.buffer = buffer;
  const filter = a.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(1400, a.currentTime);
  filter.frequency.exponentialRampToValueAtTime(5200, a.currentTime + length);
  const gain = a.createGain();
  gain.gain.value = 0.55;
  source.connect(filter).connect(gain).connect(a.destination);
  source.start();
}

/** Five wooden notes going up, for the name. */
export function cheer() {
  const a = audio();
  if (!a) return;
  [523, 659, 784, 1047, 1319].forEach((hz, i) => {
    const at = a.currentTime + i * 0.09;
    const osc = a.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = hz;
    const gain = a.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.22, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
    osc.connect(gain).connect(a.destination);
    osc.start(at);
    osc.stop(at + 0.5);
  });
}
