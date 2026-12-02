// Synthesised sound effects + a quiet pentatonic night-market loop (Web Audio API, no audio files).
let ctx = null;
let master = null;
let musicGain = null;
let muted = false;
let musicTimer = null;
let step = 0;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.18;
  musicGain.connect(master);
  return ctx;
}

export function unlockAudio() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume();
}

export function isMuted() { return muted; }
export function setMuted(m) {
  muted = m;
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.5, ctx.currentTime, 0.02);
}

function tone({ freq = 440, type = 'sine', dur = 0.15, vol = 0.3, slide = 0, delay = 0, attack = 0.005, out = null }) {
  const c = ensure(); if (!c || muted) return;
  const t = c.currentTime + delay;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out || master);
  o.start(t); o.stop(t + dur + 0.02);
}

function noise({ dur = 0.2, vol = 0.3, filter = 1200, delay = 0, q = 0.7 }) {
  const c = ensure(); if (!c || muted) return;
  const t = c.currentTime + delay;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; f.Q.value = q;
  const g = c.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t);
}

const last = {};
function throttle(key, ms) {
  const now = performance.now();
  if (last[key] && now - last[key] < ms) return false;
  last[key] = now; return true;
}

export const sfx = {
  click: () => tone({ freq: 880, type: 'square', dur: 0.05, vol: 0.08 }),
  error: () => { tone({ freq: 180, type: 'square', dur: 0.12, vol: 0.12 }); tone({ freq: 140, type: 'square', dur: 0.14, vol: 0.1, delay: 0.08 }); },
  build: () => { noise({ dur: 0.12, vol: 0.25, filter: 500 }); tone({ freq: 660, type: 'triangle', dur: 0.15, vol: 0.18, delay: 0.06 }); },
  upgrade: () => [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.14, vol: 0.16, delay: i * 0.06 })),
  sell: () => { tone({ freq: 988, type: 'sine', dur: 0.1, vol: 0.15 }); tone({ freq: 740, type: 'sine', dur: 0.14, vol: 0.13, delay: 0.07 }); },
  shoot: () => throttle('shoot', 60) && tone({ freq: 1200, type: 'triangle', dur: 0.06, vol: 0.06, slide: -500 }),
  cracker: () => throttle('cracker', 80) && tone({ freq: 400, type: 'square', dur: 0.08, vol: 0.05, slide: 300 }),
  explode: () => throttle('explode', 70) && (noise({ dur: 0.28, vol: 0.32, filter: 900 }), noise({ dur: 0.08, vol: 0.2, filter: 4000, delay: 0.03 })),
  gong: () => {
    if (!throttle('gong', 120)) return;
    [220, 331, 467, 612].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 1.1 - i * 0.2, vol: 0.12 / (i + 1), attack: 0.003 }));
  },
  sky: () => throttle('sky', 100) && noise({ dur: 0.35, vol: 0.12, filter: 2500 }),
  hit: () => throttle('hit', 45) && tone({ freq: 300, type: 'square', dur: 0.03, vol: 0.05 }),
  kill: () => throttle('kill', 50) && tone({ freq: 620, type: 'sine', dur: 0.12, vol: 0.1, slide: 400 }),
  coin: () => throttle('coin', 60) && (tone({ freq: 1318, type: 'square', dur: 0.06, vol: 0.05 }), tone({ freq: 1760, type: 'square', dur: 0.1, vol: 0.05, delay: 0.05 })),
  leak: () => { tone({ freq: 110, type: 'sawtooth', dur: 0.35, vol: 0.2, slide: -40 }); noise({ dur: 0.2, vol: 0.15, filter: 300 }); },
  waveStart: () => { [0, 0.18, 0.36].forEach(d => noise({ dur: 0.15, vol: 0.35, filter: 200, delay: d })); tone({ freq: 392, type: 'triangle', dur: 0.4, vol: 0.15, delay: 0.5 }); },
  waveClear: () => [659, 784, 988].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.2, vol: 0.14, delay: i * 0.09 })),
  bell: () => [196, 392, 523, 784].forEach((f, i) => tone({ freq: f, type: 'sine', dur: 2.4 - i * 0.4, vol: 0.25 / (i + 1), attack: 0.002 })),
  firework: () => { tone({ freq: 500, type: 'sine', dur: 0.4, vol: 0.12, slide: 1400 }); noise({ dur: 0.5, vol: 0.4, filter: 1600, delay: 0.38 }); for (let i = 0; i < 6; i++) noise({ dur: 0.05, vol: 0.15, filter: 6000, delay: 0.5 + i * 0.07 }); },
  boss: () => { tone({ freq: 70, type: 'sawtooth', dur: 1.4, vol: 0.25, slide: 30 }); tone({ freq: 104, type: 'sawtooth', dur: 1.4, vol: 0.18 }); },
  victory: () => [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.18, delay: i * 0.14 })),
  defeat: () => [392, 349, 311, 262].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.45, vol: 0.18, delay: i * 0.25 })),
};

// Night-market loop: pentatonic (C D E G A) melody over a slow bass.
const MELODY = [0, 2, 4, 2, 7, 4, 2, 0, 9, 7, 4, 7, 2, 4, 0, -1];
const BASS = [-12, -12, -5, -7];
const BASE = 261.63;
const semis = n => BASE * Math.pow(2, n / 12);

export function startMusic() {
  const c = ensure(); if (!c || musicTimer) return;
  step = 0;
  musicTimer = setInterval(() => {
    if (muted || c.state !== 'running') { step++; return; }
    const n = MELODY[step % MELODY.length];
    if (n >= 0) tone({ freq: semis(n + 12), type: 'triangle', dur: 0.32, vol: 0.5, out: musicGain, attack: 0.01 });
    if (step % 4 === 0) tone({ freq: semis(BASS[(step / 4) % BASS.length]), type: 'sine', dur: 1.2, vol: 0.7, out: musicGain, attack: 0.02 });
    step++;
  }, 360);
}

export function stopMusic() {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
}
