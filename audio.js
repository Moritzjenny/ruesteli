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
  // behind the palisade: a plucked tune by somebody's fire, the kind people hum while they work
  village: { sd: 0.3, ch: [[38, 45, 53], [36, 43, 52], [41, 48, 57], [33, 40, 52]], drone: 0.14, tw: 'triangle', tv: 0.2, tl: 3.5, ta: 0.01, play: 0.92, bass: [0, 8], bw: 'triangle',
    arp: [1, _, 2, _, 1, _, 2, 1, _, 2, _, 1, 2, _, 1, _],
    tune: [[69, _, _, _, 72, _, 74, _, _, _, 72, _, 69, _, 67, _], [67, _, _, _, 64, _, 67, _, 72, _, _, _, _, _, 71, _], [72, _, _, _, 77, _, 76, _, _, _, 72, _, 69, _, 72, _], [69, _, _, _, _, _, 64, _, 67, _, 69, _, _, _, _, _]] },
  // a market town: the same valley tune squared off, with a walking bass under it
  town: { sd: 0.34, ch: [[33, 40, 48], [38, 45, 53], [31, 38, 47], [36, 43, 52]], drone: 0.16, tw: 'triangle', tv: 0.18, tl: 3, ta: 0.01, play: 0.95, bass: [0, 4, 8, 12], bw: 'triangle',
    arp: [1, 2, _, 1, 2, _, 1, _, 1, 2, _, 1, 2, _, 2, _],
    tune: [[69, _, 72, _, 76, _, _, _, 74, _, 72, _, 71, _, _, _], [69, _, _, _, 74, _, 77, _, 76, _, _, _, 74, _, _, _], [67, _, 71, _, 74, _, _, _, 72, _, 71, _, 67, _, _, _], [72, _, _, _, 71, _, 67, _, 69, _, _, _, _, _, _, _]] },
  // sour, slow, glassy: notes that do not quite agree with each other
  fen: { sd: 0.7, ch: [[38, 44, 51], [37, 44, 50], [38, 44, 53], [36, 42, 51]], drone: 0.55, tw: 'sine', tv: 0.15, tl: 8, play: 0.75, sour: true, to: 12,
    tune: [[74, _, _, _, _, _, 75, _, _, _, _, _, _, _, 68, _], [_, _, _, _, 69, _, _, _, _, _, 63, _, _, _, _, _], [74, _, _, _, _, _, _, _, 80, _, _, _, 75, _, _, _], [_, _, 68, _, _, _, _, _, 62, _, _, _, _, _, _, _]] },
  // an organ chorale in an empty nave
  chapel: { sd: 0.72, ch: [[38, 45, 53], [43, 50, 58], [33, 40, 49], [38, 45, 50]], drone: 0.4, tw: 'sine', tv: 0.2, tl: 9, ta: 0.2, play: 1, organ: true,
    tune: [[74, _, _, _, _, _, _, _, 77, _, _, _, 76, _, _, _], [74, _, _, _, _, _, _, _, 70, _, _, _, _, _, _, _], [69, _, _, _, 73, _, _, _, 76, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]] },
  // the bandits' camp: the same hymn turned wrong, lower, with one slow drum under it
  roost: { sd: 0.7, ch: [[28, 35, 43], [24, 31, 40], [26, 33, 41], [23, 35, 42]], drone: 0.55, tw: 'sawtooth', tv: 0.07, tl: 8, ta: 0.3, play: 0.95, organ: true, tom: [0, 10], kick: [0], kv: 0.22,
    tune: [[64, _, _, _, _, _, _, _, 67, _, _, _, 66, _, _, _], [64, _, _, _, _, _, _, _, 60, _, _, _, _, _, _, _], [62, _, _, _, 65, _, _, _, 64, _, _, _, _, _, _, _], [63, _, _, _, _, _, _, _, 59, _, _, _, _, _, _, _]] },
  // almost nothing: a very low hum, a slow heartbeat, one cold note far overhead
  crypt: { sd: 0.75, ch: [[26, 33, 39], [27, 33, 38], [26, 32, 39], [25, 33, 37]], drone: 0.75, tw: 'sine', tv: 0.11, tl: 10, play: 0.6, sour: true, to: 12, kick: [0, 3], kv: 0.2,
    tune: [[74, _, _, _, _, _, _, _, _, _, _, _, 75, _, _, _], [_, _, _, _, _, _, 81, _, _, _, _, _, _, _, _, _], [74, _, _, _, _, _, _, _, 73, _, _, _, _, _, _, _], [_, _, _, _, _, _, _, _, 86, _, _, _, _, _, _, _]] },
  // the wreckers' rock: a dirge over the surf, a bell-note far out
  rock: { sd: 0.74, ch: [[26, 33, 41], [29, 36, 45], [24, 31, 40], [25, 33, 40]], drone: 0.6, tw: 'sine', tv: 0.17, tl: 10, ta: 0.25, play: 0.9, organ: true, swell: true, sour: true,
    tune: [[74, _, _, _, _, _, _, _, 72, _, _, _, 69, _, _, _], [77, _, _, _, _, _, _, _, _, _, _, _, 76, _, _, _], [72, _, _, _, _, _, 70, _, 67, _, _, _, _, _, _, _], [69, _, _, _, _, _, _, _, 68, _, _, _, _, _, _, _]] },
  // under a roof: the village tune, slower and softer, as if somebody were humming it by the hearth
  home: { sd: 0.42, ch: [[38, 45, 53], [36, 43, 52], [41, 48, 57], [33, 40, 52]], drone: 0.12, tw: 'sine', tv: 0.13, tl: 5, ta: 0.05, play: 0.8,
    arp: [1, _, _, _, 2, _, _, _, 1, _, _, _, 2, _, _, _],
    tune: [[69, _, _, _, _, _, 74, _, _, _, 72, _, _, _, _, _], [67, _, _, _, 64, _, _, _, 72, _, _, _, _, _, _, _], [72, _, _, _, _, _, 76, _, _, _, 72, _, _, _, _, _], [69, _, _, _, _, _, 64, _, _, _, 69, _, _, _, _, _]] },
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
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('ruesteli-muted', muted ? '1' : '0');
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.05);
  return muted;
}

// a cow-bell at a dead throat: flat, cracked, and never quite in time
export function clank(vol = 1) {
  if (!ac || vol <= 0.02) return;
  const f = 520 + Math.random() * 120;
  for (const [m, v, d] of [[1, 0.5, 0.5], [1.48, 0.35, 0.34], [2.6, 0.2, 0.2], [3.9, 0.1, 0.12]]) tone(f * m, d, { type: 'square', v: v * vol * 0.11, a: 0.002 });
  noise(0.03, { v: 0.12 * vol, f: 3200 });
  if (Math.random() < 0.6) tone(f * 0.98, 0.4, { type: 'square', v: 0.04 * vol, a: 0.002, at: 0.16 + Math.random() * 0.12 });
}
export function bell(vol = 1) {
  if (!ac) return;
  for (const [mult, v, d] of [[1, 0.5, 5], [2.0, 0.3, 3.5], [2.76, 0.22, 2.4], [5.4, 0.1, 1.2], [0.5, 0.3, 6]])
    tone(110 * mult, d, { type: 'sine', v: v * vol * 0.6, a: 0.004 });
  noise(0.05, { v: 0.2 * vol, f: 2500 });
}

// one babbled syllable: a buzzing throat shaped by two vowel formants
export function syllable({ f, dur = 0.09, vowel = [700, 1200], type = 'sawtooth', v = 0.1, slide = 0, rough = 0, at = 0 }) {
  if (!ac) return;
  const t = ac.currentTime + at, g = ac.createGain();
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

// --- creature voices: every kind of foe has its own throat.
//   see: the moment it notices you    growl: now and then while it fights    atk: as it commits
//   bite: when a blow lands on you    hurt / die
let cv = 1;
// a voiced cry: a pitch contour through a throat (lowpass), roughened by a flutter (trem) and a wobble (vib)
function cry(freqs, dur, { type = 'sawtooth', v = 0.15, at = 0, a = 0.03, lp = 0, q = 1, trem = 0, depth = 0.8, vib = 0, vd = 0 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + Math.max(0, at), o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  if (freqs.length > 1) o.frequency.setValueCurveAtTime(Float32Array.from(freqs, (f) => Math.max(25, f)), t, dur); else o.frequency.setValueAtTime(freqs[0], t);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * cv, t + Math.min(a, dur * 0.5));
  g.gain.setValueAtTime(v * cv, t + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = q; node.connect(f); node = f; }
  if (trem) {
    const am = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain();
    am.gain.value = 1 - depth * 0.5; l.type = 'sawtooth'; l.frequency.value = trem * (0.9 + Math.random() * 0.2); lg.gain.value = depth * 0.5;
    l.connect(lg); lg.connect(am.gain); l.start(t); l.stop(t + dur + 0.05); node.connect(am); node = am;
  }
  if (vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = vib; lg.gain.value = vd; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  node.connect(g); g.connect(sfxBus);
  o.start(t); o.stop(t + dur + 0.05);
}
const hiss = (dur, o = {}) => noiseOn(sfxBus, dur, { ...o, v: (o.v ?? 0.2) * cv });
const say = (f, dur, vowel, o = {}) => syllable({ f, dur, vowel, ...o, v: (o.v ?? 0.16) * cv });
const click = (f, at = 0, v = 0.1) => { tone(f, 0.025, { type: 'square', v: v * cv, at }); hiss(0.02, { v: v * 1.6, f: f * 1.6, type: 'bandpass', q: 3, at }); };
const bubbles = (n, at = 0, v = 0.07) => { for (let i = 0; i < n; i++) cry([130 + Math.random() * 120, 300 + Math.random() * 160], 0.08, { type: 'sine', v, at: at + i * 0.09 + Math.random() * 0.04, a: 0.01 }); };
const jit = () => 0.94 + Math.random() * 0.12;
const VA = [800, 1200], VE = [500, 1900], VO = [450, 800], VU = [320, 800], VI = [300, 2300], VAE = [700, 1700];

// wolves: a howl when they find you, a low rolling growl while they circle, a snarl and then the worrying of teeth
const wolfish = (p, long = 1) => ({
  see() { const j = jit() * p; cry([290, 320, 465, 480, 470, 440, 300].map((f) => f * j), 1.9 * long, { type: 'triangle', v: 0.2, a: 0.18, lp: 1500, vib: 5, vd: 5 }); cry([292, 322, 470, 486, 474, 444, 300].map((f) => f * j * 2), 1.9 * long, { type: 'sine', v: 0.04, a: 0.3 }); hiss(1.4 * long, { v: 0.03, f: 900, type: 'bandpass', q: 2, a: 0.4 }); },
  growl() { const j = jit() * p; cry([96, 88, 93, 82].map((f) => f * j), 0.95 * long, { v: 0.26, a: 0.15, lp: 520, trem: 27, depth: 0.95 }); hiss(0.9 * long, { v: 0.05, f: 380, a: 0.2 }); },
  atk() { const j = jit() * p; cry([120, 185, 140].map((f) => f * j), 0.36, { v: 0.3, a: 0.04, lp: 1100, trem: 40, depth: 0.9 }); hiss(0.3, { v: 0.14, f: 1900, type: 'bandpass', q: 1.5, a: 0.03 }); },
  bite() { for (let i = 0; i < 4; i++) { const at = i * 0.075 + Math.random() * 0.02; cry([170 * p * jit(), 105 * p], 0.075, { v: 0.3, at, a: 0.008, lp: 1400, trem: 48 }); hiss(0.07, { v: 0.3, f: 1100 + Math.random() * 1300, type: 'bandpass', q: 2, at }); } },
  hurt() { cry([700, 980, 520].map((f) => f * p * jit()), 0.19, { type: 'triangle', v: 0.17, a: 0.01 }); },
  die() { const j = jit() * p; cry([640, 570, 390, 290].map((f) => f * j), 0.75 * long, { type: 'triangle', v: 0.15, a: 0.03, vib: 8, vd: 14 }); },
});
// living men: each band has its own shout
const man = (f, rough, see) => ({
  see,
  growl() { say(f * 0.8 * jit(), 0.13, VU, { rough, slide: -0.15, v: 0.09 }); },
  atk() { say(f * 1.35 * jit(), 0.13, VA, { rough, slide: -0.3, v: 0.19 }); },
  hurt() { say(f * 1.1 * jit(), 0.15, VO, { rough, slide: -0.4, v: 0.16 }); },
  die() { say(f * 1.2, 0.55, VA, { rough, slide: -0.55, v: 0.18 }); say(f * 0.7, 0.3, VU, { rough: rough + 0.3, slide: -0.3, v: 0.1, at: 0.5 }); },
});
const brute = (f) => ({
  see() { cry([f, f * 1.5, f * 1.3, f * 0.8], 0.9, { v: 0.2, a: 0.08, lp: 700, trem: 19, depth: 0.7 }); say(f * 1.4, 0.7, VO, { rough: 0.8, slide: -0.3, v: 0.2 }); },
  growl() { cry([f * 0.8, f * 0.7], 0.5, { v: 0.16, a: 0.1, lp: 400, trem: 15 }); hiss(0.45, { v: 0.06, f: 500, type: 'bandpass', q: 1.5, a: 0.15 }); },
  atk() { say(f * 1.5, 0.3, VA, { rough: 0.9, slide: -0.4, v: 0.24 }); cry([f * 1.2, f * 0.7], 0.3, { v: 0.14, lp: 600, trem: 22 }); },
  hurt() { say(f * 1.2, 0.2, VO, { rough: 0.8, slide: -0.35, v: 0.2 }); },
  die() { say(f * 1.3, 0.9, VO, { rough: 0.9, slide: -0.6, v: 0.24 }); cry([f, f * 0.45], 1.1, { v: 0.14, a: 0.1, lp: 420, trem: 12 }); },
});
const bones = (p) => ({
  see() { for (let i = 0; i < 8; i++) click((700 + Math.random() * 900) * p, i * 0.05 + Math.random() * 0.02, 0.09); },
  growl() { for (let i = 0; i < 4; i++) click(1500 * p * jit(), i * 0.11, 0.06); },   // teeth
  atk() { click(520 * p, 0, 0.12); click(780 * p, 0.07, 0.1); },
  hurt() { click(1150 * p, 0, 0.14); hiss(0.06, { v: 0.2, f: 3200, type: 'highpass' }); },
  die() { let at = 0; for (let i = 0; i < 11; i++) { click((1300 - i * 85) * p * jit(), at, 0.11); at += 0.035 + i * 0.012; } },
});
const VOX = {
  wolf: wolfish(1),
  greymaw: wolfish(0.66, 1.35),
  boar: {
    see() { cry([170, 430, 380], 0.38, { v: 0.2, lp: 1900, trem: 23, depth: 0.7 }); },
    growl() { for (const at of [0, 0.16]) { hiss(0.09, { v: 0.2, f: 420, type: 'bandpass', q: 3, at }); cry([74 * jit(), 58], 0.11, { v: 0.2, lp: 320, at }); } },   // snorts
    atk() { cry([300, 700, 830, 760], 0.55, { v: 0.2, a: 0.05, lp: 2600, trem: 31, depth: 0.5 }); },
    bite() { cry([110, 60], 0.14, { v: 0.3, lp: 400 }); hiss(0.1, { v: 0.3, f: 500 }); },
    hurt() { cry([600, 820, 500].map((f) => f * jit()), 0.2, { v: 0.16, lp: 2600, trem: 34, depth: 0.4 }); },
    die() { cry([780, 720, 430, 190], 0.95, { v: 0.2, lp: 2400, trem: 26, depth: 0.5 }); },
  },
  spider: {
    see() { hiss(0.5, { v: 0.14, f: 3800, type: 'highpass', a: 0.12 }); for (let i = 0; i < 3; i++) click(2600, 0.3 + i * 0.05, 0.04); },
    growl() { for (let i = 0; i < 6; i++) click(2200 + Math.random() * 900, i * 0.04, 0.04); },
    atk() { hiss(0.2, { v: 0.2, f: 4500, type: 'highpass', a: 0.02 }); },
    bite() { for (let i = 0; i < 3; i++) click(1800, i * 0.035, 0.08); hiss(0.12, { v: 0.14, f: 3000, type: 'highpass' }); },
    hurt() { cry([2400, 3100, 2000], 0.12, { type: 'square', v: 0.045 }); },
    die() { for (let i = 0; i < 7; i++) click(2800 - i * 280, i * (0.04 + i * 0.008), 0.05); },
  },
  toad: {
    see() { cry([112, 94], 0.38, { type: 'square', v: 0.2, lp: 650, trem: 33 }); },
    growl() { for (const at of [0, 0.22]) cry([100 * jit(), 88], 0.13, { type: 'square', v: 0.14, lp: 600, trem: 36, at }); },
    atk() { cry([85, 210], 0.2, { type: 'sine', v: 0.22, a: 0.02 }); },   // gulp
    bite() { hiss(0.14, { v: 0.3, f: 650, f2: 250 }); },
    hurt() { cry([210, 115], 0.16, { type: 'square', v: 0.15, lp: 800, trem: 40 }); },
    die() { cry([140, 100, 58], 0.75, { type: 'square', v: 0.18, lp: 600, trem: 18 }); },
  },
  wisp: {
    see() { for (const [f, at] of [[1250, 0], [1870, 0.12], [2500, 0.26]]) cry([f, f * 1.03], 0.8, { type: 'sine', v: 0.06, a: 0.2, at, vib: 9, vd: 22 }); },
    growl() { hiss(0.7, { v: 0.06, f: 2600, type: 'bandpass', q: 7, a: 0.3 }); cry([1500 * jit(), 1440], 0.6, { type: 'sine', v: 0.025, a: 0.25, vib: 11, vd: 30 }); },
    atk() { cry([600, 1500], 0.4, { type: 'sine', v: 0.08, a: 0.1, vib: 14, vd: 40 }); },
    hurt() { cry([2600, 2500], 0.25, { type: 'sine', v: 0.08, a: 0.004 }); cry([3900, 3700], 0.18, { type: 'sine', v: 0.04, a: 0.004 }); },
    die() { cry([1800, 300], 0.9, { type: 'sine', v: 0.09, a: 0.02, vib: 12, vd: 50 }); cry([2700, 450], 0.9, { type: 'sine', v: 0.04, a: 0.02 }); },
  },
  gull: {
    see() { for (const at of [0, 0.3]) cry([1500, 1950, 1300].map((f) => f * jit()), 0.26, { v: 0.11, lp: 3800, a: 0.02, at }); },
    growl() { cry([1300 * jit(), 1650, 1200], 0.14, { v: 0.07, lp: 3500 }); },
    atk() { cry([2150, 1900, 1100], 0.36, { v: 0.11, lp: 4200, trem: 24, depth: 0.4 }); },
    bite() { click(1400, 0, 0.1); },
    hurt() { cry([1900, 1200], 0.12, { v: 0.1, lp: 4000 }); },
    die() { cry([1700, 1500, 700], 0.45, { v: 0.1, lp: 3600, trem: 20, depth: 0.5 }); },
  },
  crab: {
    see() { for (const at of [0, 0.22]) { click(900, at, 0.13); click(640, at + 0.03, 0.09); } },
    growl() { for (let i = 0; i < 3; i++) click(1000 * jit(), i * 0.07, 0.07); bubbles(2, 0.1, 0.03); },
    atk() { hiss(0.25, { v: 0.1, f: 2400, type: 'bandpass', q: 2, a: 0.08 }); click(760, 0.2, 0.1); },
    bite() { click(320, 0, 0.25); hiss(0.05, { v: 0.35, f: 1500 }); },
    hurt() { hiss(0.06, { v: 0.3, f: 2800, type: 'highpass' }); click(500, 0, 0.1); },
    die() { hiss(0.4, { v: 0.3, f: 900, f2: 200 }); for (let i = 0; i < 5; i++) click(800 - i * 90, 0.1 + i * (0.06 + i * 0.02), 0.08); },
  },
  bandit: man(150, 0.3, () => say(175, 0.24, VE, { rough: 0.3, slide: -0.2, v: 0.2 })),   // "hey!"
  archer: man(190, 0.15, () => { say(215, 0.1, VE, { v: 0.16 }); say(195, 0.22, VAE, { slide: -0.15, v: 0.18, at: 0.12 }); }),   // "there!"
  cutthroat: man(235, 0.2, () => { for (let i = 0; i < 3; i++) say(260 - i * 18, 0.07, VE, { v: 0.13, at: i * 0.11 }); hiss(0.4, { v: 0.05, f: 3500, type: 'highpass', a: 0.05 }); }),   // a thin laugh
  poacher: man(170, 0.25, () => { cry([1750, 2350, 2300, 1700], 0.45, { type: 'sine', v: 0.09, a: 0.03 }); hiss(0.45, { v: 0.02, f: 4000, type: 'highpass', a: 0.05 }); }),   // a hunter's whistle
  wrecker: man(120, 0.6, () => { say(128, 0.12, VO, { rough: 0.6, v: 0.2 }); say(150, 0.24, VI, { rough: 0.6, slide: -0.2, v: 0.2, at: 0.11 }); }),   // "oi!"
  varga: man(105, 0.7, () => { say(100, 0.16, VU, { rough: 0.7, v: 0.2 }); say(135, 0.6, VA, { rough: 0.8, slide: -0.35, v: 0.24, at: 0.15 }); }),
  ox: brute(74),
  bosun: brute(90),
  nettle: {
    see() { for (let i = 0; i < 6; i++) say((470 - i * 28) * jit(), 0.09, VAE, { rough: 0.4, v: 0.15, at: i * 0.13 }); },   // a cackle
    growl() { for (let i = 0; i < 4; i++) say(240 * jit(), 0.06, [VU, VI, VO, VE][i], { rough: 0.5, v: 0.07, at: i * 0.09 }); },   // muttering
    atk() { say(520, 0.3, VI, { rough: 0.5, slide: 0.3, v: 0.16 }); },
    hurt() { say(560, 0.16, VAE, { rough: 0.6, slide: -0.3, v: 0.16 }); },
    die() { say(600, 1.0, VI, { rough: 0.7, slide: -0.7, v: 0.2 }); },
  },
  carrow: {
    see() { say(310, 0.2, VA, { rough: 0.5, v: 0.2 }); say(390, 0.5, VI, { rough: 0.5, slide: 0.2, v: 0.22, at: 0.18 }); },
    growl() { say(250 * jit(), 0.16, VO, { rough: 0.6, slide: -0.2, v: 0.1 }); },
    atk() { say(400, 0.18, VA, { rough: 0.5, slide: -0.3, v: 0.2 }); },
    hurt() { say(380, 0.16, VAE, { rough: 0.5, slide: -0.35, v: 0.18 }); },
    die() { say(420, 1.1, VA, { rough: 0.7, slide: -0.65, v: 0.24 }); },
  },
  // the drowned: lungs full of water
  drowned: {
    see() { cry([112, 96, 80].map((f) => f * jit()), 1.3, { v: 0.24, a: 0.3, lp: 520, trem: 9, depth: 0.7 }); bubbles(4, 0.25); },
    growl() { cry([82 * jit(), 70], 0.6, { v: 0.2, a: 0.15, lp: 450, trem: 14 }); bubbles(3, 0.05, 0.06); },
    atk() { cry([90, 155, 100], 0.55, { v: 0.28, a: 0.06, lp: 850, trem: 21 }); hiss(0.5, { v: 0.12, f: 420, a: 0.08 }); bubbles(2, 0.1); },
    bite() { hiss(0.22, { v: 0.4, f: 750, f2: 180 }); bubbles(2, 0.03, 0.1); cry([95, 60], 0.2, { v: 0.2, lp: 400, trem: 30 }); },   // wet hands, closing
    hurt() { cry([135, 70], 0.26, { v: 0.2, lp: 600, trem: 18 }); bubbles(1); },
    die() { cry([122, 90, 45], 1.4, { v: 0.24, a: 0.1, lp: 500, trem: 8 }); bubbles(6, 0.3); },
  },
  // ghouls: a dry rasp, and a shriek that breaks
  ghoul: {
    see() { cry([420, 890, 770, 500].map((f) => f * jit()), 0.6, { v: 0.14, a: 0.04, lp: 3200, trem: 57, depth: 0.6 }); hiss(0.55, { v: 0.1, f: 2600, type: 'bandpass', q: 1.5, a: 0.05 }); },
    growl() { hiss(0.55, { v: 0.11, f: 950, type: 'bandpass', q: 2.5, a: 0.2 }); cry([62 * jit(), 55], 0.5, { type: 'square', v: 0.09, a: 0.1, lp: 750, trem: 17, depth: 1 }); },
    atk() { cry([600, 960], 0.26, { v: 0.13, lp: 3500, trem: 60, depth: 0.5 }); hiss(0.24, { v: 0.12, f: 3000, type: 'bandpass', q: 1.5 }); },
    bite() { for (let i = 0; i < 3; i++) { const at = i * 0.09; hiss(0.08, { v: 0.3, f: 1900 + Math.random() * 1400, type: 'bandpass', q: 3, at }); cry([330 * jit(), 210], 0.07, { v: 0.14, at, lp: 2200, trem: 65 }); } },
    hurt() { cry([920, 600], 0.15, { v: 0.12, lp: 3400, trem: 50 }); },
    die() { cry([720, 520, 200], 0.85, { v: 0.14, lp: 3000, trem: 42, depth: 0.7 }); hiss(0.8, { v: 0.08, f: 1400, type: 'bandpass', q: 2, a: 0.1 }); },
  },
  skeleton: bones(1),
  bonebow: { ...bones(1.35), see() { for (let i = 0; i < 5; i++) click(1100 + Math.random() * 1100, i * 0.06, 0.08); cry([150, 230], 0.5, { v: 0.05, a: 0.2, lp: 900, at: 0.25 }); } },   // a rattle, and a dry string drawn
  // the sworn: breath in an empty helm, and iron
  knight: {
    see() { hiss(1.0, { v: 0.14, f: 300, type: 'bandpass', q: 5, a: 0.4 }); for (const f of [1400, 2110]) tone(f, 0.18, { type: 'triangle', v: 0.06 * cv, at: 0.5 }); },
    growl() { cry([72 * jit(), 64], 0.8, { type: 'sine', v: 0.2, a: 0.3 }); hiss(0.7, { v: 0.08, f: 260, type: 'bandpass', q: 5, a: 0.3 }); tone(1750 * jit(), 0.08, { type: 'triangle', v: 0.03 * cv, at: 0.4 }); },
    atk() { say(95, 0.2, VU, { rough: 0.4, slide: -0.2, v: 0.2 }); for (const f of [1250, 1890]) tone(f, 0.12, { type: 'triangle', v: 0.05 * cv }); },
    hurt() { for (const f of [820, 1240, 2050]) tone(f * jit(), 0.2, { type: 'triangle', v: 0.07 * cv }); },
    die() { for (let i = 0; i < 3; i++) for (const f of [700, 1060, 1900]) tone(f * (1 - i * 0.1), 0.3, { type: 'triangle', v: 0.07 * cv, at: i * 0.22 }); cry([80, 40], 1.2, { type: 'sine', v: 0.2, a: 0.1 }); },
  },
  wight: {
    see() { cry([400, 380, 150], 1.8, { type: 'sine', v: 0.14, a: 0.4, vib: 4, vd: 8 }); cry([604, 570, 224], 1.8, { type: 'sine', v: 0.08, a: 0.5 }); },
    growl() { hiss(1.1, { v: 0.09, f: 1800, type: 'bandpass', q: 9, a: 0.5 }); cry([98, 92], 1.0, { type: 'sine', v: 0.14, a: 0.4 }); },
    atk() { cry([150, 110], 0.6, { type: 'triangle', v: 0.2, a: 0.08 }); cry([452, 330], 0.6, { type: 'sine', v: 0.08, a: 0.1 }); },
    hurt() { cry([520, 300], 0.3, { type: 'sine', v: 0.12, a: 0.01, vib: 20, vd: 30 }); },
    die() {},   // the long wail is played by the story
  },
};
// the court of Mourn: a steward with water in his chest, and a king whose voice is the whole room
VOX.steward = { ...VOX.drowned, see() { VOX.drowned.see(); say(150, 0.5, VO, { rough: 0.8, slide: -0.3, v: 0.16, at: 0.35 }); }, atk() { say(190, 0.3, VAE, { rough: 0.7, slide: 0.2, v: 0.16 }); bubbles(3, 0.1); } };
VOX.king = {
  see() { cry([58, 52, 46], 2.2, { v: 0.3, a: 0.5, lp: 380, trem: 7, depth: 0.6 }); cry([174, 156, 138], 2.2, { type: 'sine', v: 0.08, a: 0.6 }); hiss(2, { v: 0.1, f: 240, a: 0.8 }); },
  growl() { cry([50 * jit(), 44], 1.1, { v: 0.24, a: 0.3, lp: 320, trem: 10 }); hiss(1, { v: 0.07, f: 200, a: 0.4 }); },
  atk() { cry([70, 120, 62], 0.6, { v: 0.32, a: 0.05, lp: 700, trem: 16 }); say(80, 0.45, VO, { rough: 0.9, slide: -0.3, v: 0.2 }); },
  hurt() { cry([110, 60], 0.3, { v: 0.24, lp: 600, trem: 22 }); },
  die() { cry([120, 80, 30], 3, { v: 0.32, a: 0.1, lp: 600, trem: 6 }); cry([360, 240, 90], 3, { type: 'sine', v: 0.1, a: 0.2 }); bubbles(10, 0.5); },
};
const voxLast = {};
const VOX_GAP = { see: 0.9, growl: 0.45, atk: 0.12, bite: 0.25, hurt: 0.1, die: 0 };
export function creature(kind, ev, vol = 1) {
  if (!ac || ac.state !== 'running' || vol <= 0.02) return;
  const fn = VOX[kind] && VOX[kind][ev];
  if (!fn) return;
  const k = kind + ev, now = ac.currentTime;
  if (now - (voxLast[k] || -9) < VOX_GAP[ev] || (ev === 'growl' && now - (voxLast.growl || -9) < 0.3)) return;
  voxLast[k] = now; if (ev === 'growl') voxLast.growl = now;
  cv = Math.min(1, vol); fn(); cv = 1;
}
