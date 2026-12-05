// Dark ambient score, wind, the bell and combat sounds - all synthesized with WebAudio.

let ac = null, master, sfxBus, musicBus, windGain, windFilter, rainGain, noiseBuf;
let muted = localStorage.getItem('ruesteli-muted') === '1';
let rainOn = false, mood = 0, step = 0, nextT = 0, melo = 3;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master);

  musicBus = ac.createGain(); musicBus.gain.value = 0.2;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
  const delay = ac.createDelay(1.5); delay.delayTime.value = 0.62;
  const fb = ac.createGain(); fb.gain.value = 0.45;
  const wet = ac.createGain(); wet.gain.value = 0.5;
  musicBus.connect(lp); lp.connect(master);
  lp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);

  noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  const loop = (freq, type) => {
    const s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = 0.6;
    const g = ac.createGain(); g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(master); s.start();
    return [g, f];
  };
  [windGain, windFilter] = loop(320, 'bandpass');
  [rainGain] = loop(1100, 'lowpass');
  windGain.gain.value = 0.05;
  setRain(rainOn);

  nextT = ac.currentTime + 0.3;
  setInterval(schedule, 80);
}

function tone(f, dur, { type = 'square', v = 0.2, slide = 0, at = 0, bus = sfxBus, a = 0.005 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + Math.max(0, at);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(bus);
  o.start(t); o.stop(t + dur + 0.05);
}
function noise(dur, { v = 0.2, f = 1000, q = 1, type = 'lowpass', at = 0, f2 = 0 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + at;
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(sfxBus);
  s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
}

// --- music: a slow D-minor dirge. Low drones, a sparse plucked line, long echoes.
const CH = [[38, 45, 53], [34, 41, 50], [36, 43, 52], [33, 45, 52]]; // Dm  Bb  C  A(sus)
const SCALE = [62, 64, 65, 69, 70, 72, 74, 76, 77];
function schedule() {
  if (ac.state !== 'running') return;
  if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  const sd = 0.52 + mood * 0.12;
  while (nextT < ac.currentTime + 0.4) { playStep(nextT - ac.currentTime, sd); nextT += sd; step++; }
  const w = 0.045 + 0.03 * Math.sin(ac.currentTime * 0.23) + 0.02 * Math.sin(ac.currentTime * 0.61);
  windGain.gain.setTargetAtTime(Math.max(0.01, w) * (1 + mood * 0.6), ac.currentTime, 0.5);
  windFilter.frequency.setTargetAtTime(300 + 160 * Math.sin(ac.currentTime * 0.17), ac.currentTime, 0.5);
}
function playStep(at, sd) {
  const bar = Math.floor(step / 16) % 4, b = step % 16, ch = CH[bar], m = { bus: musicBus, at };
  if (b === 0) {
    tone(mtof(ch[0]), sd * 15, { ...m, type: 'sine', v: 0.6, a: 1.2 });
    tone(mtof(ch[1]), sd * 15, { ...m, type: 'triangle', v: 0.13, a: 2 });
    tone(mtof(ch[0] - 12), sd * 15, { ...m, type: 'sine', v: 0.3, a: 1.5 });
  }
  if (b === 8) tone(mtof(ch[2]), sd * 7, { ...m, type: 'sine', v: 0.2, a: 1 });
  if (b % 4 === 0 && Math.random() < 0.6 - mood * 0.25) {
    melo = Math.max(0, Math.min(SCALE.length - 1, melo + [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)]));
    tone(mtof(SCALE[melo]), sd * 4, { ...m, type: 'triangle', v: 0.2, a: 0.01 });
    if (Math.random() < 0.3) tone(mtof(SCALE[melo] - 12), sd * 5, { ...m, type: 'triangle', v: 0.12, a: 0.01, at: at + sd * 2 });
  }
}

export function setMood(k) { mood = k; }   // 0 = day, 1 = deep night / crypt
export function setRain(on) {
  rainOn = on;
  if (rainGain) rainGain.gain.setTargetAtTime(on ? 0.07 : 0, ac.currentTime, 1);
}
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('ruesteli-muted', muted ? '1' : '0');
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.05);
  return muted;
}

export function bell(vol = 1) {
  if (!ac) return;
  for (const [mult, v, d] of [[1, 0.5, 5], [2.0, 0.3, 3.5], [2.76, 0.22, 2.4], [5.4, 0.1, 1.2], [0.5, 0.3, 6]])
    tone(110 * mult, d, { type: 'sine', v: v * vol * 0.6, a: 0.004 });
  noise(0.05, { v: 0.2 * vol, f: 2500 });
}

// one babbled syllable: a buzzing throat shaped by two vowel formants
export function syllable({ f, dur = 0.09, vowel = [700, 1200], type = 'sawtooth', v = 0.1, slide = 0, rough = 0 }) {
  if (!ac) return;
  const t = ac.currentTime, g = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.014);
  g.gain.setValueAtTime(v, t + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  const src = [[f, 1]];
  if (rough) src.push([f * 0.503, rough], [f * 1.012, rough * 0.6]);
  const mix = ac.createGain(); mix.gain.value = 1;
  for (const [hz, amp] of src) {
    const o = ac.createOscillator(), og = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(Math.max(25, hz * (1 + slide)), t + dur);
    og.gain.value = amp; o.connect(og); og.connect(mix); o.start(t); o.stop(t + dur + 0.05);
  }
  for (const [hz, q, amp] of [[vowel[0], 5, 1.6], [vowel[1], 8, 0.9]]) {
    const bp = ac.createBiquadFilter(), bg = ac.createGain();
    bp.type = 'bandpass'; bp.frequency.value = hz; bp.Q.value = q; bg.gain.value = amp;
    mix.connect(bp); bp.connect(bg); bg.connect(g);
  }
  const dry = ac.createGain(); dry.gain.value = 0.12; mix.connect(dry); dry.connect(g);
  g.connect(sfxBus);
}

export const sfx = {
  swing() { noise(0.16, { v: 0.22, f: 500, type: 'bandpass', q: 1.5, f2: 2400 }); },
  heavy() { noise(0.28, { v: 0.3, f: 300, type: 'bandpass', q: 1.2, f2: 1800 }); },
  hit() { noise(0.1, { v: 0.5, f: 900 }); tone(140, 0.12, { v: 0.2, slide: -70, type: 'sawtooth' }); },
  wood() { noise(0.07, { v: 0.5, f: 500 }); tone(190, 0.08, { v: 0.2, slide: -60, type: 'triangle' }); },
  kill() { noise(0.25, { v: 0.4, f: 500, f2: 120 }); tone(90, 0.3, { v: 0.2, slide: -50, type: 'sawtooth' }); },
  block() { tone(1900, 0.08, { v: 0.1 }); tone(2700, 0.12, { v: 0.07, at: 0.01 }); noise(0.05, { v: 0.3, f: 4000, type: 'highpass' }); },
  parry() { tone(2400, 0.25, { v: 0.14, type: 'triangle' }); tone(3600, 0.3, { v: 0.1, type: 'triangle', at: 0.02 }); noise(0.06, { v: 0.35, f: 5000, type: 'highpass' }); },
  hurt() { noise(0.18, { v: 0.5, f: 700 }); tone(110, 0.25, { v: 0.25, slide: -60, type: 'sawtooth' }); },
  roll() { noise(0.22, { v: 0.16, f: 900, type: 'bandpass', q: 0.8, f2: 300 }); },
  growl() { tone(85, 0.5, { v: 0.14, type: 'sawtooth', slide: -20, a: 0.1 }); noise(0.5, { v: 0.1, f: 300 }); },
  moan() { tone(120, 1.1, { v: 0.1, type: 'sawtooth', slide: -50, a: 0.3 }); },
  rattle() { for (let i = 0; i < 5; i++) noise(0.03, { v: 0.25, f: 2500, type: 'bandpass', q: 4, at: i * 0.05 }); },
  wail() { tone(400, 1.6, { v: 0.12, type: 'sine', slide: -260, a: 0.4 }); tone(604, 1.6, { v: 0.07, type: 'sine', slide: -380, a: 0.5 }); },
  arrow() { noise(0.12, { v: 0.2, f: 3000, type: 'bandpass', q: 3, f2: 1200 }); },
  pick() { tone(660, 0.07, { v: 0.08, type: 'triangle' }); tone(990, 0.12, { v: 0.08, type: 'triangle', at: 0.06 }); },
  coin() { tone(1319, 0.06, { v: 0.07 }); tone(1760, 0.2, { v: 0.07, at: 0.06 }); },
  select() { tone(520, 0.04, { v: 0.05, type: 'triangle' }); },
  open() { tone(300, 0.08, { type: 'triangle', v: 0.16 }); tone(450, 0.14, { type: 'triangle', v: 0.14, at: 0.07 }); },
  tick() { tone(1500, 0.035, { v: 0.045, type: 'triangle' }); },
  blip(f) { tone(f * (0.9 + Math.random() * 0.25), 0.05, { v: 0.07, type: 'triangle' }); },
  deny() { tone(150, 0.16, { v: 0.1, slide: -40 }); },
  drink() { for (let i = 0; i < 3; i++) tone(300 + i * 60, 0.08, { v: 0.1, type: 'sine', at: i * 0.1, slide: 80 }); },
  journal() { noise(0.2, { v: 0.12, f: 3000, type: 'bandpass', q: 1, f2: 1500 }); tone(587, 0.3, { v: 0.08, type: 'triangle', at: 0.1 }); },
  level() { [294, 349, 440, 587, 698].forEach((f, i) => tone(f, 0.6, { type: 'triangle', v: 0.2, at: i * 0.11 })); },
  flame() { noise(0.4, { v: 0.3, f: 400, type: 'bandpass', q: 1, f2: 1600 }); },
  stone() { noise(1.4, { v: 0.5, f: 180, q: 2 }); tone(55, 1.4, { v: 0.3, type: 'sawtooth', slide: -15, a: 0.2 }); },
  death() { [220, 185, 147, 110].forEach((f, i) => tone(f, 1.4, { type: 'sine', v: 0.25, at: i * 0.35, a: 0.1 })); },
  splash() { noise(0.15, { v: 0.12, f: 1200, type: 'bandpass', q: 1, f2: 500 }); },
};
