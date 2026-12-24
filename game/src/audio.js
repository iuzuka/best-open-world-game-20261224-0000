// Procedural WebAudio: a gentle pentatonic harp loop, wind, birdsong,
// footsteps, and festival chimes. No audio files, nothing to download.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = 0;
let noteIndex = 0;

const SCALE = [261.6, 293.7, 329.6, 392.0, 440.0, 523.3, 587.3, 659.3];
const MELODY = [0, 2, 4, 5, 4, 2, 1, 2, 0, 2, 4, 7, 5, 4, 2, 1];

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startWind();
  } catch { ctx = null; }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', vol = 0.16, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(vol, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain); gain.connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

function startWind() {
  if (!ctx) return;
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.98 + white * 0.02;
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer; src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.05;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.025;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

// Called every frame; schedules the next harp note when due.
export function updateMusic(dt, night) {
  if (!ctx || muted) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = night ? 1.15 : 0.86;
    const step = MELODY[noteIndex % MELODY.length];
    noteIndex++;
    tone(SCALE[step], 1.6, 'triangle', 0.10);
    if (noteIndex % 4 === 0) tone(SCALE[step] / 2, 2.6, 'sine', 0.07);
    if (!night && Math.random() < 0.16) birdChirp();
  }
}

function birdChirp() {
  const base = 2400 + Math.random() * 900;
  tone(base, 0.12, 'sine', 0.035, 0, base * 1.25);
  tone(base * 1.1, 0.1, 'sine', 0.03, 0.16, base * 0.9);
}

export const sfxStep = (onRoad) => tone(onRoad ? 140 : 105, 0.07, 'triangle', 0.045, 0, 70);
export const sfxGallop = () => { tone(120, 0.08, 'triangle', 0.06, 0, 65); tone(100, 0.08, 'triangle', 0.05, 0.11, 60); };
export const sfxSplash = () => tone(500, 0.22, 'sine', 0.05, 0, 220);
export const sfxHop = () => tone(340, 0.16, 'sine', 0.06, 0, 560);
export const sfxTalk = () => { tone(660, 0.09, 'triangle', 0.07); tone(880, 0.12, 'triangle', 0.07, 0.08); };
export const sfxShard = () => { [880, 1174.7, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.09, i * 0.07)); };
export function sfxLantern() {
  [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone(f, 1.4, 'triangle', 0.13, i * 0.13));
  tone(261.6, 2.4, 'sine', 0.1, 0.1);
}
export function sfxFestival() {
  const seq = [523.3, 659.3, 784, 1046.5, 784, 1046.5, 1318.5, 1568];
  seq.forEach((f, i) => tone(f, 1.1, 'triangle', 0.14, i * 0.19));
  [261.6, 329.6, 392].forEach((f) => tone(f, 3.2, 'sine', 0.09, 0.2));
}
