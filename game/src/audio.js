// audio.js — all sound is synthesised with WebAudio (oscillators + filtered
// noise): zero audio assets, zero copyright risk. M toggles mute; the
// context only starts after the first user gesture, per browser rules.
// Background music is sparse high chime chords + arpeggio (see
// startAmbient) — sustained low tones read as an annoying hum/buzz on
// phone speakers, so nothing here holds a constant tone at all.

let ctx = null;
let muted = false;
let ambient = null;

export function isMuted() { return muted; }
export function toggleMute() {
  muted = !muted;
  if (ambient) ambient.master.gain.value = muted ? 0 : 1;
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
  gain.gain.setValueAtTime(vol * 0.75, t);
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
  const gain = ctx.createGain(); gain.gain.value = vol * 0.75;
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

// ---- background music: sparse ember chimes + soft arpeggio ----
// Am9 → Fmaj7 → Cmaj7 → Em7, voiced high (nothing below 329Hz) as pure
// sine notes that swell gently then decay away — no held plateau, no low
// root, no triangle harmonics, so there is no sustained hum/buzz on phone
// speakers. A quiet plucked note from the current chord drifts in every
// ~1.6s. M silences it via the master gain.
const CHORDS = [
  [329.63, 392.00, 493.88, 523.25], // Am9  (E4 G4 B4 C5)
  [349.23, 440.00, 523.25, 659.25], // Fmaj7 (F4 A4 C5 E5)
  [392.00, 493.88, 523.25, 659.25], // Cmaj7 (G4 B4 C5 E5)
  [329.63, 392.00, 493.88, 587.33], // Em7  (E4 G4 B4 D5)
];
const CHORD_SECS = 7;

function padChord(freqs, t, master) {
  freqs.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    // Staggered soft swell, then a long natural decay to silence —
    // the note is never held at a constant level.
    const start = t + i * 0.35;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.010, start + 1.8);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + CHORD_SECS);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + CHORD_SECS + 0.1);
  });
}

function pluck(freq, master) {
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.028, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + 1.7);
}

export function startAmbient() {
  if (ambient || !ensureCtx()) return;
  const master = ctx.createGain();
  master.gain.value = muted ? 0 : 1;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1400;
  // Highpass strips any residual low-frequency hum from the music bus.
  const highpass = ctx.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.frequency.value = 280;
  master.connect(highpass).connect(filter).connect(ctx.destination);
  ambient = { master, chordIdx: 0, nextChordAt: ctx.currentTime + 0.1 };
  const schedule = () => {
    while (ambient.nextChordAt < ctx.currentTime + 1.5) {
      padChord(CHORDS[ambient.chordIdx % CHORDS.length], ambient.nextChordAt, master);
      ambient.chordIdx++;
      ambient.nextChordAt += CHORD_SECS - 2; // overlap for crossfade
    }
  };
  schedule();
  ambient.chordTimer = setInterval(schedule, 1000);
  ambient.arpTimer = setInterval(() => {
    if (muted || Math.random() < 0.35) return;
    const chord = CHORDS[(ambient.chordIdx - 1 + CHORDS.length) % CHORDS.length];
    const note = chord[Math.floor(Math.random() * chord.length)] * 2;
    pluck(note, master);
  }, 1600);
}
