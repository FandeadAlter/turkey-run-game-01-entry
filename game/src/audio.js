// Bramble's Great Escape — all sound is synthesised with WebAudio.
// No audio files: every gobble, boing, chirp and thud is an oscillator
// (or filtered noise) shaped in code. Mute is a single gain node.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;

/** Create the audio context on the first user gesture (browsers require it). */
export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function isMuted() {
  return muted;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq) {
  if (!ctx || !master) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

export const sfx = {
  click() {
    tone(660, 0.07, 'triangle', 0.25);
  },
  jump() {
    tone(280, 0.18, 'sine', 0.3, 0, 620);
  },
  slide() {
    noiseBurst(0.16, 0.18, 900);
  },
  pickup() {
    tone(880, 0.09, 'triangle', 0.3);
    tone(1320, 0.12, 'triangle', 0.25, 0.07);
  },
  feather() {
    tone(1046, 0.1, 'sine', 0.3);
    tone(1568, 0.16, 'sine', 0.28, 0.08);
  },
  hit() {
    noiseBurst(0.22, 0.5, 500);
    tone(140, 0.25, 'square', 0.3, 0, 70);
  },
  gobble() {
    // Three quick descending clucks — Bramble's signature sound.
    tone(520, 0.09, 'square', 0.22, 0, 380);
    tone(470, 0.09, 'square', 0.22, 0.11, 340);
    tone(430, 0.16, 'square', 0.24, 0.22, 300);
  },
  caught() {
    tone(392, 0.22, 'sawtooth', 0.25);
    tone(311, 0.22, 'sawtooth', 0.25, 0.2);
    tone(233, 0.5, 'sawtooth', 0.28, 0.4, 160);
  },
  escaped() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.3, i * 0.11));
    tone(1568, 0.5, 'triangle', 0.25, 0.55);
  },
};

// A light plucky loop (C major pentatonic) that keeps the run cheerful.
const MELODY = [523, 587, 659, 784, 880, 784, 659, 587, 523, 659, 784, 1046, 880, 784, 659, 523];
let melodyStep = 0;

export function startMusic() {
  if (!ctx || musicTimer) return;
  musicTimer = window.setInterval(() => {
    if (muted) return;
    const note = MELODY[melodyStep % MELODY.length];
    melodyStep += 1;
    tone(note, 0.22, 'triangle', 0.08);
    if (melodyStep % 4 === 0) tone(note / 2, 0.3, 'sine', 0.06);
  }, 210);
}

export function stopMusic() {
  if (musicTimer) {
    window.clearInterval(musicTimer);
    musicTimer = null;
  }
}
