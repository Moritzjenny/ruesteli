// Voices. Nobody on the Grey Coast speaks a language you know: every line is babbled in a
// synthesized fen-tongue, one vowel-shaped syllable per vowel of the written text, so each
// sentence keeps its own rhythm and melody. Every character has their own throat.

import { syllable } from './audio.js';

let on = localStorage.getItem('ruesteli-voice') !== 'off';

//               base Hz  chars/s  wave        melody  rough  volume
const CAST = {
  // men: low, grainy, like Brann
  Garrick: [104, 40, 'sawtooth', 1.6, 0.2, 1],
  Brann: [92, 42, 'sawtooth', 1.2, 0.25, 1.1],
  'Elder Osric': [118, 32, 'sawtooth', 1.4, 0.12, 0.9],
  Tobin: [110, 28, 'sawtooth', 2.6, 0.3, 0.95],
  Varga: [80, 36, 'sawtooth', 1.5, 0.5, 1.2],
  Jorun: [124, 40, 'sawtooth', 1.8, 0.15, 0.95],
  Wat: [98, 44, 'sawtooth', 1.1, 0.3, 1],
  Corm: [86, 30, 'sawtooth', 1.0, 0.4, 1],
  You: [132, 44, 'sawtooth', 1.7, 0.1, 0.85],
  'Sir Aldric': [49, 15, 'sawtooth', 0.7, 1, 1.5],
  Halvard: [62, 13, 'sawtooth', 0.9, 0.9, 1.3],
  // women: clear and firm, like Hedda
  Hedda: [205, 46, 'sawtooth', 2.2, 0, 1],
  Mirna: [226, 32, 'sawtooth', 3.0, 0.06, 0.9],
  'Crow sentry': [190, 48, 'sawtooth', 1.8, 0.1, 0.95],
  Villager: [214, 42, 'sawtooth', 2.4, 0, 0.9],
  Marta: [182, 44, 'sawtooth', 2.0, 0.08, 1.05],
  Ysra: [236, 50, 'sawtooth', 2.6, 0, 0.9],
  'Sister Ansa': [198, 34, 'sawtooth', 1.6, 0, 0.85],
  'Old Bera': [170, 30, 'sawtooth', 2.2, 0.2, 0.9],
  Edda: [194, 42, 'sawtooth', 1.9, 0.05, 1],
  Lookout: [210, 50, 'sawtooth', 1.7, 0.12, 1],
  'Mother Carrow': [158, 30, 'sawtooth', 2.4, 0.3, 1.15],
};
const NARRATOR = [0, 60];
const VOWEL = { a: [820, 1250], e: [520, 1850], i: [310, 2250], o: [480, 880], u: [340, 760], y: [300, 2100] };
const muted = () => localStorage.getItem('ruesteli-muted') === '1';
let last = 0;

export const voice = {
  get on() { return on; },
  // how fast this character's words appear, in characters per second
  rate: (who) => (CAST[who] || (who ? CAST.Villager : NARRATOR))[1],
  // called as text is revealed: voices every vowel in text[from..to)
  tick(who, text, from, to) {
    if (!on || muted() || !who) return;
    const c = CAST[who] || CAST.Villager, gap = 2.6 / c[1];
    for (let i = Math.floor(from); i < Math.min(to, text.length); i++) {
      const ch = text[i].toLowerCase(), vw = VOWEL[ch];
      if (!vw) continue;
      const now = performance.now() / 1000;
      if (now - last < gap) continue;
      last = now;
      // melody: a stable wobble per letter and place, lifting into questions, sinking into full stops
      let st = (((ch.charCodeAt(0) * 7 + i * 13) % 7) - 3) * c[3] * 0.5;
      const rest = text.slice(i, i + 9), end = rest.search(/[.?!]/);
      if (end >= 0) st += (rest[end] === '?' ? 1 : -1) * (9 - end) * 0.35 * c[3];
      const loud = text[i] !== ch || /!/.test(rest) ? 1.3 : 1;
      syllable({ f: c[0] * Math.pow(2, st / 12), vowel: vw, type: c[2], rough: c[4], v: 0.11 * c[5] * loud,
        dur: Math.min(0.5, 3.4 / c[1]), slide: end >= 0 && rest[end] !== '?' ? -0.12 : 0.03 });
    }
  },
  toggle() { on = !on; localStorage.setItem('ruesteli-voice', on ? 'on' : 'off'); return on; },
};
