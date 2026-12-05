// Soft generative music + little sound effects, all synthesized with WebAudio.

let ac = null, master, sfxBus, musicBus, rainGain, noiseBuf;
let muted = localStorage.getItem('ruesteli-muted') === '1';
let rainOn = false, nightK = 0, step = 0, nextT = 0, melo = 4;
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

export function init() {
  if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ac.destination);
  sfxBus = ac.createGain(); sfxBus.gain.value = 0.5; sfxBus.connect(master);

  musicBus = ac.createGain(); musicBus.gain.value = 0.2;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200;
  const delay = ac.createDelay(1); delay.delayTime.value = 0.42;
  const fb = ac.createGain(); fb.gain.value = 0.32;
  const wet = ac.createGain(); wet.gain.value = 0.4;
  musicBus.connect(lp); lp.connect(master);
  lp.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(master);

  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  const rs = ac.createBufferSource(); rs.buffer = noiseBuf; rs.loop = true;
  const rf = ac.createBiquadFilter(); rf.type = 'lowpass'; rf.frequency.value = 900;
  rainGain = ac.createGain(); rainGain.gain.value = 0;
  rs.connect(rf); rf.connect(rainGain); rainGain.connect(master); rs.start();
  setRain(rainOn);

  nextT = ac.currentTime + 0.3;
  setInterval(schedule, 60);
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
  s.start(t, Math.random()); s.stop(t + dur + 0.05);
}

// --- music: a slow C - Am - F - G lullaby with a wandering pentatonic melody
const CH = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]];
const PENTA = [60, 62, 64, 67, 69, 72, 74, 76, 79];
const ARP = [0, 1, 2, 1, 0, 1, 2, 1];

function schedule() {
  if (ac.state !== 'running') return;
  if (nextT < ac.currentTime - 0.2) nextT = ac.currentTime + 0.05;
  const sd = 60 / (76 - nightK * 14) / 2;
  while (nextT < ac.currentTime + 0.3) {
    playStep(nextT - ac.currentTime, sd);
    nextT += sd; step++;
  }
}

function playStep(at, sd) {
  const bar = Math.floor(step / 8) % 4, b = step % 8, ch = CH[bar];
  const m = { bus: musicBus, at };
  if (b === 0) tone(mtof(ch[0] - 24), sd * 7.5, { ...m, type: 'sine', v: 0.55, a: 0.03 });
  if (b === 4) tone(mtof(ch[2] - 24), sd * 3.5, { ...m, type: 'sine', v: 0.32, a: 0.03 });
  if (b % 2 === 0 || Math.random() < 0.2) tone(mtof(ch[ARP[b]]), sd * 2.2, { ...m, type: 'triangle', v: 0.16, a: 0.01 });
  if (b % 2 === 0 && Math.random() < 0.4 - nightK * 0.2) {
    melo = Math.max(0, Math.min(PENTA.length - 1, melo + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
    tone(mtof(PENTA[melo] + 12), sd * 3, { ...m, type: 'sine', v: 0.2, a: 0.02 });
  }
}

export function setNight(k) { nightK = k; }
export function setRain(on) {
  rainOn = on;
  if (rainGain) rainGain.gain.setTargetAtTime(on ? 0.06 : 0, ac.currentTime, 1);
}
export function toggleMute() {
  muted = !muted;
  localStorage.setItem('ruesteli-muted', muted ? '1' : '0');
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.05);
  return muted;
}
export const isMuted = () => muted;

export const sfx = {
  till() { noise(0.12, { v: 0.5, f: 700 }); tone(120, 0.1, { v: 0.12, slide: -50 }); },
  water() { noise(0.4, { v: 0.35, f: 2600, type: 'bandpass', q: 2, f2: 700 }); },
  refill() { noise(0.5, { v: 0.35, f: 500, type: 'bandpass', q: 3, f2: 2400 }); },
  plant() { tone(520, 0.08, { v: 0.1 }); tone(780, 0.1, { at: 0.07, v: 0.09 }); },
  harvest() { [660, 880, 1320].forEach((f, i) => tone(f, 0.16, { type: 'triangle', v: 0.25, at: i * 0.06 })); },
  coin() { tone(988, 0.08, { v: 0.1 }); tone(1319, 0.28, { at: 0.08, v: 0.1 }); },
  select() { tone(880, 0.05, { v: 0.06 }); },
  open() { tone(600, 0.06, { type: 'triangle', v: 0.2 }); tone(900, 0.1, { type: 'triangle', v: 0.2, at: 0.06 }); },
  deny() { tone(170, 0.15, { v: 0.1, slide: -40 }); },
  pet() {
    for (let i = 0; i < 7; i++) noise(0.07, { v: 0.18, f: 260, at: i * 0.085 });
    tone(760, 0.22, { type: 'triangle', v: 0.12, slide: 320, at: 0.62 });
  },
  sleep() { [784, 659, 523, 392].forEach((f, i) => tone(f, 0.5, { type: 'triangle', v: 0.2, at: i * 0.18 })); },
  unlock() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', v: 0.22, at: i * 0.09 })); },
};
