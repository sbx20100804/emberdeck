// audio.js — every sound in EMBERDECK is synthesized live with WebAudio.
// No samples, no network: oscillators and filtered noise only.

let ctx = null;
let master = null;
let muted = false;
let padNodes = null;

export function audioReady() { return !!ctx; }
export function isMuted() { return muted; }

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startPad();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
  return muted;
}

// A slow, dark two-oscillator drone under everything — the spire breathing.
function startPad() {
  if (!ctx || padNodes) return;
  const g = ctx.createGain(); g.gain.value = 0.035;
  const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
  const o1 = ctx.createOscillator(); o1.type = 'triangle'; o1.frequency.value = 73.4;   // D2
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = 110.0;  // A2
  const o3 = ctx.createOscillator(); o3.type = 'sine'; o3.frequency.value = 146.8;     // D3
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 160;
  lfo.connect(lfoGain); lfoGain.connect(filt.frequency);
  o1.connect(filt); o2.connect(filt); o3.connect(filt);
  filt.connect(g); g.connect(master);
  o1.start(); o2.start(); o3.start(); lfo.start();
  padNodes = { g, o1, o2, o3 };
}

function tone(freq, dur, type = 'sine', vol = 0.22, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

function noise(dur, freq, vol = 0.2, type = 'bandpass', delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.9;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  card()      { noise(0.16, 1800, 0.10); tone(520, 0.1, 'triangle', 0.05, 760); },
  draw()      { noise(0.1, 2400, 0.05); },
  hit(big)    { noise(0.14, big ? 300 : 520, big ? 0.4 : 0.26, 'lowpass'); tone(big ? 90 : 140, 0.18, 'sine', 0.3, 45); },
  slash()     { noise(0.13, 3200, 0.16, 'highpass'); tone(880, 0.12, 'sawtooth', 0.04, 220); },
  block()     { tone(240, 0.14, 'square', 0.07, 180); noise(0.08, 900, 0.1); },
  burn()      { noise(0.3, 700, 0.14); tone(196, 0.3, 'sawtooth', 0.05, 98); },
  power()     { tone(392, 0.35, 'triangle', 0.14); tone(587, 0.4, 'triangle', 0.12, null, 0.09); tone(784, 0.5, 'sine', 0.1, null, 0.18); },
  heal()      { tone(523, 0.3, 'sine', 0.13); tone(659, 0.34, 'sine', 0.12, null, 0.1); tone(784, 0.44, 'sine', 0.11, null, 0.2); },
  coin()      { tone(1318, 0.12, 'square', 0.05); tone(1760, 0.22, 'square', 0.05, null, 0.07); },
  hurt()      { tone(160, 0.22, 'sawtooth', 0.16, 70); noise(0.16, 400, 0.2, 'lowpass'); },
  death()     { tone(320, 0.7, 'triangle', 0.2, 55); noise(0.5, 500, 0.16, 'lowpass'); },
  click()     { tone(660, 0.06, 'triangle', 0.07); },
  turn()      { tone(440, 0.14, 'triangle', 0.1); tone(660, 0.18, 'triangle', 0.09, null, 0.08); },
  victory()   { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.5, 'triangle', 0.15, null, i * 0.14)); },
  defeat()    { [392, 370, 349, 311].forEach((f, i) => tone(f, 0.65, 'triangle', 0.16, null, i * 0.24)); },
  potion()    { tone(740, 0.16, 'sine', 0.12, 1180); noise(0.12, 1600, 0.06); },
  relic()     { tone(880, 0.3, 'sine', 0.12); tone(1174, 0.42, 'sine', 0.11, null, 0.1); tone(1568, 0.55, 'sine', 0.09, null, 0.2); },
};
