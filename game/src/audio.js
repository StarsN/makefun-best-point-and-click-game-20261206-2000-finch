// All sound is synthesised with WebAudio: no audio files, no network. A soft wind loop
// runs under the game; every interaction has its own short cue.
let ctx = null;
let muted = false;
let windNodes = null;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(660, 0.07, 'triangle', 0.08); },
  hover() { tone(880, 0.04, 'sine', 0.03); },
  pickup() { tone(523, 0.12, 'sine', 0.12); tone(784, 0.18, 'sine', 0.1, 0.08); },
  unlock() { tone(180, 0.15, 'square', 0.07); tone(320, 0.2, 'square', 0.06, 0.1); },
  combine() { tone(392, 0.1, 'triangle', 0.1); tone(523, 0.1, 'triangle', 0.1, 0.09); tone(659, 0.16, 'triangle', 0.1, 0.18); },
  error() { tone(160, 0.18, 'sawtooth', 0.05, 0, 110); },
  step() { tone(220, 0.05, 'sine', 0.02); },
  gull() { tone(1400, 0.12, 'sine', 0.05, 0, 900); tone(1500, 0.14, 'sine', 0.04, 0.14, 1100); },
  success() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.11, i * 0.11));
  },
  beacon() {
    tone(262, 0.9, 'sine', 0.1);
    tone(392, 0.9, 'sine', 0.08, 0.1);
    tone(523, 1.2, 'sine', 0.1, 0.25);
    tone(784, 1.4, 'sine', 0.08, 0.45);
  },
};

export function startWind() {
  const ac = ensure();
  if (!ac || windNodes) return;
  const len = ac.sampleRate * 2;
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;
    data[i] = last * 3.2;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ac.createGain();
  g.gain.value = muted ? 0 : 0.05;
  src.connect(filter);
  filter.connect(g);
  g.connect(ac.destination);
  src.start();
  windNodes = { gain: g };
}

export function setMuted(value) {
  muted = value;
  if (windNodes) windNodes.gain.value = muted ? 0 : 0.05;
}

export function isMuted() {
  return muted;
}

// First user gesture unlocks audio in the browser; call from any click or key handler.
export function unlockAudio() {
  ensure();
  if (ctx && ctx.state === 'suspended') ctx.resume();
  startWind();
}
