// A tiny WebAudio synth: chimes for embers and lanterns, soft wind and
// birdsong underneath. Nothing loads; every sound is made here.
let ctx = null;
let master = null;

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5;
    master.connect(ctx.destination);
    windLoop();
    birdLoop();
  } catch { ctx = null; }
}

function tone(freq, at, dur, type = 'sine', vol = 0.16) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(vol, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(at); osc.stop(at + dur + 0.05);
}

export function chime() { // star-ember picked up
  if (!ctx) return;
  const t = ctx.currentTime;
  tone(1318, t, 0.5); tone(1975, t + 0.07, 0.6, 'sine', 0.1);
}

export function lanternLit() { // a waystone catches: a small rising chord
  if (!ctx) return;
  const t = ctx.currentTime;
  [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.11, 1.4, 'triangle', 0.15));
}

export function fanfare() {
  if (!ctx) return;
  const t = ctx.currentTime;
  [392, 523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, t + i * 0.16, 1.8, 'triangle', 0.16));
}

export function thock() { // bumping into the world
  if (!ctx) return;
  tone(140, ctx.currentTime, 0.12, 'triangle', 0.08);
}

function windLoop() {
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) { // brownish noise, smoothed
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function birdLoop() {
  if (!ctx) return;
  const chirp = () => {
    if (!ctx) return;
    const t = ctx.currentTime, base = 2200 + Math.random() * 1400;
    for (let i = 0; i < 3; i++) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, t + i * 0.16);
      osc.frequency.exponentialRampToValueAtTime(base * 1.35, t + i * 0.16 + 0.07);
      gain.gain.setValueAtTime(0, t + i * 0.16);
      gain.gain.linearRampToValueAtTime(0.035, t + i * 0.16 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 0.13);
      osc.connect(gain); gain.connect(master);
      osc.start(t + i * 0.16); osc.stop(t + i * 0.16 + 0.16);
    }
    setTimeout(chirp, 2600 + Math.random() * 5200);
  };
  setTimeout(chirp, 900);
}
