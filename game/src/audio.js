// audio.js — all sound is synthesised with WebAudio (oscillators + filtered
// noise): zero audio assets, zero copyright risk. M toggles mute; the
// context only starts after the first user gesture, per browser rules.

let ctx = null;
let muted = false;
let ambientNodes = null;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (ambientNodes) ambientNodes.gain.gain.value = muted ? 0 : 0.035;
  return muted;
}

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.15, slideTo = null, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noise(dur, vol = 0.12, filterFreq = 1200, delay = 0) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t);
}

// Named effects the rest of the game asks for by name.
export function sfx(name) {
  switch (name) {
    case 'click': tone(660, 0.06, 'triangle', 0.08); break;
    case 'card': noise(0.12, 0.10, 2400); tone(440, 0.08, 'triangle', 0.06, 660); break;
    case 'attack': noise(0.16, 0.16, 900); tone(180, 0.14, 'sawtooth', 0.10, 60); break;
    case 'block': tone(220, 0.12, 'square', 0.07, 180); noise(0.08, 0.06, 700); break;
    case 'burn': noise(0.3, 0.10, 1600); tone(320, 0.25, 'sawtooth', 0.05, 90); break;
    case 'hurt': tone(140, 0.2, 'sawtooth', 0.14, 70); break;
    case 'heal': tone(523, 0.18, 'sine', 0.10); tone(784, 0.24, 'sine', 0.10, null, 0.1); break;
    case 'gold': tone(1320, 0.09, 'triangle', 0.10); tone(1760, 0.14, 'triangle', 0.10, null, 0.07); break;
    case 'death': tone(300, 0.45, 'sawtooth', 0.12, 40); noise(0.4, 0.12, 500); break;
    case 'victory': [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.28, 'triangle', 0.12, null, i * 0.13)); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.2)); break;
    case 'enrage': tone(98, 0.7, 'sawtooth', 0.16, 196); noise(0.6, 0.14, 600); break;
    case 'relic': tone(880, 0.2, 'sine', 0.12); tone(1174, 0.3, 'sine', 0.12, null, 0.12); break;
    case 'error': tone(160, 0.15, 'square', 0.08, 120); break;
  }
}

// Low ember-drone ambience: two detuned sines through a slow LFO gain.
export function startAmbient() {
  if (ambientNodes || !ensureCtx()) return;
  const gain = ctx.createGain();
  gain.gain.value = muted ? 0 : 0.035;
  const o1 = ctx.createOscillator(); o1.type = 'sine'; o1.frequency.value = 110;
  const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = 164.8;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.015;
  lfo.connect(lfoGain).connect(gain.gain);
  o1.connect(gain); o2.connect(gain); gain.connect(ctx.destination);
  o1.start(); o2.start(); lfo.start();
  ambientNodes = { gain };
}
