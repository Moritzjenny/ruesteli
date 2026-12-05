// Voices. Nobody on the Grey Coast speaks a language you know: every line is babbled in a
// synthesized fen-tongue, one vowel-shaped syllable per vowel of the written text, so each
// sentence keeps its own rhythm and melody. Every character has their own throat.

import { syllable } from './audio.js';

let on = localStorage.getItem('ruesteli-voice') !== 'off';

//               base Hz  chars/s  wave        melody  rough  volume
const CAST = {
  Garrick: [118, 40, 'sawtooth', 2.0, 0, 1],
  Brann: [92, 42, 'sawtooth', 1.2, 0.25, 1.1],
  'Elder Osric': [150, 32, 'triangle', 1.6, 0, 0.9],
  Hedda: [205, 46, 'sawtooth', 2.2, 0, 1],
  Tobin: [128, 28, 'triangle', 3.4, 0.1, 0.9],
  Mirna: [262, 30, 'triangle', 4.2, 0, 0.85],
  'Crow sentry': [140, 48, 'square', 1.8, 0.1, 0.8],
  Varga: [80, 36, 'sawtooth', 1.5, 0.5, 1.2],
  'Sir Aldric': [49, 15, 'sawtooth', 0.7, 1, 1.5],
  Halvard: [62, 13, 'sawtooth', 0.9, 0.9, 1.3],
  Jorun: [160, 40, 'triangle', 2.4, 0, 0.9],
  Villager: [230, 42, 'triangle', 2.8, 0, 0.85],
  You: [174, 44, 'triangle', 2.0, 0, 0.8],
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
