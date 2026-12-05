// Spoken dialogue. Every line is read aloud with the browser's speech synthesis, each
// character with their own voice, pitch and pace. Where no speech engine exists, or if the
// player prefers it, lines are "mumbled" instead: pitched blips that follow the text.

const synth = window.speechSynthesis || null;
const MODES = synth ? ['speak', 'mumble', 'off'] : ['mumble', 'off'];
let mode = localStorage.getItem('ruesteli-voice') || MODES[0];
if (!MODES.includes(mode)) mode = MODES[0];

//            pitch  rate  sex  mumble Hz
const CAST = {
  Garrick: [0.7, 0.92, 'm', 150],
  Brann: [0.55, 1.0, 'm', 120],
  'Elder Osric': [0.95, 0.82, 'm', 170],
  Hedda: [0.8, 1.05, 'f', 230],
  Tobin: [0.85, 0.78, 'm', 140],
  Mirna: [1.35, 0.8, 'f', 300],
  'Crow sentry': [0.75, 1.1, 'm', 160],
  Varga: [0.4, 0.9, 'm', 100],
  'Sir Aldric': [0.05, 0.6, 'm', 60],
  Halvard: [0.1, 0.55, 'm', 75],
  Jorun: [1.0, 0.95, 'm', 180],
  Villager: [1.2, 1.0, 'f', 260],
  You: [1.0, 1.0, 'm', 200],
  '': [0.9, 0.88, 'f', 0],          // the narrator
};
const FEM = /female|samantha|karen|moira|fiona|tessa|victoria|zira|susan|kate|serena|martha|hazel/i;
const MALE = /\bmale|daniel|alex|david|george|oliver|arthur|rishi|aaron|gordon|mark|james|tom|lee|ryan/i;
// joke and robot voices that ship with some systems
const NOVELTY = /fred|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|junior|ralph|kathy|deranged|hysterical|pipe|princess|eddy|flo\b|grandma|grandpa|reed|rocko|sandy|shelley/i;

let voices = [];
function load() {
  if (!synth) return;
  const all = synth.getVoices().filter((v) => /^en/i.test(v.lang) && !NOVELTY.test(v.name));
  // British voices first: they suit the fen better
  voices = all.sort((a, b) => /GB/.test(b.lang) - /GB/.test(a.lang));
}
if (synth) { load(); synth.addEventListener?.('voiceschanged', load); }

function pick(who, sex) {
  if (!voices.length) return null;
  const pool = voices.filter((v) => (sex === 'f' ? FEM.test(v.name) : !FEM.test(v.name) && MALE.test(v.name)));
  const list = pool.length ? pool : voices;
  let h = 0;
  for (const ch of who) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return list[h % list.length];
}

// stage directions are shown, not spoken; shouting is spoken, not spelled out
const clean = (s) => s.replace(/\([^)]*\)/g, ' ').replace(/\[[^\]]*\]/g, ' ').replace(/\*hic\*/gi, 'hic!').replace(/-(\s|$)/g, ', ')
  .replace(/\b[A-Z][A-Z']+\b/g, (w) => w.toLowerCase()).replace(/\s+/g, ' ').trim();

const muted = () => localStorage.getItem('ruesteli-muted') === '1';

export const voice = {
  get mode() { return mode; },
  get mumbling() { return mode === 'mumble' && !muted(); },
  pitchOf: (who) => (CAST[who] || CAST.Villager)[3],
  say(who, text) {
    if (!synth) return;
    synth.cancel();
    if (mode !== 'speak' || muted()) return;
    const line = clean(text);
    if (!/[a-z0-9]/i.test(line)) return;
    const [pitch, rate, sex] = CAST[who] || CAST.Villager;
    const u = new SpeechSynthesisUtterance(line);
    const v = pick(who, sex);
    if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'en-GB';
    u.pitch = pitch; u.rate = rate; u.volume = 1;
    synth.speak(u);
  },
  hush() { synth?.cancel(); },
  cycle() {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    localStorage.setItem('ruesteli-voice', mode);
    if (mode !== 'speak') synth?.cancel();
    return mode;
  },
};
