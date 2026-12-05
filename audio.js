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

  musicBus = ac.createGain(); musicBus.gain.value = 0.27;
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

// --- music: every place has its own piece - its own key, pace, instruments and tune.
//   ch: four chords, one per bar (bass, middle, top)      sd: seconds per step, sixteen steps to a bar
//   tune: bars of sixteen steps, a note or 0              arp: which chord note is plucked on each step
const _ = 0;
const AREAS = {
  // a lone pipe over a held fifth
  heath: { sd: 0.46, ch: [[38, 45, 53], [34, 41, 50], [36, 43, 52], [33, 40, 52]], drone: 0.5, tw: 'triangle', tv: 0.24, tl: 5, play: 0.9,
    tune: [[74, _, _, _, 72, _, 69, _, _, _, _, _, 65, _, 67, _], [69, _, _, _, _, _, _, _, 72, _, 70, _, 69, _, _, _], [67, _, _, _, 64, _, 67, _, _, _, 72, _, _, _, _, _], [69, _, _, _, _, _, 64, _, 62, _, _, _, _, _, _, _]] },
  // surf, open fifths, a few high notes like gulls
  shore: { sd: 0.66, ch: [[38, 45, 57], [36, 43, 55], [38, 45, 57], [33, 40, 52]], drone: 0.45, tw: 'sine', tv: 0.2, tl: 6, play: 0.7, swell: true,
    tune: [[81, _, _, _, _, _, _, _, 79, _, _, _, 76, _, _, _], [_, _, _, _, 74, _, _, _, _, _, _, _, 72, _, _, _], [81, _, _, _, _, _, 84, _, 81, _, _, _, _, _, _, _], [76, _, _, _, _, _, _, _, 69, _, _, _, _, _, _, _]] },
  // low and slow, a cello line and something knocking on a trunk
  wood: { sd: 0.56, ch: [[33, 40, 48], [29, 36, 48], [31, 38, 50], [28, 40, 47]], drone: 0.62, tw: 'sawtooth', tv: 0.085, tl: 7, ta: 0.25, play: 0.95, knock: true, bass: [0, 10], bw: 'triangle',
    tune: [[57, _, _, _, _, _, 60, _, 59, _, _, _, _, _, _, _], [52, _, _, _, _, _, _, _, 55, _, 57, _, _, _, _, _], [59, _, _, _, _, _, 62, _, 60, _, _, _, 59, _, _, _], [56, _, _, _, _, _, _, _, 52, _, _, _, _, _, _, _]] },
  // a lute dance, a tambour: the only place with a pulse you could clap to
  village: { sd: 0.2, ch: [[38, 45, 53], [36, 43, 52], [41, 48, 57], [33, 40, 52]], drone: 0.14, tw: 'triangle', tv: 0.2, tl: 2.5, play: 1,
    arp: [0, _, 2, 1, _, 2, 1, _, 0, _, 2, 1, _, 1, 2, _], kick: [0, 8], hat: [4, 12, 14],
    tune: [[74, _, 77, _, 76, _, 74, _, 72, _, 74, _, 69, _, _, _], [72, _, 74, _, 76, _, 72, _, 67, _, _, _, 71, _, 72, _], [77, _, 81, _, 79, _, 77, _, 76, _, 77, _, 72, _, _, _], [76, _, 74, _, 73, _, 76, _, 74, _, _, _, _, _, _, _]] },
  // sour, slow, glassy: notes that do not quite agree with each other
  fen: { sd: 0.7, ch: [[38, 44, 51], [37, 44, 50], [38, 44, 53], [36, 42, 51]], drone: 0.55, tw: 'sine', tv: 0.15, tl: 8, play: 0.75, sour: true, to: 12,
    tune: [[74, _, _, _, _, _, 75, _, _, _, _, _, _, _, 68, _], [_, _, _, _, 69, _, _, _, _, _, 63, _, _, _, _, _], [74, _, _, _, _, _, _, _, 80, _, _, _, 75, _, _, _], [_, _, 68, _, _, _, _, _, 62, _, _, _, _, _, _, _]] },
  // an organ chorale in an empty nave
  chapel: { sd: 0.72, ch: [[38, 45, 53], [43, 50, 58], [33, 40, 49], [38, 45, 50]], drone: 0.4, tw: 'sine', tv: 0.2, tl: 9, ta: 0.2, play: 1, organ: true,
    tune: [[74, _, _, _, _, _, _, _, 77, _, _, _, 76, _, _, _], [74, _, _, _, _, _, _, _, 70, _, _, _, _, _, _, _], [69, _, _, _, 73, _, _, _, 76, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]] },
  // the bandits' camp: drums and a growling bass riff
  roost: { sd: 0.24, ch: [[40, 47, 52], [40, 47, 55], [43, 50, 55], [38, 45, 54]], drone: 0.16, tw: 'square', tv: 0.06, tl: 2, play: 0.85, to: -12,
    bass: [0, 3, 6, 8, 11, 14], bw: 'sawtooth', kick: [0, 6, 8], tom: [3, 11, 14], hat: [2, 10],
    tune: [[64, _, _, 67, _, _, 69, _, 67, _, _, _, 64, _, _, _], [_, _, _, _, 71, _, 69, _, 67, _, 64, _, _, _, _, _], [67, _, _, 71, _, _, 72, _, 71, _, _, _, 67, _, _, _], [66, _, _, _, 62, _, _, _, 64, _, _, _, _, _, _, _]] },
  // almost nothing: a very low hum, a slow heartbeat, one cold note far overhead
  crypt: { sd: 0.75, ch: [[26, 33, 39], [27, 33, 38], [26, 32, 39], [25, 33, 37]], drone: 0.75, tw: 'sine', tv: 0.11, tl: 10, play: 0.6, sour: true, to: 12, kick: [0, 3], kv: 0.2,
    tune: [[74, _, _, _, _, _, _, _, _, _, _, _, 75, _, _, _], [_, _, _, _, _, _, 81, _, _, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, 73, _, _, _, _, _, _, _], [_, _, _, _, _, _, _, _, 86, _, _, _, _, _, _, _]] },
  // the wreckers: a squeezebox jig, drunk and a little wrong
  rock: { sd: 0.21, ch: [[38, 45, 53], [36, 43, 52], [34, 41, 50], [33, 40, 49]], drone: 0.14, tw: 'sawtooth', tv: 0.07, tl: 2.4, play: 1, shanty: true, kick: [0, 6, 12], kv: 0.3, swell: true,
    tune: [[69, _, _, 74, _, 76, 77, _, _, 76, _, 74, 72, _, _, _], [67, _, _, 72, _, 74, 76, _, _, 74, _, 72, 69, _, _, _], [70, _, _, 74, _, 77, 79, _, _, 77, _, 74, 70, _, _, _], [69, _, _, 73, _, 76, 74, _, _, _, _, _, _, _, _, _]] },
  // under a roof: one slow lute, nothing else
  home: { sd: 0.36, ch: [[38, 45, 53], [41, 48, 57], [36, 43, 52], [33, 40, 52]], drone: 0.1, tw: 'triangle', tv: 0.17, tl: 5, play: 0.8,
    arp: [0, _, _, _, 1, _, _, _, 2, _, _, _, 1, _, _, _],
    tune: [[_, _, 74, _, _, _, 72, _, _, _, 69, _, _, _, _, _], [_, _, 72, _, _, _, 69, _, _, _, 65, _, _, _, _, _], [_, _, 67, _, _, _, 72, _, _, _, 76, _, _, _, _, _], [_, _, 73, _, _, _, 69, _, _, _, 64, _, _, _, _, _]] },
};
let area = AREAS.heath, areaNext = AREAS.heath, danger = 0, dangerT = 0;
export function setArea(k) { areaNext = AREAS[k] || AREAS[k.startsWith('h_') ? 'home' : 'heath']; }
export function setDanger(n) { danger = n; }
function schedule() {
  if (ac.state !== 'running') return;
  if (nextT < ac.currentTime - 0.3) nextT = ac.currentTime + 0.05;
  dangerT += ((danger > 0 ? 1 : 0) - dangerT) * 0.06;
  const sd = area.sd * (1 + mood * 0.12) * (1 - dangerT * 0.15);
  while (nextT < ac.currentTime + 0.4) {
    // a new place takes over at the next beat, starting from the top of its own tune
    if (step % 4 === 0 && area !== areaNext) { area = areaNext; step = 0; }
    playStep(nextT - ac.currentTime, sd); nextT += sd; step++;
  }
  const w = 0.045 + 0.03 * Math.sin(ac.currentTime * 0.23) + 0.02 * Math.sin(ac.currentTime * 0.61);
  windGain.gain.setTargetAtTime(Math.max(0.01, w) * (1 + mood * 0.6) * windMul, ac.currentTime, 0.5);
  windFilter.frequency.setTargetAtTime(300 + 160 * Math.sin(ac.currentTime * 0.17), ac.currentTime, 0.5);
}
function thump(at, v = 0.5, f = 62) {
  tone(f, 0.28, { bus: musicBus, at, type: 'sine', v, slide: -f * 0.45, a: 0.004 });
}
function playStep(at, sd) {
  const A = area, bar = Math.floor(step / 16) % 4, b = step % 16, ch = A.ch[bar], m = { bus: musicBus, at };
  if (b === 0) {
    tone(mtof(ch[0]), sd * 16.5, { ...m, type: 'sine', v: A.drone, a: sd * 2.4 });
    tone(mtof(ch[1]), sd * 16.5, { ...m, type: 'triangle', v: A.drone * 0.22, a: sd * 4 });
    tone(mtof(ch[0] - 12), sd * 16.5, { ...m, type: 'sine', v: A.drone * 0.5, a: sd * 3 });
    if (A.sour) tone(mtof(ch[0] + 12) * 1.012, sd * 14, { ...m, type: 'sine', v: 0.07, a: sd * 5 });
    if (A.organ) for (const n of ch) { tone(mtof(n + 12), sd * 16.5, { ...m, type: 'sine', v: 0.11, a: sd * 1.2 }); tone(mtof(n + 24), sd * 16.5, { ...m, type: 'sine', v: 0.04, a: sd * 2 }); tone(mtof(n + 12) * 1.004, sd * 16.5, { ...m, type: 'triangle', v: 0.03, a: sd * 2 }); }
    if (A.swell) noiseOn(musicBus, sd * 9, { v: 0.05, f: 420, a: sd * 4, at });
  }
  if (b === 8 && A.drone > 0.3) tone(mtof(ch[2]), sd * 7, { ...m, type: 'sine', v: 0.16, a: sd * 2 });
  if (A.arp && A.arp[b] !== _ || (A.arp && b === 0)) tone(mtof(ch[A.arp[b]] + 12), sd * 3, { ...m, type: 'triangle', v: b % 8 === 0 ? 0.2 : 0.11, a: 0.004 });
  if (A.bass && A.bass.includes(b)) tone(mtof(ch[0] + (b % 8 === 6 ? 7 : 0)), sd * 1.7, { ...m, type: A.bw, v: A.bw === 'sawtooth' ? 0.1 : 0.2, a: 0.008 });
  if (A.shanty && (b % 6 === 0 || b % 6 === 3)) for (const n of ch.slice(1)) tone(mtof(n + 12), sd * 1.5, { ...m, type: 'sawtooth', v: 0.035, a: 0.03 });
  if (A.knock && (b === 6 || b === 14) && Math.random() < 0.5) tone(mtof(ch[0] + 24), 0.09, { ...m, type: 'square', v: 0.05, a: 0.002 });
  if (A.kick && A.kick.includes(b)) thump(at, A.kv || 0.4);
  if (A.tom && A.tom.includes(b)) thump(at, 0.2, 92);
  if (A.hat && A.hat.includes(b)) noiseOn(musicBus, 0.05, { v: 0.045, f: 5500, type: 'highpass', at });
  // when steel is out, a war drum joins whatever is playing
  if (dangerT > 0.25) { if (b % 4 === 0) thump(at, 0.55 * dangerT, 55); if (b % 8 === 6 || b % 16 === 11) thump(at, 0.3 * dangerT, 82); if (b % 2 === 1) noiseOn(musicBus, 0.04, { v: 0.05 * dangerT, f: 5000, type: 'highpass', at }); }
  const note = A.tune[bar][b];
  if (note && Math.random() < A.play - mood * 0.15) {
    tone(mtof(note + (A.to || 0)), sd * A.tl, { ...m, type: A.tw, v: A.tv, a: A.ta || 0.012 });
    if (A.tw === 'sine') tone(mtof(note + (A.to || 0) + 12), sd * A.tl * 0.6, { ...m, type: 'sine', v: A.tv * 0.25, a: 0.02 });
  }
}
function noiseOn(bus, dur, { v = 0.2, f = 1000, q = 1, type = 'lowpass', at = 0, f2 = 0, a = 0.005 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + Math.max(0, at);
  const s = ac.createBufferSource(); s.buffer = noiseBuf;
  const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
  const g = ac.createGain();
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(a, dur * 0.6)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(fl); fl.connect(g); g.connect(bus);
  s.start(t, Math.random() * 2); s.stop(t + dur + 0.05);
}

// --- the world making noise: birds, frogs, surf, fire, things further off than you would like
let windMul = 1;
const NAT = {
  bird() { const f = 2400 + Math.random() * 1600, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone(f * (1 + (i % 2) * 0.12), 0.07, { type: 'sine', v: 0.035, at: i * 0.11, slide: 500 }); },
  crow() { const n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) { tone(620, 0.2, { type: 'sawtooth', v: 0.045, at: i * 0.32, slide: -260 }); noiseOn(sfxBus, 0.2, { v: 0.05, f: 1500, type: 'bandpass', q: 3, at: i * 0.32 }); } },
  owl() { tone(330, 0.3, { type: 'sine', v: 0.06, a: 0.06 }); tone(330, 0.16, { type: 'sine', v: 0.05, at: 0.42, a: 0.04 }); tone(300, 0.5, { type: 'sine', v: 0.06, at: 0.62, a: 0.08, slide: -40 }); },
  cricket() { for (let i = 0; i < 10; i++) tone(4300, 0.025, { type: 'sine', v: 0.012, at: i * 0.055 }); },
  howl() { tone(290, 2.4, { type: 'sine', v: 0.045, a: 0.5, slide: 190 }); tone(480, 1.6, { type: 'sine', v: 0.03, at: 1.6, a: 0.3, slide: -200 }); },
  frog() { const f = 95 + Math.random() * 60, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) tone(f, 0.03, { type: 'square', v: 0.03, at: i * 0.3 + k * 0.035 }); },
  bubble() { tone(180 + Math.random() * 120, 0.12, { type: 'sine', v: 0.05, slide: 260 }); },
  wave() { noiseOn(sfxBus, 4.5, { v: 0.11, f: 300, f2: 900, a: 2.2 }); noiseOn(sfxBus, 2.5, { v: 0.05, f: 2600, type: 'highpass', a: 1.2, at: 1.8 }); },
  gull() { for (let i = 0; i < 3; i++) tone(1500, 0.22, { type: 'sawtooth', v: 0.02, at: i * 0.3, slide: -500, a: 0.03 }); },
  crackle() { noiseOn(sfxBus, 0.03, { v: 0.12, f: 2600 + Math.random() * 2000, type: 'bandpass', q: 2 }); },
  hammer() { for (let i = 0; i < 3; i++) { tone(1750, 0.12, { type: 'triangle', v: 0.035, at: i * 0.42 }); tone(2630, 0.08, { type: 'sine', v: 0.02, at: i * 0.42 }); } },
  hen() { for (let i = 0; i < 3; i++) tone(700 + i * 90, 0.05, { type: 'square', v: 0.014, at: i * 0.12, slide: 150 }); },
  drip() { tone(1250, 0.09, { type: 'sine', v: 0.05, slide: -500 }); tone(950, 0.08, { type: 'sine', v: 0.025, at: 0.33, slide: -400 }); },
  rumble() { noiseOn(sfxBus, 3, { v: 0.12, f: 90, a: 1.2 }); },
  creak() { tone(140, 0.5, { type: 'sawtooth', v: 0.03, a: 0.15, slide: 50 }); tone(190, 0.4, { type: 'sawtooth', v: 0.022, at: 0.5, a: 0.1, slide: -60 }); },
  murmur() { for (let i = 0; i < 5; i++) tone(120 + Math.random() * 120, 0.12, { type: 'sawtooth', v: 0.012, at: i * 0.14 + Math.random() * 0.05, a: 0.03 }); },
  gust() { noiseOn(sfxBus, 3.5, { v: 0.08, f: 500, f2: 1100, type: 'bandpass', q: 0.8, a: 1.5 }); },
};
// what you might hear where, and how often (events per minute): [sound, day, night]
const BIOME = {
  shore: [['wave', 9, 9], ['gull', 3, 0], ['gust', 2, 3], ['creak', 1, 1]],
  heath: [['bird', 7, 0], ['crow', 3, 0.5], ['cricket', 0, 14], ['owl', 0, 2], ['howl', 0, 0.7]],
  wood: [['bird', 9, 0], ['crow', 2, 0.3], ['owl', 0, 3.5], ['howl', 0.2, 1.5], ['creak', 2, 2], ['cricket', 0, 6]],
  village: [['hammer', 4, 0], ['hen', 5, 0], ['murmur', 6, 1], ['bird', 3, 0], ['cricket', 0, 10], ['creak', 1, 1]],
  fen: [['frog', 8, 12], ['bubble', 10, 10], ['crow', 2, 0], ['cricket', 0, 5]],
  chapel: [['crow', 4, 0.5], ['bubble', 3, 3], ['creak', 1, 2], ['owl', 0, 2]],
  roost: [['crow', 6, 1], ['murmur', 4, 2], ['bird', 3, 0], ['owl', 0, 2]],
  crypt: [['drip', 9, 9], ['rumble', 1.2, 1.2], ['creak', 0.6, 0.6]],
  rock: [['wave', 11, 11], ['gull', 7, 1], ['gust', 4, 5], ['creak', 2, 2]],
};
export function ambience(region, night, dt, fireNear) {
  if (!ac || ac.state !== 'running') return;
  if (region.startsWith('h_')) { windMul = 0.12; if (Math.random() < dt * 0.05) NAT.creak(); if (fireNear > 0 && Math.random() < dt * 9 * fireNear) NAT.crackle(); return; }
  // the hiss of surf belongs to the coast; inland the air is nearly still
  windMul = region === 'rock' || region === 'shore' ? 1.3 : region === 'heath' ? 0.4 : region === 'crypt' ? 0.1 : 0.22;
  for (const [k, day, dark] of BIOME[region] || BIOME.heath) { const rate = day + (dark - day) * night; if (Math.random() < rate / 60 * dt) NAT[k](); }
  if (fireNear > 0 && Math.random() < dt * 9 * fireNear) NAT.crackle();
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
