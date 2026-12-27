// =============================================================
// sound.js: every sound in the game, made with code.
//
// There are no audio files. The browser's Web Audio API lets us
// build sounds from "oscillators" (tone generators) and "gain"
// nodes (volume knobs), connected like guitar pedals:
//
//   oscillator --> gain (envelope) --> sfx/music bus --> master --> speakers
//
// An ENVELOPE shapes the volume over time: quickly up (attack),
// then fading out (decay). Changing the oscillator's frequency
// over time makes "pew", "boing" and "whoosh" sounds.
//
// Browsers only allow audio after the player clicks or presses a
// key, so initAudio() is called from the title screen.
// =============================================================

let ctx = null;        // the AudioContext: the audio "engine"
let master, sfxBus, musicBus;
let muted = false;
let musicTimer = null;
try { muted = localStorage.getItem('shapla-muted') === '1'; } catch {}

// Converts a MIDI note number to a frequency in Hz (69 = A4 = 440 Hz).
const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return; // very old browser: the game just stays silent
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.7;
  master.connect(ctx.destination);
  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.8;
  sfxBus.connect(master);
  musicBus = ctx.createGain();
  musicBus.gain.value = 0.32;
  musicBus.connect(master);
}

export function isMuted() { return muted; }

export function toggleMute() {
  muted = !muted;
  try { localStorage.setItem('shapla-muted', muted ? '1' : '0'); } catch {}
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.05);
  return muted;
}

// ---------------------------------------------------------------
// Building blocks
// ---------------------------------------------------------------

// One tone with an attack/decay envelope.
//   f      start frequency (Hz)     to     optional end frequency (slide)
//   type   'sine' | 'square' | 'triangle' | 'sawtooth'
//   dur    length in seconds        vol    peak volume (0..1)
//   at     when to start (seconds from now)
function tone({ f, to, type = 'square', dur = 0.12, vol = 0.25, at = 0, attack = 0.005, out = sfxBus }) {
  if (!ctx) return;
  const t = ctx.currentTime + at;
  const osc = ctx.createOscillator();
  const env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(vol, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(out);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

// A burst of filtered white noise: whooshes, splashes, drum hits.
let noiseBuffer = null;
function noise({ dur = 0.15, vol = 0.3, at = 0, filter = 'bandpass', fq = 1200, fqTo, q = 1, out = sfxBus }) {
  if (!ctx) return;
  if (!noiseBuffer) { // one second of random samples, made once and reused
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const filt = ctx.createBiquadFilter();
  filt.type = filter;
  filt.Q.value = q;
  filt.frequency.setValueAtTime(fq, t);
  if (fqTo) filt.frequency.exponentialRampToValueAtTime(fqTo, t + dur);
  const env = ctx.createGain();
  env.gain.setValueAtTime(vol, t);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filt).connect(env).connect(out);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

// ---------------------------------------------------------------
// Sound effects: call these from the game, e.g. sfx.swing()
// ---------------------------------------------------------------
export const sfx = {
  swing() { noise({ dur: 0.14, vol: 0.35, fq: 600, fqTo: 2600, q: 2 }); },
  hit() {
    tone({ f: 220, to: 90, type: 'square', dur: 0.1, vol: 0.2 });
    noise({ dur: 0.06, vol: 0.3, fq: 2000 });
  },
  enemyDie() { // a croaky "bwoop" falling in pitch
    tone({ f: 420, to: 60, type: 'sawtooth', dur: 0.3, vol: 0.18 });
    tone({ f: 900, to: 1400, type: 'sine', dur: 0.12, vol: 0.12, at: 0.18 });
  },
  hurt() {
    tone({ f: 300, to: 120, type: 'square', dur: 0.22, vol: 0.22 });
    noise({ dur: 0.12, vol: 0.25, fq: 500 });
  },
  xp() { // two quick bright blips
    tone({ f: 1046, type: 'triangle', dur: 0.08, vol: 0.15 });
    tone({ f: 1568, type: 'triangle', dur: 0.12, vol: 0.15, at: 0.07 });
  },
  levelUp() { // rising arpeggio on the Bhupali scale (Sa Re Ga Pa Dha Sa)
    [62, 64, 66, 69, 71, 74, 78].forEach((m, i) =>
      tone({ f: freq(m + 12), type: 'triangle', dur: 0.22, vol: 0.18, at: i * 0.07 }));
  },
  talk() { tone({ f: 660 + Math.random() * 80, type: 'sine', dur: 0.06, vol: 0.12 }); },
  discover() {
    tone({ f: freq(74), type: 'triangle', dur: 0.25, vol: 0.15 });
    tone({ f: freq(81), type: 'triangle', dur: 0.4, vol: 0.15, at: 0.12 });
  },
  chest() { // a little fanfare plus shimmering coins
    [62, 66, 69, 74, 69, 74, 78].forEach((m, i) =>
      tone({ f: freq(m + 12), type: 'square', dur: 0.25, vol: 0.12, at: i * 0.11 }));
    for (let i = 0; i < 10; i++) tone({ f: 2000 + Math.random() * 1500, type: 'sine', dur: 0.08, vol: 0.06, at: 0.8 + i * 0.05 });
  },
  faint() { tone({ f: 440, to: 55, type: 'triangle', dur: 1.0, vol: 0.2 }); },
  bossDown() {
    noise({ dur: 0.8, vol: 0.4, filter: 'lowpass', fq: 800, fqTo: 80 });
    tone({ f: 160, to: 40, type: 'sawtooth', dur: 0.8, vol: 0.2 });
  },
  step(kind) { // footsteps: a splash in water/rice, a soft thud elsewhere
    if (kind === 'splash') noise({ dur: 0.12, vol: 0.12, fq: 1800, fqTo: 700, q: 0.8 });
    else noise({ dur: 0.05, vol: 0.08, filter: 'lowpass', fq: 500 });
  },
};

// ---------------------------------------------------------------
// Background music: a gentle folk tune that loops forever.
//
// The melody uses Raga Bhupali (D E F# A B), a five-note scale common
// in South Asian folk music, played by a "bamboo flute" (a sine wave
// with vibrato). A tanpura-like drone plucks underneath and a soft
// dhol drum keeps time.
//
// Music is SCHEDULED slightly ahead of time: every 50 ms we queue
// any notes due in the next 0.2 s. That keeps the rhythm steady even
// if the game stutters for a moment.
// ---------------------------------------------------------------
const BPM = 88;
const STEP = 60 / BPM / 2; // one step = an eighth note, in seconds

// [midi note or null for a rest, length in eighth-note steps]
const MELODY = [
  [69, 2], [71, 1], [69, 1], [66, 2], [64, 2], [66, 3], [64, 1], [62, 4],
  [62, 1], [64, 1], [66, 2], [69, 2], [71, 2], [74, 3], [71, 1], [69, 4],
  [71, 2], [69, 1], [66, 1], [69, 2], [66, 2], [64, 2], [66, 1], [64, 1], [62, 4],
  [null, 4], [64, 2], [66, 2], [64, 2], [62, 2], [59, 2], [62, 6],
];
// Turn the list into "which note starts on which step".
const melodyAt = new Map();
let LOOP_STEPS = 0;
for (const [note, len] of MELODY) {
  if (note !== null) melodyAt.set(LOOP_STEPS, [note, len]);
  LOOP_STEPS += len;
}
const DRONE = [57, 62, 62, 50];                 // Pa, Sa, Sa, low Sa: one pluck per beat
const DHOL_LOW = [1, 0, 0, 1, 0, 0, 1, 0];      // 8-step drum pattern (bass)
const DHOL_TICK = [0, 0, 1, 0, 1, 0, 0, 1];     // (high ticks)

let step = 0;
let nextStepTime = 0;

function flute(midi, at, len) {
  const t = ctx.currentTime + at;
  const dur = len * STEP;
  const osc = ctx.createOscillator();
  const vib = ctx.createOscillator();   // vibrato: a slow wobble of pitch
  const vibDepth = ctx.createGain();
  const env = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq(midi + 12);
  vib.frequency.value = 5.5;
  vibDepth.gain.setValueAtTime(0, t);
  vibDepth.gain.linearRampToValueAtTime(6, t + Math.min(0.3, dur)); // vibrato fades in
  vib.connect(vibDepth).connect(osc.frequency);
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(0.3, t + 0.06);
  env.gain.setValueAtTime(0.3, t + dur * 0.7);
  env.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(env).connect(musicBus);
  osc.start(t); vib.start(t);
  osc.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
  // a breathy noise "chiff" at the start of each note, like a real flute
  noise({ dur: 0.05, vol: 0.05, fq: 3000, at, out: musicBus });
}

function scheduleStep(s, at) {
  const inBar = s % 8;
  const m = melodyAt.get(s % LOOP_STEPS);
  if (m) flute(m[0], at, m[1]);
  if (s % 2 === 0) { // tanpura pluck on every beat
    const note = DRONE[(s / 2) % DRONE.length];
    tone({ f: freq(note - 12), type: 'sawtooth', dur: 1.6, vol: 0.05, at, attack: 0.01, out: musicBus });
    tone({ f: freq(note), type: 'triangle', dur: 1.2, vol: 0.05, at, attack: 0.01, out: musicBus });
  }
  if (DHOL_LOW[inBar]) tone({ f: 110, to: 55, type: 'sine', dur: 0.25, vol: 0.4, at, out: musicBus });
  if (DHOL_TICK[inBar]) noise({ dur: 0.05, vol: 0.12, fq: 2500, q: 3, at, out: musicBus });
}

export function startMusic() {
  if (!ctx || musicTimer) return;
  step = 0;
  nextStepTime = ctx.currentTime + 0.1;
  musicTimer = setInterval(() => {
    // If the tab was hidden, timers slow down. Skip ahead instead of
    // playing all the missed notes at once.
    if (nextStepTime < ctx.currentTime - 0.1) nextStepTime = ctx.currentTime + 0.05;
    while (nextStepTime < ctx.currentTime + 0.2) {
      scheduleStep(step, nextStepTime - ctx.currentTime);
      nextStepTime += STEP;
      step++;
    }
  }, 50);
}

export function stopMusic() {
  clearInterval(musicTimer);
  musicTimer = null;
}
